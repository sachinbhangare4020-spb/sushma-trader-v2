'use strict';
// Runs sql/schema.sql. Railway runs this before every start (see railway.json). Safe to repeat.
const fs = require('fs'), path = require('path');
const db = require('../src/db');
(async () => {
  if (!db.hasDb()) { console.log('migrate: no DATABASE_URL, skipping'); return; }
  await db.query(fs.readFileSync(path.join(__dirname, '../sql/schema.sql'), 'utf8'));
  console.log('migrate: schema ok');
  // First deploy: if the products table is empty, load products.json automatically.
  const n = (await db.query('SELECT count(*)::int AS n FROM products')).rows[0].n;
  if (n === 0) await require('./seed').run();
  await db.close();
})().catch(e => { console.error('migrate failed:', e.message); process.exit(1); });
