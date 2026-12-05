'use strict';
const test = require('node:test'), assert = require('node:assert');
const V = require('../src/validate');
const good = () => ({ customer: { name: 'Ravi', phone: '98765 43210', gstin: '27abcde1234f1z5' }, region: 'same',
  items: [{ id: 'p1', name: 'A', label: '1kg', qty: 2, mrp: 260, gst: 18 }, { id: 'p2', name: 'B', qty: 1, mrp: 999, gst: 18 }] });

test('order: totals are recomputed (GST included in MRP)', () => {
  const r = V.order(good()).value;
  assert.equal(r.total, 1519); assert.equal(r.taxable, 1287.29); assert.equal(r.gst, 231.71); assert.equal(r.item_count, 3);
  assert.equal(r.phone, '9876543210'); assert.equal(r.gstin, '27ABCDE1234F1Z5');
});
test('order: GST added on top when priceIncludesGst=false', () => {
  const b = good(); b.priceIncludesGst = false;
  assert.equal(V.order(b).value.total, 1792.42);
});
test('order: rejects bad input', () => {
  const bad = f => { const b = good(); f(b); return V.order(b).error; };
  assert.ok(bad(b => { b.customer.name = ''; }));
  assert.ok(bad(b => { b.customer.phone = '12345'; }));
  assert.ok(bad(b => { b.customer.gstin = 'BADGSTIN'; }));
  assert.ok(bad(b => { b.items = []; }));
  assert.ok(bad(b => { b.items[0].qty = 0; }));
  assert.ok(bad(b => { b.items[0].mrp = -5; }));
  assert.ok(bad(b => { b.items[0] = null; }));
  assert.ok(V.order(null).error);
});
test('order: price-on-request lines count but add no money', () => {
  const b = good(); b.items.push({ id: 'p3', name: 'C', qty: 4, mrp: null, gst: 18 });
  const r = V.order(b).value; assert.equal(r.total, 1519); assert.equal(r.item_count, 7);
});
test('enquiry validation', () => {
  assert.ok(V.enquiry({ name: 'A', message: 'hello' }).error);
  assert.ok(V.enquiry({ name: 'Anil', message: 'hi there', phone: '123' }).error);
  assert.ok(V.enquiry({ name: 'Anil', message: 'hi there', phone: '9876543210' }).value);
});
test('cache: wrap only runs the loader once for concurrent calls', async () => {
  const cache = require('../src/cache'); let n = 0;
  const f = () => new Promise(r => setTimeout(() => r(++n), 30));
  const [a, b, c] = await Promise.all([cache.wrap('x', 5, f), cache.wrap('x', 5, f), cache.wrap('x', 5, f)]);
  assert.deepEqual([a, b, c, n], [1, 1, 1, 1]);
  cache.invalidateAll(); assert.equal(await cache.wrap('x', 5, f), 2);
});
