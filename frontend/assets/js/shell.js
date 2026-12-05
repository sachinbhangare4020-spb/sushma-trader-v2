/* Shared header (simple pages), footer, language toggle, WhatsApp button, install prompt, service worker. */
(function () {
  'use strict';
  var S = window.SITE || {};
  var t = I18N.t;
  var sc = document.currentScript;
  var BASE = sc && sc.src ? sc.src.replace(/assets\/js\/shell\.js.*$/, '') : './';
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var waNum = String(S.whatsapp || '').replace(/\D/g, '');

  /* header for pages other than the catalogue */
  var h = document.getElementById('hdr');
  if (h && h.hasAttribute('data-simple')) {
    h.className = 'top';
    h.innerHTML = '<div class="wrap bar simple"><a class="logo" href="' + BASE + '"><img src="' + BASE + 'assets/logo/mark.svg" alt="" width="36" height="36"><span>' + esc(S.name || 'Sushma Traders') + '</span></a>' +
      '<nav class="nav" aria-label="Main"><a href="' + BASE + '" data-i18n="nav_home">Home</a><a href="' + BASE + 'about.html" data-i18n="nav_about">About</a><a href="' + BASE + 'contact.html" data-i18n="nav_contact">Contact</a></nav>' +
      '<button class="langbtn" data-lang-toggle type="button"></button></div>';
  }

  /* notice banner (incident or offer), set in config.js */
  if (S.notice && (S.notice.en || S.notice.hi)) {
    var nb = document.createElement('div');
    nb.className = 'notice'; nb.setAttribute('role', 'status');
    var hdrEl = document.querySelector('header.top');
    if (hdrEl) hdrEl.insertAdjacentElement('afterend', nb); else document.body.prepend(nb);
    var drawNotice = function () { nb.textContent = (I18N.lang === 'hi' && S.notice.hi) || S.notice.en || S.notice.hi; };
    drawNotice(); document.addEventListener('langchange', drawNotice);
  }

  /* footer */
  var f = document.getElementById('foot');
  if (f) {
    var contact = '';
    if (S.phone) contact += '<li><a href="tel:' + esc(S.phone.replace(/[^\d+]/g, '')) + '">' + esc(S.phone) + '</a></li>';
    if (waNum) contact += '<li><a href="https://wa.me/' + waNum + '" target="_blank" rel="noopener">WhatsApp</a></li>';
    if (S.email) contact += '<li><a href="mailto:' + esc(S.email) + '">' + esc(S.email) + '</a></li>';
    if (S.address) contact += '<li>' + esc(S.address) + '</li>';
    if (S.gstin) contact += '<li>GSTIN: ' + esc(S.gstin) + '</li>';
    f.innerHTML = '<div class="wrap fgrid">' +
      '<div><strong class="flogo"><img src="' + BASE + 'assets/logo/mark.svg" alt="" width="28" height="28">' + esc(S.name || '') + '</strong><p>' + esc(S.tagline || '') + '</p><p class="fnote" data-i18n="f_note"></p>' +
      '<button class="installbtn" id="installBtn" type="button" hidden data-i18n="f_install"></button></div>' +
      '<div><h2 data-i18n="f_brands"></h2><ul id="fbrands"></ul></div>' +
      '<div><h2 data-i18n="f_links"></h2><ul><li><a href="' + BASE + '" data-i18n="nav_home"></a></li><li><a href="' + BASE + 'about.html" data-i18n="nav_about"></a></li>' +
      '<li><a href="' + BASE + 'contact.html" data-i18n="nav_contact"></a></li><li><a href="' + BASE + 'policies.html" data-i18n="nav_policies"></a></li></ul>' +
      (contact ? '<h2 class="h2b" data-i18n="f_contact"></h2><ul>' + contact + '</ul>' : '') + '</div></div>' +
      '<div class="wrap fcopy">&copy; ' + new Date().getFullYear() + ' ' + esc(S.name || '') + '</div>';
    fetch(BASE + 'products.json').then(function (r) { return r.json(); }).then(function (d) {
      document.getElementById('fbrands').innerHTML = d.brands.map(function (b) {
        return '<li><a href="' + BASE + 'brands/' + esc(b.id) + '.html">' + esc(b.name) + '</a></li>';
      }).join('');
    }).catch(function () {});
  }

  /* floating WhatsApp button (only when a number is set) */
  if (waNum) {
    var a = document.createElement('a');
    a.className = 'wafab'; a.href = 'https://wa.me/' + waNum; a.target = '_blank'; a.rel = 'noopener';
    a.setAttribute('data-i18n-aria', 'wa_float');
    a.innerHTML = '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><path fill="#fff" d="M16 3C9 3 3.4 8.6 3.4 15.5c0 2.4.7 4.7 1.9 6.6L3.2 29l7.1-2.1a12.6 12.6 0 0 0 5.7 1.4c6.9 0 12.6-5.6 12.6-12.5S22.900 3 16 3zm0 22.700c-1.800 0-3.600-.5-5.100-1.400l-.4-.2-4.200 1.200 1.200-4.100-.3-.4a10.300 10.300 0 0 1-1.600-5.400C5.600 9.800 10.300 5.200 16 5.200s10.400 4.600 10.400 10.300S21.700 25.700 16 25.700zm5.700-7.700c-.3-.2-1.800-.9-2.100-1s-.5-.2-.7.200-.8 1-1 1.200-.4.200-.7.100a8.400 8.400 0 0 1-4.200-3.600c-.3-.6.300-.5.900-1.700.1-.2 0-.4 0-.5l-1-2.300c-.2-.6-.5-.5-.7-.5h-.6a1.200 1.200 0 0 0-.9.400 3.800 3.800 0 0 0-1.200 2.800c0 1.700 1.200 3.300 1.400 3.500s2.400 3.700 5.800 5.100c2.100.9 2.900.9 4 .8a3.400 3.400 0 0 0 2.200-1.600 2.700 2.700 0 0 0 .2-1.600c-.1-.1-.3-.2-.6-.4z"/></svg>';
    document.body.appendChild(a);
  }

  /* language toggle */
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-lang-toggle]')) I18N.setLang(I18N.lang === 'hi' ? 'en' : 'hi');
  });
  I18N.apply();

  /* install prompt */
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    var b = document.getElementById('installBtn'); if (b) b.hidden = false;
  });
  document.addEventListener('click', function (e) {
    if (e.target.id === 'installBtn' && deferred) { deferred.prompt(); deferred = null; e.target.hidden = true; }
  });

  /* service worker (works only on https or localhost) */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register(BASE + 'sw.js').catch(function () {}); });
  }
})();
