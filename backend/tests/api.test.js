'use strict';
// Integration tests: need DATABASE_URL (a throw-away database!) and ADMIN_TOKEN. Skipped otherwise.
const test = require('node:test'), assert = require('node:assert');
process.env.ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'test-admin-token-1234567890';
process.env.ALLOWED_ORIGINS = 'https://allowed.example';
const skip = !process.env.DATABASE_URL && 'DATABASE_URL not set';
const { createApp } = require('../src/server');
let server, base;
const H = { 'content-type': 'application/json' }, A = { authorization: 'Bearer ' + process.env.ADMIN_TOKEN };
const call = (p, o) => fetch(base + p, o);

test('start', { skip }, async () => { server = createApp().listen(0); base = 'http://127.0.0.1:' + server.address().port; });
test('health + ready', { skip }, async () => {
  assert.equal((await call('/health')).status, 200);
  const r = await call('/ready'); assert.equal(r.status, 200); assert.equal((await r.json()).db, true);
});
test('products: filter, search, paging, cache headers', { skip }, async () => {
  const r = await call('/api/products?brand=Drools&limit=5'); const j = await r.json();
  assert.equal(j.total, 94); assert.equal(j.items.length, 5); assert.match(r.headers.get('cache-control'), /max-age=60/);
  assert.ok((await (await call('/api/products?q=fogg')).json()).total > 0);
  assert.equal((await (await call("/api/products?q=%25%27%3B--")).json()).total, 0);   // wildcard / SQL-ish input is harmless
  assert.equal((await call('/api/products/nope')).status, 404);
});
test('order: create, validate, admin list + status', { skip }, async () => {
  const body = { customer: { name: 'Ravi Kumar', phone: '9876543210', shop: 'Ravi Stores' }, items: [{ id: 'p000', name: 'Canine Creek Starter', label: '400g', qty: 2, mrp: 260, gst: 18 }] };
  const r = await call('/api/orders', { method: 'POST', headers: H, body: JSON.stringify(body) }); const j = await r.json();
  assert.equal(r.status, 201); assert.match(j.code, /^SO-\d{6}-[0-9A-F]{4}$/); assert.equal(j.total, 520);
  const bad = await call('/api/orders', { method: 'POST', headers: H, body: JSON.stringify({ customer: { name: 'x' } }) });
  assert.equal(bad.status, 400);
  assert.equal((await call('/api/orders', { method: 'POST', headers: H, body: '{oops' })).status, 400);
  assert.equal((await call('/api/admin/orders')).status, 401);
  assert.equal((await call('/api/admin/orders', { headers: { authorization: 'Bearer wrong' } })).status, 401);
  const list = await (await call('/api/admin/orders?limit=5', { headers: A })).json();
  assert.ok(list.items.find(o => o.code === j.code));
  assert.equal((await call('/api/admin/orders/' + j.code, { method: 'PATCH', headers: Object.assign({}, H, A), body: '{"status":"confirmed"}' })).status, 200);
  assert.equal((await call('/api/admin/orders/' + j.code, { method: 'PATCH', headers: Object.assign({}, H, A), body: '{"status":"bogus"}' })).status, 400);
  assert.ok((await (await call('/api/admin/stats', { headers: A })).json()).per_day.length >= 1);
});
test('admin price change invalidates the product cache', { skip }, async () => {
  const get = async () => (await (await call('/api/products/p000')).json()).variants[0].mrp;
  const before = await get(); assert.equal(before, 260); await get();                      // second call = cache hit
  const up = await call('/api/admin/products/p000', { method: 'PATCH', headers: Object.assign({}, H, A), body: JSON.stringify({ variants: [{ label: '400g', mrp: 275 }] }) });
  assert.equal(up.status, 200); assert.equal(await get(), 275);
  await call('/api/admin/products/p000', { method: 'PATCH', headers: Object.assign({}, H, A), body: JSON.stringify({ variants: [{ label: '400g', mrp: 260 }] }) });
});
test('cors: allowed origin yes, other origin no', { skip }, async () => {
  const ok = await call('/health', { headers: { origin: 'https://allowed.example' } }), no = await call('/health', { headers: { origin: 'https://evil.example' } });
  assert.equal(ok.headers.get('access-control-allow-origin'), 'https://allowed.example'); assert.equal(no.headers.get('access-control-allow-origin'), null);
});
test('rate limit on POST /api/enquiries', { skip }, async () => {
  let last; for (let i = 0; i < 12; i++) last = await call('/api/enquiries', { method: 'POST', headers: H, body: JSON.stringify({ name: 'Test', message: 'hello there' }) });
  assert.equal(last.status, 429);
});
test('metrics need token', { skip }, async () => {
  assert.equal((await call('/api/metrics')).status, 401);
  const m = await (await call('/api/metrics', { headers: A })).json(); assert.ok(m.requests > 0 && m.latency_ms.p95 >= 0);
});
test('stop', { skip }, async () => { server.close(); await require('../src/db').close(); });
