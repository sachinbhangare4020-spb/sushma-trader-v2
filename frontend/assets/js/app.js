/* Sushma Traders catalogue: browse, cart, GST breakdown, WhatsApp order. Plain JS, no build step. */
(function () {
  'use strict';
  var S = window.SITE || {};
  var t = I18N.t;
  var PAGE = 48;
  var CART_KEY = 'sushma_cart2', CUST_KEY = 'sushma_cust';

  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var inr = function (n, dec) { return '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: dec ? 2 : 0, maximumFractionDigits: dec ? 2 : 0 }); };
  var round2 = function (n) { return Math.round((n + Number.EPSILON) * 100) / 100; };
  var slug = function (s) { return String(s).toLowerCase().replace(/[^a-z0-9ऀ-ॿ]+/g, ' ').trim(); };
  var waNum = String(S.whatsapp || '').replace(/\D/g, '');
  var siteUrl = S.url || (location.origin + location.pathname);

  var brands = [], bById = {}, bByName = {}, prods = [], byId = {}, videos = [], brandCount = {};
  var cart = [], cust = {};
  var state = { brand: '', cat: '', q: '', sort: '', priced: false, shown: PAGE };

  /* ---------- data ---------- */
  function norm(p) {
    var b = bByName[p.brand] || {};
    var seen = {}, vs = [];
    (p.variants || []).forEach(function (v) {
      var label = (v.label || '').trim();
      if (/price on request/i.test(label)) label = '';
      var mrp = (typeof v.mrp === 'number' && v.mrp > 0) ? v.mrp : null;
      var k = label + '@' + (mrp || 0);
      if (seen[k]) return;
      seen[k] = 1; vs.push({ label: label, mrp: mrp, k: k });
    });
    if (!vs.length) vs.push({ label: '', mrp: null, k: '@0' });
    var priced = vs.filter(function (v) { return v.mrp; });
    var gst = typeof p.gst === 'number' ? p.gst : (typeof b.gst === 'number' ? b.gst : 18);
    return Object.assign({}, p, {
      vs: priced.length ? priced : vs,
      low: priced.length ? Math.min.apply(null, priced.map(function (v) { return v.mrp; })) : null,
      bid: b.id || '', gst: gst,
      nk: slug(p.name),
      key: slug([p.name, p.brand, p.cat, p.sub || '', (p.bullets || []).join(' ')].join(' '))
    });
  }

  function skeleton() {
    var h = '';
    for (var i = 0; i < 8; i++) h += '<div class="card skel" aria-hidden="true"><div class="ph"></div><div class="cb"><i></i><i></i><i class="s"></i></div></div>';
    $('#grid').innerHTML = h;
  }

  /* ---------- storage ---------- */
  function load(k, def) { try { return JSON.parse(localStorage.getItem(k) || ''); } catch (e) { return def; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function loadCart() {
    var c = load(CART_KEY, null);
    if (!c) { /* migrate the old catalogue's cart (variant index) once */
      var old = load('sushma_cart', []);
      c = [];
      (old || []).forEach(function (l) { var p = byId[l.id]; if (p && p.vs[l.vi]) c.push({ id: l.id, k: p.vs[l.vi].k, qty: l.qty }); });
    }
    cart = c.filter(function (l) { var p = byId[l.id]; return p && p.vs.some(function (v) { return v.k === l.k; }) && l.qty > 0; });
  }

  /* ---------- helpers ---------- */
  function catLabel(c) { return I18N.catLabel(c); }
  function vopts(p) {
    return p.vs.map(function (v, i) { return '<option value="' + i + '">' + esc(v.label || t('std_pack')) + (v.mrp ? ' · ' + inr(v.mrp) : '') + '</option>'; }).join('');
  }
  function lineIdx(id, k) { for (var i = 0; i < cart.length; i++) if (cart[i].id === id && cart[i].k === k) return i; return -1; }
  function info(l) { var p = byId[l.id]; return { p: p, v: p.vs.filter(function (v) { return v.k === l.k; })[0] || p.vs[0] }; }
  function priceHtml(v) {
    return v.mrp ? '<div class="pr">' + inr(v.mrp) + '<small>' + t('mrp') + '</small></div>' : '<div class="pr req">' + t('price_req') + '</div>';
  }
  function buyInner(p, vi) {
    var v = p.vs[vi] || p.vs[0], i = lineIdx(p.id, v.k);
    var ctl = i < 0
      ? '<button class="add" data-act="inc" type="button">' + (v.mrp ? t('add') : t('add_enq')) + '</button>'
      : '<div class="step"><button data-act="dec" type="button" aria-label="' + t('less') + '">−</button><span>' + cart[i].qty + '</span><button data-act="inc" type="button" aria-label="' + t('more_qty') + '">+</button></div>';
    return '<span class="pv">' + priceHtml(v) + '</span>' + ctl;
  }
  function refreshBuy(host) {
    var p = byId[host.dataset.id]; if (!p) return;
    var sel = host.querySelector('.vsel');
    host.querySelector('.buy').innerHTML = buyInner(p, sel ? +sel.value : 0);
  }
  function refreshAll(id) {
    document.querySelectorAll('[data-id="' + id + '"]').forEach(function (h) { if (h.querySelector('.buy')) refreshBuy(h); });
  }

  /* ---------- catalogue ---------- */
  function drawShelf() {
    var h = '<button class="tile" style="--c:#12202B" data-b="" aria-pressed="' + (state.brand === '') + '"><strong>' + t('all_brands') + '</strong><span>' + t('everything') + '</span><em>' + t('products_n', { n: prods.length }) + '</em></button>';
    brands.forEach(function (b) {
      h += '<button class="tile" style="--c:' + esc(b.color) + '" data-b="' + esc(b.id) + '" aria-pressed="' + (state.brand === b.id) + '"><strong>' + esc(b.name) + '</strong><span>' + esc(b.tag || '') + '</span><em>' + t('products_n', { n: brandCount[b.id] || 0 }) + '</em></button>';
    });
    $('#shelf').innerHTML = h;
  }

  function drawCats() {
    var m = {};
    prods.filter(function (p) { return !state.brand || p.bid === state.brand; }).forEach(function (p) {
      (m[p.cat] = m[p.cat] || { label: p.cat, n: 0 }).n++;
    });
    var keys = Object.keys(m).sort(function (a, b) { return catLabel(a).localeCompare(catLabel(b)); });
    var h = '<option value="">' + t('all_cats') + '</option>';
    keys.forEach(function (k) { h += '<option value="' + esc(k) + '">' + esc(catLabel(k)) + ' (' + m[k].n + ')</option>'; });
    $('#cat').innerHTML = h;
    if (!m[state.cat]) state.cat = '';
    $('#cat').value = state.cat;
  }

  function filtered() {
    var words = slug(state.q).split(' ').filter(Boolean);
    var r = prods.filter(function (p) {
      return (!state.brand || p.bid === state.brand) && (!state.cat || p.cat === state.cat) &&
        (!state.priced || p.low) && words.every(function (w) { return p.key.indexOf(w) > -1; });
    });
    if (state.sort === 'az') r = r.slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
    else if (state.sort === 'lo' || state.sort === 'hi') {
      var d = state.sort === 'lo' ? 1 : -1;
      r = r.slice().sort(function (a, b) { return a.low == null ? (b.low == null ? 0 : 1) : b.low == null ? -1 : (a.low - b.low) * d; });
    } else if (words.length) { /* best matches first: words found in the product name */
      var score = function (p) { return words.reduce(function (s, w) { return s + (p.nk.indexOf(w) > -1 ? 1 : 0) + (p.nk.indexOf(w) === 0 ? 1 : 0); }, 0); };
      r = r.map(function (p, i) { return { p: p, s: score(p), i: i }; }).sort(function (a, b) { return b.s - a.s || a.i - b.i; }).map(function (x) { return x.p; });
    }
    return r;
  }

  function cardHtml(p) {
    var b = bById[p.bid] || { color: '#888' };
    var pick = p.vs.length > 1 ? '<select class="vsel" aria-label="' + esc(t('std_pack')) + ': ' + esc(p.name) + '">' + vopts(p) + '</select>' : '<div class="vtxt">' + esc(p.vs[0].label) + '</div>';
    return '<article class="card" data-id="' + esc(p.id) + '">' +
      '<button class="ph" data-open type="button" aria-label="' + esc(p.name) + '"><img src="' + esc(p.img) + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async" width="200" height="200"></button>' +
      '<div class="cb"><div class="bn"><i style="--c:' + esc(b.color) + '"></i>' + esc(p.brand) + '</div>' +
      '<button class="nm" data-open type="button">' + esc(p.name) + '</button><div class="ct">' + esc(catLabel(p.cat)) + (p.sub ? ' · ' + esc(p.sub) : '') + '</div>' + pick +
      '<div class="buy">' + buyInner(p, 0) + '</div></div></article>';
  }

  function draw() {
    var r = filtered(), part = r.slice(0, state.shown);
    var html = part.map(cardHtml).join('');
    if (!part.length) {
      var ask = state.q ? ' <a class="askwa" target="_blank" rel="noopener" href="https://wa.me/' + waNum + '?text=' + encodeURIComponent(t('ask_text', { q: state.q })) + '">' + t('none_ask') + '</a>' : '';
      html = '<p class="none">' + t('none') + ask + '</p>';
    }
    $('#grid').innerHTML = html;
    $('#res').textContent = r.length === 1 ? t('res_1') : t('res_n', { n: r.length });
    var left = r.length - part.length;
    $('#more').hidden = left <= 0;
    $('#more').textContent = t('more', { n: Math.min(PAGE, left), left: left });
    ld(r);
    document.title = (state.brand && bById[state.brand] ? bById[state.brand].name + ' – ' : '') + (S.name || 'Sushma Traders') + ' | Fogg, Himalaya, Mamaearth, CUMI, Drools wholesale catalogue';
  }

  function ld(list) {
    var items = list.slice(0, 60).map(function (p, i) {
      var it = { '@type': 'Product', name: p.name, category: p.cat, image: siteUrl + p.img, brand: { '@type': 'Brand', name: p.brand } };
      if (p.low) it.offers = { '@type': 'Offer', priceCurrency: 'INR', price: String(p.low), availability: 'https://schema.org/InStock', url: siteUrl };
      return { '@type': 'ListItem', position: i + 1, item: it };
    });
    var store = { '@type': 'Store', name: S.name, url: siteUrl, description: S.tagline };
    if (S.phone) store.telephone = S.phone;
    if (S.email) store.email = S.email;
    if (S.address) store.address = { '@type': 'PostalAddress', streetAddress: S.address, addressCountry: 'IN' };
    if (S.hours) store.openingHours = S.hours;
    $('#ld').textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': [store, { '@type': 'ItemList', itemListElement: items }] });
  }

  /* ---------- cart + GST ---------- */
  function save() { store(CART_KEY, cart); }
  function toast(m) { var e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove('on'); }, 1600); }

  function setQty(id, k, d) {
    var i = lineIdx(id, k);
    if (i < 0) { if (d > 0) { cart.push({ id: id, k: k, qty: d }); if (cart.length === 1 && d === 1) toast(t('added')); } }
    else { cart[i].qty += d; if (cart[i].qty < 1) cart.splice(i, 1); }
    save(); drawCart(); refreshAll(id);
  }

  function calc() {
    var incl = S.priceIncludesGst !== false, rates = {}, items = 0, req = 0;
    cart.forEach(function (l) {
      var x = info(l); items += l.qty;
      if (!x.v.mrp) { req += l.qty; return; }
      var amt = x.v.mrp * l.qty, g = x.p.gst, tx = incl ? amt / (1 + g / 100) : amt, gs = incl ? amt - tx : amt * g / 100;
      var r = rates[g] = rates[g] || { taxable: 0, gst: 0 };
      r.taxable += tx; r.gst += gs;
    });
    var taxable = 0, gst = 0;
    Object.keys(rates).forEach(function (g) { taxable += rates[g].taxable; gst += rates[g].gst; });
    return { items: items, req: req, rates: rates, taxable: round2(taxable), gst: round2(gst), total: round2(taxable + gst), same: (cust.region || S.defaultRegion || 'same') !== 'other', incl: incl };
  }

  function gstRows(c, wa) {
    var rows = [[t('taxable'), c.taxable]];
    Object.keys(c.rates).sort(function (a, b) { return a - b; }).forEach(function (g) {
      var r = c.rates[g], amt = round2(r.gst);
      if (c.same) { var half = round2(amt / 2); rows.push([t('cgst', { r: g / 2 }), half]); rows.push([t('sgst', { r: g / 2 }), round2(amt - half)]); }
      else rows.push([t('igst', { r: g }), amt]);
    });
    return rows;
  }

  function drawCart() {
    var c = calc(), n = c.items;
    $('#cnt').textContent = n;
    document.body.classList.toggle('has-cart', n > 0);
    $('#cbarTxt').textContent = (n === 1 ? t('item_1') : t('items_n', { n: n })) + ' · ' + inr(c.total);
    $('#lines').innerHTML = cart.length ? cart.map(function (l, i) {
      var x = info(l), p = x.p, v = x.v;
      return '<div class="line"><img src="' + esc(p.img) + '" alt="" width="56" height="56"><div><p>' + esc(p.name) + '</p><small>' + esc(v.label || t('std_pack')) + (v.mrp ? ' · ' + inr(v.mrp) : ' · ' + t('price_req')) + '</small>' +
        '<div class="step sm"><button data-q="-1" data-i="' + i + '" type="button" aria-label="' + t('less') + '">−</button><span>' + l.qty + '</span><button data-q="1" data-i="' + i + '" type="button" aria-label="' + t('more_qty') + '">+</button></div></div>' +
        '<div class="lp">' + (v.mrp ? inr(v.mrp * l.qty) : '') + '<button class="rm" data-rm="' + i + '" type="button">' + t('remove') + '</button></div></div>';
    }).join('') : '<p class="empty">' + t('empty_cart') + '</p>';
    $('#cartForm').style.display = cart.length ? '' : 'none';
    $('#dfoot').style.display = cart.length ? '' : 'none';
    $('#sum').innerHTML = gstRows(c).map(function (r) { return '<div class="sr2"><span>' + esc(r[0]) + '</span><span>' + inr(r[1], true) + '</span></div>'; }).join('');
    $('#tot').textContent = inr(c.total, true);
    $('#totlbl').textContent = c.incl ? t('total_incl') : t('total_excl');
    $('#totnote').textContent = (c.incl ? t('note_gst_incl') : t('note_gst_excl')) + (c.req ? ' ' + t('note_req', { n: c.req }) : '');
    $('#wa').href = waUrl();
  }

  function waText() {
    var c = calc(), L = [];
    L.push('*New order – ' + (S.name || 'Sushma Traders') + '*');
    if (cust.name) L.push('Name: ' + cust.name);
    if (cust.shop) L.push('Shop: ' + cust.shop);
    if (cust.phone) L.push('Phone: ' + cust.phone);
    if (cust.gstin) L.push('GSTIN: ' + cust.gstin);
    if (cust.city) L.push('City: ' + cust.city);
    L.push('', '*Items*');
    cart.forEach(function (l, i) {
      var x = info(l);
      L.push((i + 1) + '. ' + x.p.name + (x.v.label ? ' (' + x.v.label + ')' : '') + ' x ' + l.qty + (x.v.mrp ? ' = ' + inr(x.v.mrp * l.qty) : ' = price on request'));
    });
    L.push('', '*Amount*');
    gstRows(c).forEach(function (r) { L.push(r[0] + ': ' + inr(r[1], true)); });
    L.push('*' + (c.incl ? 'Total (incl. GST)' : 'Total (GST added)') + ': ' + inr(c.total, true) + '*');
    L.push('Delivery: ' + (c.same ? 'same state (CGST + SGST)' : 'other state (IGST)'));
    if (c.req) L.push('Price on request items: ' + c.req);
    if (cust.notes) L.push('', 'Note: ' + cust.notes);
    return L.join('\n');
  }
  function waUrl() { return 'https://wa.me/' + waNum + '?text=' + encodeURIComponent(waText()); }

  var GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
  function validate() {
    var c = calc();
    if (!cart.length) return ['err_empty'];
    if (!cust.name || cust.name.trim().length < 2) return ['err_name', '#f_name'];
    var ph = String(cust.phone || '').replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
    if (!/^[6-9]\d{9}$/.test(ph)) return ['err_phone', '#f_phone'];
    if (cust.gstin && !GSTIN.test(cust.gstin)) return ['err_gstin', '#f_gstin'];
    if (S.minOrder && c.total < S.minOrder) return ['err_min', null, { n: inr(S.minOrder) }];
    return null;
  }
  function showErr(e) {
    var box = $('#err');
    if (!e) { box.hidden = true; box.textContent = ''; return; }
    box.hidden = false; box.textContent = t(e[0], e[2]);
    if (e[1]) $(e[1]).focus();
  }

  /* Optional: also store the order in the backend database. Fire and forget: WhatsApp never waits for it. */
  function saveOrder() {
    if (!S.apiUrl) return;
    var body = {
      customer: { name: cust.name, shop: cust.shop, phone: cust.phone, gstin: cust.gstin, city: cust.city },
      notes: cust.notes, region: cust.region || S.defaultRegion || 'same', priceIncludesGst: S.priceIncludesGst !== false,
      items: cart.map(function (l) { var x = info(l); return { id: l.id, name: x.p.name, label: x.v.label, qty: l.qty, mrp: x.v.mrp, gst: x.p.gst }; })
    };
    try {
      fetch(S.apiUrl.replace(/\/$/, '') + '/api/orders', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), keepalive: true }).catch(function () {});
    } catch (e) {}
  }

  function bindForm() {
    var map = { f_name: 'name', f_shop: 'shop', f_phone: 'phone', f_gstin: 'gstin', f_city: 'city', f_notes: 'notes' };
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id); el.value = cust[map[id]] || '';
      el.addEventListener('input', function () {
        cust[map[id]] = id === 'f_gstin' ? el.value.toUpperCase().trim() : el.value;
        if (id === 'f_gstin') el.value = cust.gstin;
        store(CUST_KEY, cust); $('#wa').href = waUrl(); showErr(null);
      });
    });
    var rg = $('#f_region'); rg.value = cust.region || S.defaultRegion || 'same';
    rg.addEventListener('change', function () { cust.region = rg.value; store(CUST_KEY, cust); drawCart(); });
  }

  function openCart(o) {
    document.body.classList.toggle('open', o);
    $('#drawer').setAttribute('aria-hidden', String(!o));
    if ('inert' in $('#drawer')) $('#drawer').inert = !o;
    if (o) $('#closeCart').focus(); else $('#cartBtn').focus();
  }

  /* ---------- detail dialog ---------- */
  function openDetail(id, keepHash) {
    var p = byId[id]; if (!p) return;
    var b = bById[p.bid] || {}, vid = videos.filter(function (v) { return v.match && p.name.toLowerCase().indexOf(v.match.toLowerCase()) > -1; })[0];
    var rel = prods.filter(function (x) { return x.id !== p.id && x.bid === p.bid && x.cat === p.cat; }).slice(0, 6);
    $('#dlg').innerHTML = '<button class="x dx" data-close type="button" aria-label="' + t('close') + '">&times;</button><div class="dg" data-id="' + esc(p.id) + '">' +
      '<img src="' + esc(p.img) + '" alt="' + esc(p.name) + '"><div><div class="bn"><i style="--c:' + esc(b.color || '#888') + '"></i>' + esc(p.brand) + (b.by ? ' · ' + esc(b.by) : '') + '</div>' +
      '<h3>' + esc(p.name) + '</h3><div class="ct">' + esc(catLabel(p.cat)) + (p.sub ? ' · ' + esc(p.sub) : '') + '</div>' +
      ((p.bullets || []).length ? '<ul>' + p.bullets.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      (p.carton ? '<p class="ct">' + t('carton') + ': ' + esc(p.carton) + '</p>' : '') +
      '<p class="ct">GST ' + p.gst + '%</p>' +
      (p.vs.length > 1 ? '<select class="vsel" aria-label="' + esc(t('std_pack')) + '">' + vopts(p) + '</select>' : '<div class="vtxt">' + esc(p.vs[0].label) + '</div>') +
      '<div class="buy">' + buyInner(p, 0) + '</div>' +
      '<button class="share" data-share="' + esc(p.id) + '" type="button">' + t('share') + '</button>' +
      (vid ? '<div class="vidbox" hidden></div>' : '') +
      '</div></div>' +
      (rel.length ? '<div class="rel"><h4>' + t('related') + '</h4><div class="relrow">' + rel.map(function (x) {
        return '<button type="button" data-rel="' + esc(x.id) + '"><img src="' + esc(x.img) + '" alt="" loading="lazy" width="64" height="64"><span>' + esc(x.name) + '</span></button>';
      }).join('') + '</div></div>' : '');
    if (vid) { /* show the video only if the file really exists in media/ */
      fetch(vid.file, { method: 'HEAD' }).then(function (r) {
        var box = $('#dlg .vidbox');
        if (r.ok && box) { box.innerHTML = '<video controls playsinline preload="none" poster="' + esc(vid.poster || '') + '" src="' + esc(vid.file) + '" aria-label="' + esc(vid.title || t('video')) + '"></video>'; box.hidden = false; }
      }).catch(function () {});
    }
    if (!$('#dlg').open) $('#dlg').showModal();
    $('#dlg').scrollTop = 0;
    if (!keepHash) history.replaceState(null, '', '#p=' + id);
  }
  function share(id) {
    var p = byId[id], url = siteUrl + '#p=' + id, txt = p.name + (p.low ? ' – from ' + inr(p.low) : '');
    if (navigator.share) navigator.share({ title: p.name, text: txt, url: url }).catch(function () {});
    else window.open('https://wa.me/?text=' + encodeURIComponent(txt + '\n' + url), '_blank', 'noopener');
  }

  /* ---------- events ---------- */
  function onCardClick(e) {
    var rel = e.target.closest('[data-rel]'); if (rel) return openDetail(rel.dataset.rel);
    var sh = e.target.closest('[data-share]'); if (sh) return share(sh.dataset.share);
    var host = e.target.closest('[data-id]'); if (!host) return;
    var id = host.dataset.id;
    if (e.target.closest('[data-open]')) return openDetail(id);
    var a = e.target.closest('[data-act]'); if (!a) return;
    var p = byId[id], sel = host.querySelector('.vsel'), v = p.vs[sel ? +sel.value : 0];
    setQty(id, v.k, a.dataset.act === 'inc' ? 1 : -1);
  }
  function onVariant(e) { if (e.target.classList.contains('vsel')) refreshBuy(e.target.closest('[data-id]')); }

  function setBrand(id) {
    state.brand = id; state.cat = ''; state.shown = PAGE;
    history.replaceState(null, '', id ? '#' + id : location.pathname + location.search);
    drawShelf(); drawCats(); draw();
  }
  function fromHash() {
    var h = location.hash.slice(1);
    if (h.indexOf('p=') === 0) { openDetail(h.slice(2), true); return; }
    if (bById[h] && state.brand !== h) { state.brand = h; state.cat = ''; state.shown = PAGE; drawShelf(); drawCats(); draw(); }
  }

  function redrawAll() {
    $('#q').placeholder = t('search_ph', { n: prods.length });
    $('#chipB').textContent = t('chip_brands', { n: brands.length });
    $('#chipP').textContent = t('chip_products', { n: Math.floor(prods.length / 10) * 10 });
    var ow = $('#owner');
    if (S.showOwner === false) ow.hidden = true;
    var _on = $('#ownerName'); if (_on) { _on.textContent = S.ownerName || ''; _on.hidden = !S.ownerName; }
    ow.querySelector('img').alt = t('owner_alt');
    var hw = $('#heroWa'); hw.hidden = !waNum; hw.href = 'https://wa.me/' + waNum;
    drawShelf(); drawCats(); draw(); drawCart();
    if ($('#dlg').open) { var host = $('#dlg [data-id]'); if (host) openDetail(host.dataset.id, true); }
  }

  function bind() {
    $('#shelf').addEventListener('click', function (e) {
      var tl = e.target.closest('.tile'); if (!tl) return;
      setBrand(tl.dataset.b); $('#list').scrollIntoView();
    });
    $('#cat').addEventListener('change', function (e) { state.cat = e.target.value; state.shown = PAGE; draw(); });
    $('#sort').addEventListener('change', function (e) { state.sort = e.target.value; state.shown = PAGE; draw(); });
    $('#priced').addEventListener('change', function (e) { state.priced = e.target.checked; state.shown = PAGE; draw(); });
    var qt;
    $('#q').addEventListener('input', function (e) { clearTimeout(qt); qt = setTimeout(function () { state.q = e.target.value.trim(); state.shown = PAGE; draw(); }, 150); });
    $('#more').addEventListener('click', function () { state.shown += PAGE; draw(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { if (en[0].isIntersecting && !$('#more').hidden) $('#more').click(); }, { rootMargin: '400px' }).observe($('#more'));
    }
    $('#grid').addEventListener('click', onCardClick);
    $('#grid').addEventListener('change', onVariant);
    $('#dlg').addEventListener('click', function (e) {
      if (e.target === $('#dlg') || e.target.closest('[data-close]')) return $('#dlg').close();
      onCardClick(e);
    });
    $('#dlg').addEventListener('change', onVariant);
    $('#dlg').addEventListener('close', function () {
      if (location.hash.indexOf('#p=') === 0) history.replaceState(null, '', state.brand ? '#' + state.brand : location.pathname + location.search);
    });
    window.addEventListener('hashchange', fromHash);

    $('#cartBtn').addEventListener('click', function () { openCart(true); });
    $('#cbar').addEventListener('click', function () { openCart(true); });
    $('#closeCart').addEventListener('click', function () { openCart(false); });
    $('#veil').addEventListener('click', function () { openCart(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('open')) openCart(false); });
    $('#lines').addEventListener('click', function (e) {
      var q = e.target.closest('[data-q]'), r = e.target.closest('[data-rm]'), l, id;
      if (q) { l = cart[+q.dataset.i]; id = l.id; l.qty += +q.dataset.q; if (l.qty < 1) cart.splice(+q.dataset.i, 1); }
      else if (r) { id = cart[+r.dataset.rm].id; cart.splice(+r.dataset.rm, 1); }
      else return;
      save(); drawCart(); refreshAll(id);
    });
    $('#clear').addEventListener('click', function () { var ids = cart.map(function (l) { return l.id; }); cart = []; save(); drawCart(); ids.forEach(refreshAll); toast(t('cleared')); });
    $('#copy').addEventListener('click', function () {
      var tx = waText();
      (navigator.clipboard ? navigator.clipboard.writeText(tx) : Promise.reject()).then(function () { toast(t('copied')); }, function () { toast(t('copy_fail')); });
    });
    $('#wa').addEventListener('click', function (e) {
      e.preventDefault();
      var err = validate(); showErr(err);
      if (err) return;
      var url = waUrl();
      if (url.length > 7000) { showErr(['err_long']); return; }
      saveOrder();
      window.open(url, '_blank', 'noopener');
    });
    document.addEventListener('error', function (e) {
      var el = e.target;
      if (el.tagName === 'IMG') { if (!el.dataset.fb) { el.dataset.fb = 1; el.src = 'img/placeholder.svg'; } }
      else if (el.tagName === 'VIDEO') { var w = el.closest('.vidbox'); if (w) w.remove(); }
    }, true);
    document.addEventListener('langchange', redrawAll);
  }

  /* ---------- start ---------- */
  skeleton();
  cust = load(CUST_KEY, {}) || {};
  bind();
  fetch('products.json').then(function (r) { return r.json(); }).then(function (d) {
    brands = d.brands; videos = d.videos || [];
    brands.forEach(function (b) { bById[b.id] = b; bByName[b.name] = b; });
    prods = d.products.map(norm);
    prods.forEach(function (p) { byId[p.id] = p; brandCount[p.bid] = (brandCount[p.bid] || 0) + 1; });
    loadCart(); bindForm();
    var h = location.hash.slice(1);
    if (bById[h]) state.brand = h;
    redrawAll();
    if (h.indexOf('p=') === 0) fromHash();
    I18N.apply();
  }).catch(function () { $('#grid').innerHTML = '<p class="none">' + t('load_err') + '</p>'; });
})();
