'use strict';
const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const clean = (s, max) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
const round2 = n => Math.round((n + Number.EPSILON) * 100) / 100;

function phone(p) { return String(p || '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, ''); }

function order(b) {
  if (!b || typeof b !== 'object') return { error: 'body must be JSON' };
  const c = b.customer || {};
  const name = clean(c.name, 80), ph = phone(c.phone), gstin = clean(c.gstin, 15).toUpperCase();
  if (name.length < 2) return { error: 'name is required' };
  if (!/^[6-9]\d{9}$/.test(ph)) return { error: 'valid 10 digit mobile number is required' };
  if (gstin && !GSTIN.test(gstin)) return { error: 'GSTIN is not valid' };
  if (!Array.isArray(b.items) || b.items.length < 1 || b.items.length > 200) return { error: 'items must have 1 to 200 lines' };

  const incl = b.priceIncludesGst !== false;
  let taxable = 0, gst = 0, count = 0;
  const items = [];
  for (const it of b.items) {
    if (!it || typeof it !== 'object' || typeof it.id !== 'string' || it.id.length > 40) return { error: 'bad item id' };
    const qty = Math.floor(+it.qty), mrp = it.mrp == null ? null : +it.mrp, rate = +it.gst;
    if (!(qty >= 1 && qty <= 9999)) return { error: 'bad quantity for ' + it.id };
    if (mrp != null && !(mrp >= 0 && mrp <= 1000000)) return { error: 'bad price for ' + it.id };
    if (!(rate >= 0 && rate <= 40)) return { error: 'bad gst rate for ' + it.id };
    count += qty;
    items.push({ id: it.id, name: clean(it.name, 200), label: clean(it.label, 60), qty, mrp, gst: rate });
    if (mrp) {              // totals are recomputed here, the browser's totals are never trusted
      const amt = mrp * qty, tx = incl ? amt / (1 + rate / 100) : amt;
      taxable += tx; gst += incl ? amt - tx : amt * rate / 100;
    }
  }
  return {
    value: {
      name, shop: clean(c.shop, 100), phone: ph, gstin: gstin || null, city: clean(c.city, 60), notes: clean(b.notes || c.notes, 500),
      region: b.region === 'other' ? 'other' : 'same', items, item_count: count,
      taxable: round2(taxable), gst: round2(gst), total: round2(taxable + gst)
    }
  };
}

function enquiry(b) {
  if (!b || typeof b !== 'object') return { error: 'body must be JSON' };
  const name = clean(b.name, 80), message = clean(b.message, 1000), ph = phone(b.phone);
  if (name.length < 2) return { error: 'name is required' };
  if (message.length < 3) return { error: 'message is required' };
  if (ph && !/^[6-9]\d{9}$/.test(ph)) return { error: 'mobile number is not valid' };
  return { value: { name, phone: ph || null, message } };
}

module.exports = { order, enquiry, phone };
