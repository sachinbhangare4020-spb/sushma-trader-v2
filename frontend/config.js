/* ============================================================
   SUSHMA TRADERS: SITE SETTINGS
   Yahi ek file edit karni hai. Baaki code ko haath mat lagao.
   Jo field khali ("") hai wo website par dikhegi hi nahi.
   ============================================================ */
window.SITE = {
  name: "Sushma Traders",
  tagline: "Industrial, hardware and FMCG distributor",

  // Live website address (end mein / zaroori hai)
  url: "https://sushma-trader-v2.sachinbhangare4020.workers.dev/",

  // Owner (pehle page par photo ke saath dikhta hai). Naam khali = sirf "Owner" likha aayega.
  ownerName: "",
  showOwner: true,

  // Backend API (Railway) ka address, e.g. "https://api.sushmatraders.in". Khali = sirf WhatsApp, koi backend nahi.
  // Set karoge to har order/enquiry database mein bhi save hogi (WhatsApp tab bhi khulega).
  apiUrl: "https://sushma-trader-v2-production.up.railway.app",

  // WhatsApp number country code ke saath, bina + aur space: "919876543210"
  // Khali chhodoge to customer WhatsApp mein khud contact chunega.
  whatsapp: "",

  phone: "",            // e.g. "+91 98765 43210"
  email: "",            // e.g. "orders@sushmatraders.in"
  address: "",          // poora address
  hours: "",            // e.g. "Mon to Sat, 10:00 am to 7:00 pm"
  mapUrl: "",           // Google Maps share link
  gstin: "",            // e.g. "27ABCDE1234F1Z5"

  // Site ke upar notice banner (incident ya offer ke liye). Dono khali = banner nahi.
  notice: { en: "", hi: "" },

  // GST settings
  // true  = catalogue MRP mein GST already included hai (India mein MRP hamesha inclusive hota hai)
  // false = MRP ke upar GST alag se jodna hai
  priceIncludesGst: true,

  // Minimum order value in rupees (0 = koi minimum nahi)
  minOrder: 0,

  // Cart mein "Same state / Other state" ka default: "same" (CGST + SGST) ya "other" (IGST)
  defaultRegion: "same"
};
