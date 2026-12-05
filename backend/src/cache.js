'use strict';
const log = require('./logger');

// Redis if REDIS_URL is set, otherwise a small in-memory cache. If Redis is down we silently fall back to memory.
let redis = null;
if (process.env.REDIS_URL) {
  try {
    const Redis = require('ioredis');
    redis = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 1, enableOfflineQueue: false, lazyConnect: false });
    let lastWarn = 0;
    redis.on('error', e => { if (Date.now() - lastWarn > 30000) { lastWarn = Date.now(); log.warn('redis error (using memory cache meanwhile)', { err: e.message }); } });
  } catch (e) { log.warn('redis not available, using memory cache', { err: e.message }); }
}

const mem = new Map();      // key -> {v, exp}
const MAX = 500;
const inflight = new Map(); // key -> Promise (prevents many identical DB queries at once)
const stats = { hit: 0, miss: 0 };
let version = 1;            // bump to invalidate every product cache entry at once

const k = key => 'sushma:v' + version + ':' + key;

async function get(key) {
  const kk = k(key);
  if (redis && redis.status === 'ready') {
    try { const s = await redis.get(kk); if (s != null) return JSON.parse(s); } catch (e) { /* fall through */ }
  }
  const m = mem.get(kk);
  if (m && m.exp > Date.now()) return m.v;
  if (m) mem.delete(kk);
  return undefined;
}
async function set(key, value, ttlSec) {
  const kk = k(key);
  if (mem.size >= MAX) mem.delete(mem.keys().next().value);
  mem.set(kk, { v: value, exp: Date.now() + ttlSec * 1000 });
  if (redis && redis.status === 'ready') { try { await redis.set(kk, JSON.stringify(value), 'EX', ttlSec); } catch (e) { /* ignore */ } }
}
async function wrap(key, ttlSec, fn) {
  const hit = await get(key);
  if (hit !== undefined) { stats.hit++; return hit; }
  stats.miss++;
  if (inflight.has(key)) return inflight.get(key);
  const p = (async () => { try { const v = await fn(); await set(key, v, ttlSec); return v; } finally { inflight.delete(key); } })();
  inflight.set(key, p);
  return p;
}
function invalidateAll() { version++; mem.clear(); if (redis) log.info('cache invalidated', { version }); }
async function ping() { if (!redis) return null; try { return (await redis.ping()) === 'PONG'; } catch (e) { return false; } }

module.exports = { get, set, wrap, invalidateAll, ping, stats, usingRedis: () => !!redis };
