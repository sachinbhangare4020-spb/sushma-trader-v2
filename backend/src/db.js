'use strict';
const { Pool } = require('pg');
const log = require('./logger');

const SLOW = +process.env.SLOW_QUERY_MS || 200;
let pool = null;

if (process.env.DATABASE_URL) {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: +process.env.DB_POOL_MAX || 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
    statement_timeout: 8000,                       // a stuck query can never hang the API
    ssl: process.env.PGSSL === '1' ? { rejectUnauthorized: false } : undefined   // only needed for Railway's *public* proxy URL
  });
  pool.on('error', e => log.error('pg pool error', { err: e.message }));
} else {
  log.warn('DATABASE_URL is not set: database endpoints will return 503');
}

async function query(text, params) {
  if (!pool) { const e = new Error('database not configured'); e.status = 503; throw e; }
  const t0 = Date.now();
  try { return await pool.query(text, params); }
  finally {
    const ms = Date.now() - t0;
    if (ms >= SLOW) log.warn('slow query', { ms, sql: text.replace(/\s+/g, ' ').slice(0, 160) });
  }
}
const ready = async () => { try { await query('select 1'); return true; } catch (e) { return false; } };
const close = () => (pool ? pool.end() : Promise.resolve());

module.exports = { query, ready, close, hasDb: () => !!pool };
