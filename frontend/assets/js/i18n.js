/* English / Hindi strings. Product names stay in English (brand names). */
(function () {
  'use strict';
  var D = {
    en: {
      search_ph: 'Search {n} products, e.g. Fogg, shampoo, sanding',
      search_ph_plain: 'Search products',
      your_list: 'Your list', view_list: 'View list', items_n: '{n} items', item_1: '1 item',
      all_brands: 'All brands', everything: 'Everything in one list', products_n: '{n} products',
      brands: 'Brands', all_cats: 'All categories', category: 'Category', sort: 'Sort',
      sort_default: 'Catalogue order', sort_az: 'Name A to Z', sort_lo: 'Price low to high', sort_hi: 'Price high to low',
      only_priced: 'Only with price', res_n: '{n} products', res_1: '1 product',
      add: 'Add', add_enq: 'Add to enquiry', price_req: 'Price on request', mrp: 'MRP', std_pack: 'Standard pack',
      more: 'Show {n} more ({left} left)', none: 'No products match. Try another word or clear the filters.',
      none_ask: 'Cannot find it? Ask us on WhatsApp', ask_text: 'Hello, do you have this product: {q}',
      load_err: 'Could not load products.json. Check that it sits next to index.html.',
      hero_eyebrow: 'Industrial, hardware and FMCG distributor',
      hero_h: 'Wholesale catalogue for shops and workshops',
      hero_p: 'Fogg, Himalaya, Mamaearth, CUMI, Drools and more in one place. Pick a brand, choose pack sizes and send your order on WhatsApp.',
      hero_cta1: 'Browse catalogue', hero_cta2: 'Order on WhatsApp',
      chip_brands: '{n} brands', chip_products: '{n}+ products', chip_gst: 'GST breakdown', chip_lang: 'Hindi and English',
      owner_role: 'Owner', owner_alt: 'Owner of Sushma Traders',
      how_h: 'How to order', how1_t: 'Choose', how1_p: 'Pick a brand and pack sizes.', how2_t: 'Review', how2_p: 'See MRP and the GST split.', how3_t: 'Send', how3_p: 'Send the list on WhatsApp.',
      empty_cart: 'Your list is empty. Add products and send the order on WhatsApp.',
      remove: 'Remove', less: 'Less', more_qty: 'More', close: 'Close',
      f_details: 'Your details', f_name: 'Your name', f_shop: 'Shop / business name', f_phone: 'Mobile number',
      f_gstin: 'GSTIN (optional)', f_city: 'City', f_notes: 'Notes (optional)',
      f_region: 'Delivery to', f_same: 'Same state (CGST + SGST)', f_other: 'Other state (IGST)',
      err_empty: 'Add at least one product to your list.', err_name: 'Please enter your name.',
      err_phone: 'Enter a valid 10 digit mobile number.', err_gstin: 'This GSTIN does not look right. Check it or leave it empty.',
      err_min: 'Minimum order is {n}.', err_long: 'The list is too long for one WhatsApp message. Use Copy list and paste it in WhatsApp.',
      taxable: 'Taxable value', cgst: 'CGST {r}%', sgst: 'SGST {r}%', igst: 'IGST {r}%',
      total_incl: 'Total (incl. GST)', total_excl: 'Total (GST added)',
      note_gst_incl: 'MRP includes GST. The split above is calculated from MRP. The final trade rate is confirmed after you send the order.',
      note_gst_excl: 'GST is added on top of MRP. The final trade rate is confirmed after you send the order.',
      note_req: '{n} item(s) are price on request and not in the total.',
      send_wa: 'Send order on WhatsApp', copy: 'Copy list', clear: 'Clear list', copied: 'List copied', copy_fail: 'Could not copy. Use Send on WhatsApp.',
      added: 'Added to your list', cleared: 'List cleared',
      carton: 'Carton', share: 'Share', video: 'Product video', related: 'More like this',
      nav_home: 'Home', nav_about: 'About', nav_contact: 'Contact', nav_policies: 'Policies',
      f_brands: 'Brands', f_links: 'Links', f_contact: 'Contact', f_install: 'Install app',
      f_note: 'Prices are MRP taken from brand catalogues and may have changed. The final rate is confirmed when you send your order.',
      wa_float: 'Chat on WhatsApp', lang_btn: 'हिंदी', lang_aria: 'Switch to Hindi',
      contact_none: 'Please use the order list on the home page and send it on WhatsApp.',
      cf_name: 'Your name', cf_msg: 'Your message', cf_send: 'Send on WhatsApp',
      c_phone: 'Phone', c_wa: 'WhatsApp', c_email: 'Email', c_addr: 'Address', c_hours: 'Hours', c_gstin: 'GSTIN', c_map: 'Open in Google Maps',
      brand_open: 'Open in catalogue', page_404: 'Page not found', page_404_p: 'This page does not exist. Go back to the catalogue.'
    },
    hi: {
      search_ph: '{n} प्रोडक्ट में खोजें, जैसे Fogg, shampoo, sanding',
      search_ph_plain: 'प्रोडक्ट खोजें',
      your_list: 'आपकी लिस्ट', view_list: 'लिस्ट देखें', items_n: '{n} आइटम', item_1: '1 आइटम',
      all_brands: 'सभी ब्रांड', everything: 'सब कुछ एक जगह', products_n: '{n} प्रोडक्ट',
      brands: 'ब्रांड', all_cats: 'सभी कैटेगरी', category: 'कैटेगरी', sort: 'क्रम',
      sort_default: 'कैटलॉग क्रम', sort_az: 'नाम A से Z', sort_lo: 'कम कीमत पहले', sort_hi: 'ज़्यादा कीमत पहले',
      only_priced: 'सिर्फ़ कीमत वाले', res_n: '{n} प्रोडक्ट', res_1: '1 प्रोडक्ट',
      add: 'जोड़ें', add_enq: 'पूछताछ में जोड़ें', price_req: 'कीमत पूछें', mrp: 'MRP', std_pack: 'स्टैंडर्ड पैक',
      more: '{n} और दिखाएँ ({left} बाकी)', none: 'कोई प्रोडक्ट नहीं मिला। दूसरा शब्द आज़माएँ या फ़िल्टर हटाएँ।',
      none_ask: 'नहीं मिला? WhatsApp पर हमसे पूछें', ask_text: 'नमस्ते, क्या आपके पास यह प्रोडक्ट है: {q}',
      load_err: 'products.json लोड नहीं हुई। जाँचें कि वह index.html के साथ रखी है।',
      hero_eyebrow: 'इंडस्ट्रियल, हार्डवेयर और FMCG डिस्ट्रीब्यूटर',
      hero_h: 'दुकानों और वर्कशॉप के लिए थोक कैटलॉग',
      hero_p: 'Fogg, Himalaya, Mamaearth, CUMI, Drools और बहुत कुछ, एक ही जगह। ब्रांड चुनें, पैक साइज़ चुनें और ऑर्डर WhatsApp पर भेजें।',
      hero_cta1: 'कैटलॉग देखें', hero_cta2: 'WhatsApp पर ऑर्डर करें',
      chip_brands: '{n} ब्रांड', chip_products: '{n}+ प्रोडक्ट', chip_gst: 'GST बँटवारा', chip_lang: 'हिंदी और English',
      owner_role: 'ओनर', owner_alt: 'सुषमा ट्रेडर्स के ओनर',
      how_h: 'ऑर्डर कैसे करें', how1_t: 'चुनें', how1_p: 'ब्रांड और पैक साइज़ चुनें।', how2_t: 'देखें', how2_p: 'MRP और GST का बँटवारा देखें।', how3_t: 'भेजें', how3_p: 'लिस्ट WhatsApp पर भेजें।',
      empty_cart: 'आपकी लिस्ट खाली है। प्रोडक्ट जोड़ें और ऑर्डर WhatsApp पर भेजें।',
      remove: 'हटाएँ', less: 'कम', more_qty: 'ज़्यादा', close: 'बंद करें',
      f_details: 'आपकी जानकारी', f_name: 'आपका नाम', f_shop: 'दुकान / फर्म का नाम', f_phone: 'मोबाइल नंबर',
      f_gstin: 'GSTIN (वैकल्पिक)', f_city: 'शहर', f_notes: 'नोट (वैकल्पिक)',
      f_region: 'डिलीवरी', f_same: 'उसी राज्य में (CGST + SGST)', f_other: 'दूसरे राज्य में (IGST)',
      err_empty: 'लिस्ट में कम से कम एक प्रोडक्ट जोड़ें।', err_name: 'कृपया अपना नाम लिखें।',
      err_phone: '10 अंकों का सही मोबाइल नंबर लिखें।', err_gstin: 'यह GSTIN सही नहीं लग रहा। जाँचें या खाली छोड़ दें।',
      err_min: 'न्यूनतम ऑर्डर {n} का है।', err_long: 'लिस्ट एक WhatsApp संदेश के लिए बहुत लंबी है। "लिस्ट कॉपी करें" दबाकर WhatsApp में पेस्ट करें।',
      taxable: 'टैक्स योग्य राशि', cgst: 'CGST {r}%', sgst: 'SGST {r}%', igst: 'IGST {r}%',
      total_incl: 'कुल (GST सहित)', total_excl: 'कुल (GST जोड़कर)',
      note_gst_incl: 'MRP में GST शामिल है। ऊपर का बँटवारा MRP से निकाला गया है। अंतिम ट्रेड रेट ऑर्डर भेजने के बाद बताया जाएगा।',
      note_gst_excl: 'MRP के ऊपर GST जोड़ा गया है। अंतिम ट्रेड रेट ऑर्डर भेजने के बाद बताया जाएगा।',
      note_req: '{n} आइटम की कीमत पूछनी है, वे कुल में शामिल नहीं हैं।',
      send_wa: 'WhatsApp पर ऑर्डर भेजें', copy: 'लिस्ट कॉपी करें', clear: 'लिस्ट खाली करें', copied: 'लिस्ट कॉपी हो गई', copy_fail: 'कॉपी नहीं हुई। WhatsApp पर भेजें दबाएँ।',
      added: 'लिस्ट में जुड़ गया', cleared: 'लिस्ट खाली हो गई',
      carton: 'कार्टन', share: 'शेयर करें', video: 'प्रोडक्ट वीडियो', related: 'ऐसे और प्रोडक्ट',
      nav_home: 'होम', nav_about: 'हमारे बारे में', nav_contact: 'संपर्क', nav_policies: 'नीतियाँ',
      f_brands: 'ब्रांड', f_links: 'लिंक', f_contact: 'संपर्क', f_install: 'ऐप इंस्टॉल करें',
      f_note: 'कीमतें ब्रांड कैटलॉग का MRP हैं और बदल सकती हैं। अंतिम रेट ऑर्डर भेजने पर बताया जाएगा।',
      wa_float: 'WhatsApp पर चैट करें', lang_btn: 'English', lang_aria: 'अंग्रेज़ी में बदलें',
      contact_none: 'कृपया होम पेज पर ऑर्डर लिस्ट बनाकर WhatsApp पर भेजें।',
      cf_name: 'आपका नाम', cf_msg: 'आपका संदेश', cf_send: 'WhatsApp पर भेजें',
      c_phone: 'फ़ोन', c_wa: 'WhatsApp', c_email: 'ईमेल', c_addr: 'पता', c_hours: 'समय', c_gstin: 'GSTIN', c_map: 'Google Maps में खोलें',
      brand_open: 'कैटलॉग में खोलें', page_404: 'पेज नहीं मिला', page_404_p: 'यह पेज मौजूद नहीं है। कैटलॉग पर वापस जाएँ।'
    },
    cat: {
      'Dog food': 'डॉग फ़ूड', 'Cat food': 'कैट फ़ूड', 'Treats & health': 'ट्रीट्स और हेल्थ',
      'Car care': 'कार केयर', 'Adhesives & Sealants': 'एडहेसिव और सीलेंट', 'Hardware fittings': 'हार्डवेयर फिटिंग',
      'Tapes': 'टेप', 'Abrasives': 'एब्रेसिव', 'Shine Line (auto-body)': 'शाइन लाइन (ऑटो-बॉडी)',
      'Sanding sheets': 'सैंडिंग शीट', 'Sanding discs': 'सैंडिंग डिस्क', 'Sanding rolls': 'सैंडिंग रोल', 'Cutting wheels': 'कटिंग व्हील', 'Power tools': 'पावर टूल्स', 'Cutting blades': 'कटिंग ब्लेड', 'Wood cutting blades': 'वुड कटिंग ब्लेड',
      'Laundry soap': 'कपड़े धोने का साबुन', 'Detergent powder': 'डिटर्जेंट पाउडर', 'Detergent cake': 'डिटर्जेंट केक',
      'Dishwash': 'बर्तन धोने का', 'Liquid detergent': 'लिक्विड डिटर्जेंट',
      'Men fragrance': 'पुरुषों की ख़ुशबू', 'Women fragrance': 'महिलाओं की ख़ुशबू', 'Skin care': 'स्किन केयर', 'Grooming': 'ग्रूमिंग',
      'Baby care': 'बेबी केयर', 'Hair care': 'हेयर केयर', 'Skin & body care': 'स्किन और बॉडी केयर', 'Oral care': 'ओरल केयर', 'Lip care': 'लिप केयर',
      'Sanitary pads': 'सैनिटरी पैड', 'Baby diapers': 'बेबी डायपर', 'Adult diapers': 'एडल्ट डायपर', 'Hair removal': 'हेयर रिमूवल',
      'Face Care': 'फ़ेस केयर', 'Makeup': 'मेकअप', 'Body Care': 'बॉडी केयर', 'Baby': 'बेबी'
    }
  };

  var lang = 'en';
  try { lang = localStorage.getItem('sushma_lang') || ''; } catch (e) {}
  if (lang !== 'hi' && lang !== 'en') lang = (navigator.language || '').toLowerCase().indexOf('hi') === 0 ? 'hi' : 'en';

  function t(key, vars) {
    var s = (D[lang] && D[lang][key]) || D.en[key] || key;
    if (vars) for (var k in vars) s = s.split('{' + k + '}').join(vars[k]);
    return s;
  }
  function catLabel(c) { return lang === 'hi' && D.cat[c] ? D.cat[c] : c; }

  function apply(root) {
    root = root || document;
    document.documentElement.lang = lang;
    root.querySelectorAll('[data-i18n]').forEach(function (e) { e.textContent = t(e.getAttribute('data-i18n')); });
    root.querySelectorAll('[data-i18n-ph]').forEach(function (e) { e.placeholder = t(e.getAttribute('data-i18n-ph')); });
    root.querySelectorAll('[data-i18n-aria]').forEach(function (e) { e.setAttribute('aria-label', t(e.getAttribute('data-i18n-aria'))); });
    root.querySelectorAll('[data-lang-toggle]').forEach(function (b) { b.textContent = t('lang_btn'); b.setAttribute('aria-label', t('lang_aria')); });
  }
  function setLang(l) {
    lang = l === 'hi' ? 'hi' : 'en';
    try { localStorage.setItem('sushma_lang', lang); } catch (e) {}
    apply();
    document.dispatchEvent(new CustomEvent('langchange', { detail: lang }));
  }

  window.I18N = { t: t, catLabel: catLabel, apply: apply, setLang: setLang, get lang() { return lang; } };
  document.documentElement.lang = lang;
})();
