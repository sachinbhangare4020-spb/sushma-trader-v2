'use strict';
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const log = require('./logger');
const db = require('./db');
const cache = require('./cache');
const V = require('./validate');

const started = Date.now();
const m = { requests: 0, s2xx: 0, s4xx: 0, s5xx: 0, lat: [], orders: 0 };   // tiny in-process metrics

const ipOf = req => req.headers['cf-connecting-ip'] || req.ip || 'unknown';
const ipHash = req => crypto.createHash('sha256').update(ipOf(req) + (process.env.ADMIN_TOKEN || '')).digest('hex').slice(0, 24);
const tokenOk = req => {
  const want = process.env.ADMIN_TOKEN || '';
  const got = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  return want.length >= 16 && got.length === want.length && crypto.timingSafeEqual(Buffer.from(got), Buffer.from(want));
};
const admin = (req, res, next) => (tokenOk(req) ? next() : res.status(401).json({ error: 'unauthorized' }));
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 2);                              // Cloudflare -> Railway edge -> app

  const origins = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  app.use(helmet());
  app.use(compression());
  app.use(cors({
    origin: (o, cb) => cb(null, !o || origins.includes(o)),   // no Origin header (curl, server to server) is allowed
    methods: ['GET', 'POST', 'PATCH'], maxAge: 86400
  }));
  app.use(express.json({ limit: '100kb' }));

  // request id + access log + metrics
  app.use((req, res, next) => {
    req.id = req.headers['x-request-id'] || crypto.randomBytes(6).toString('hex');
    res.setHeader('x-request-id', req.id);
    const t0 = process.hrtime.bigint();
    res.on('finish', () => {
      const ms = Number(process.hrtime.bigint() - t0) / 1e6;
      m.requests++; m['s' + Math.floor(res.statusCode / 100) + 'xx']++;
      m.lat.push(ms); if (m.lat.length > 500) m.lat.shift();
      if (req.path !== '/health') log[res.statusCode >= 500 ? 'error' : 'info']('req', { id: req.id, method: req.method, path: req.path, status: res.statusCode, ms: Math.round(ms) });
    });
    next();
  });

  /* health: /health = process is alive (Railway restarts on failure), /ready = can serve traffic */
  app.get('/health', (req, res) => res.json({ ok: true, uptime: Math.round((Date.now() - started) / 1000) }));
  app.get('/ready', wrap(async (req, res) => {
    const [dbOk, redisOk] = await Promise.all([db.ready(), cache.ping()]);
    const ok = dbOk;                                       // redis is optional, so it never makes the API "not ready"
    res.status(ok ? 200 : 503).json({ ok, db: dbOk, redis: redisOk, cache: cache.usingRedis() ? 'redis' : 'memory' });
  }));

  const writeLimit = rateLimit({
    windowMs: 60000, limit: 10, standardHeaders: true, legacyHeaders: false,
    keyGenerator: ipOf, message: { error: 'too many requests, please wait a minute' }
  });
  const readLimit = rateLimit({ windowMs: 60000, limit: 120, standardHeaders: true, legacyHeaders: false, keyGenerator: ipOf });

  /* public: products (cached) */
  app.get('/api/products', readLimit, wrap(async (req, res) => {
    const limit = Math.min(Math.max(+req.query.limit || 48, 1), 100), offset = Math.max(+req.query.offset || 0, 0);
    const brand = String(req.query.brand || '').slice(0, 40), cat = String(req.query.cat || '').slice(0, 60);
    const q = String(req.query.q || '').trim().toLowerCase().slice(0, 60);
    const key = ['p', brand, cat, q, limit, offset].join('|');
    const out = await cache.wrap(key, 60, async () => {
      const w = ['active'], p = [];
      if (brand) { p.push(brand); w.push('brand = $' + p.length); }
      if (cat) { p.push(cat); w.push('cat = $' + p.length); }
      if (q) { p.push('%' + q.replace(/[%_\\]/g, '\\$&') + '%'); w.push('lower(name) LIKE $' + p.length); }
      const where = w.join(' AND ');
      const [rows, cnt] = await Promise.all([
        db.query('SELECT id, brand, cat, name, sub, img, gst, variants FROM products WHERE ' + where + ' ORDER BY id LIMIT ' + limit + ' OFFSET ' + offset, p),
        db.query('SELECT count(*)::int AS n FROM products WHERE ' + where, p)
      ]);
      return { total: cnt.rows[0].n, items: rows.rows };
    });
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=300').json(out);
  }));

  app.get('/api/products/:id', readLimit, wrap(async (req, res) => {
    const row = await cache.wrap('p1|' + req.params.id, 120, async () => (await db.query('SELECT * FROM products WHERE id = $1 AND active', [req.params.id])).rows[0] || null);
    if (!row) return res.status(404).json({ error: 'not found' });
    res.set('Cache-Control', 'public, max-age=120').json(row);
  }));

  /* public: orders + enquiries */
  app.post('/api/orders', writeLimit, wrap(async (req, res) => {
    const r = V.order(req.body);
    if (r.error) return res.status(400).json({ error: r.error });
    const o = r.value;
    for (let i = 0; i < 5; i++) {                           // retry if two orders get the same short code
      const code = 'SO-' + new Date().toISOString().slice(2, 10).replace(/-/g, '') + '-' + crypto.randomBytes(2).toString('hex').toUpperCase();
      try {
        await db.query(
          'INSERT INTO orders (code,name,shop,phone,gstin,city,region,notes,items,item_count,taxable,gst,total,ip_hash) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)',
          [code, o.name, o.shop, o.phone, o.gstin, o.city, o.region, o.notes, JSON.stringify(o.items), o.item_count, o.taxable, o.gst, o.total, ipHash(req)]);
        m.orders++;
        log.info('order saved', { id: req.id, code, items: o.item_count, total: o.total });
        log.alert('New order ' + code + '\n' + o.name + ' ' + o.phone + (o.shop ? ' (' + o.shop + ')' : '') + '\nItems: ' + o.item_count + '  Total: Rs ' + o.total, true);
        return res.status(201).json({ ok: true, code, total: o.total });
      } catch (e) { if (e.code !== '23505') throw e; }
    }
    throw new Error('could not allocate order code');
  }));

  app.post('/api/enquiries', writeLimit, wrap(async (req, res) => {
    const r = V.enquiry(req.body);
    if (r.error) return res.status(400).json({ error: r.error });
    await db.query('INSERT INTO enquiries (name,phone,message,ip_hash) VALUES ($1,$2,$3,$4)', [r.value.name, r.value.phone, r.value.message, ipHash(req)]);
    res.status(201).json({ ok: true });
  }));

  /* admin (Authorization: Bearer <ADMIN_TOKEN>) */
  app.get('/api/admin/orders', admin, wrap(async (req, res) => {
    const limit = Math.min(Math.max(+req.query.limit || 50, 1), 200), before = +req.query.before_id || 9e15, status = String(req.query.status || '');
    const p = [before, limit]; let w = 'id < $1';
    if (status) { p.push(status); w += ' AND status = $3'; }
    const r = await db.query('SELECT id,code,status,name,shop,phone,gstin,city,region,notes,items,item_count,taxable,gst,total,created_at FROM orders WHERE ' + w + ' ORDER BY id DESC LIMIT $2', p);
    res.json({ items: r.rows, next_before_id: r.rows.length === limit ? r.rows[r.rows.length - 1].id : null });   // keyset paging: fast on any table size
  }));
  app.patch('/api/admin/orders/:code', admin, wrap(async (req, res) => {
    const r = await db.query('UPDATE orders SET status = $1 WHERE code = $2 RETURNING code,status', [String(req.body.status || ''), req.params.code]).catch(e => { if (e.code === '23514') return null; throw e; });
    if (!r) return res.status(400).json({ error: 'invalid status' });
    if (!r.rows[0]) return res.status(404).json({ error: 'not found' });
    res.json(r.rows[0]);
  }));
  app.patch('/api/admin/products/:id', admin, wrap(async (req, res) => {
    const b = req.body || {}, sets = [], p = [];
    if (Array.isArray(b.variants)) { p.push(JSON.stringify(b.variants)); sets.push('variants = $' + p.length); }
    if (b.gst != null) { p.push(+b.gst); sets.push('gst = $' + p.length); }
    if (typeof b.active === 'boolean') { p.push(b.active); sets.push('active = $' + p.length); }
    if (!sets.length) return res.status(400).json({ error: 'nothing to update' });
    p.push(req.params.id);
    const r = await db.query('UPDATE products SET ' + sets.join(', ') + ', updated_at = now() WHERE id = $' + p.length + ' RETURNING id', p);
    if (!r.rows[0]) return res.status(404).json({ error: 'not found' });
    cache.invalidateAll();
    res.json({ ok: true, id: r.rows[0].id });
  }));
  app.get('/api/admin/stats', admin, wrap(async (req, res) => {
    const out = await cache.wrap('stats', 30, async () => {
      const [perDay, byStatus] = await Promise.all([
        db.query("SELECT to_char(date_trunc('day', created_at AT TIME ZONE 'Asia/Kolkata'),'YYYY-MM-DD') AS day, count(*)::int AS orders, coalesce(sum(total),0)::float AS total FROM orders WHERE created_at > now() - interval '14 days' GROUP BY 1 ORDER BY 1 DESC"),
        db.query('SELECT status, count(*)::int AS n FROM orders GROUP BY 1')
      ]);
      return { per_day: perDay.rows, by_status: byStatus.rows };
    });
    res.json(out);
  }));
  app.get('/api/metrics', admin, (req, res) => {
    const s = m.lat.slice().sort((a, b) => a - b), pct = q => (s.length ? Math.round(s[Math.min(s.length - 1, Math.floor(s.length * q))]) : 0);
    const mem = process.memoryUsage();
    res.json({ uptime_s: Math.round((Date.now() - started) / 1000), requests: m.requests, ok_2xx: m.s2xx, client_4xx: m.s4xx, server_5xx: m.s5xx,
      error_rate_pct: m.requests ? +(100 * m.s5xx / m.requests).toFixed(2) : 0, latency_ms: { p50: pct(0.5), p95: pct(0.95), p99: pct(0.99) },
      orders_since_start: m.orders, cache: Object.assign({ backend: cache.usingRedis() ? 'redis' : 'memory' }, cache.stats), rss_mb: Math.round(mem.rss / 1048576) });
  });

  app.use((req, res) => res.status(404).json({ error: 'not found' }));
  app.use((err, req, res, next) => {                       // eslint-disable-line no-unused-vars
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'invalid JSON' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'too large' });
    log.error('unhandled', { id: req.id, path: req.path, err: err.stack || err.message });
    res.status(err.status || 500).json({ error: err.status === 503 ? 'service unavailable' : 'internal error', id: req.id });
  });
  return app;
}

if (require.main === module) {
  const port = +process.env.PORT || 3000;
  const server = createApp().listen(port, '0.0.0.0', () => log.info('listening', { port, node: process.version, cache: cache.usingRedis() ? 'redis' : 'memory' }));
  server.keepAliveTimeout = 65000;                         // longer than the proxy's idle timeout, avoids random 502s
  const stop = sig => { log.info('shutting down', { sig }); server.close(() => db.close().then(() => process.exit(0))); setTimeout(() => process.exit(1), 10000).unref(); };
  process.on('SIGTERM', () => stop('SIGTERM')); process.on('SIGINT', () => stop('SIGINT'));
  process.on('unhandledRejection', e => log.error('unhandledRejection', { err: String(e && e.stack || e) }));
  process.on('uncaughtException', e => { log.error('uncaughtException', { err: e.stack }); setTimeout(() => process.exit(1), 500); });
}
module.exports = { createApp };
