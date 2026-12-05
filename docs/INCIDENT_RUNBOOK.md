# Incident runbook: severity, declare, fix, user update

Principle: pehle **assess**, phir **declare**, phir **fix**, phir **user ko batao**, aakhir mein **seekho**. Insaan WhatsApp se order de sakta hai, isliye frontend + WhatsApp ko bachana sabse upar hai.

## 1. Severity assess (30 second mein)
| Level | Matlab | Example | Kitni jaldi |
|---|---|---|---|
| **SEV-1 CRITICAL** | Customer order nahi de sakta ya data/security khatra | Pura site down; domain/SSL expire; **ADMIN_TOKEN/DB password leak**; orders ka data delete/corrupt; galat GST/price sab products par | Turant, sab kaam chhodo. Update har 30 min |
| **SEV-2 HIGH** | Bada hissa kharab, par WhatsApp se order ho sakta hai | API/DB down (site chal raha hai); response > 3 sec; ek poora brand ghayab; Telegram alerts band | 1 ghante ke andar |
| **SEV-3 MEDIUM** | Chhota hissa | Kuch products ke daam galat; ek image nahi; Hindi text galat | Aaj ya kal |
| **SEV-4 LOW** | Dikhne ki baat | Spelling, spacing | Agli release |

Sawal jo poochho: *Kya customer abhi order bhej sakta hai? Kya paisa ya private data khatre mein hai? Kitne log affected?* Jawab "nahi / haan / sab" ho to SEV-1.

## 2. Declare (SEV-1 ya SEV-2)
1. Time note karo (IST) aur ek line likho: `SEV-1 | 22:40 | Site open nahi ho raha | Owner: <aap>`.
2. Telegram/WhatsApp group mein bhejo (template niche).
3. Ek hi aadmi "incident owner" (akele ho to aap). Baki log sirf madad karein.

## 3. Pehle 15 minute: logs aur diagnosis
```
./tools/smoke.sh https://sushmatraders.in https://api.sushmatraders.in     # kaun sa check FAIL hai?
```
| Smoke result | Matlab | Kya dekho |
|---|---|---|
| Frontend FAIL, API OK | Cloudflare Pages / DNS / SSL | Cloudflare → Pages → Deployments (last deploy fail?); DNS records; SSL mode Full (strict); https://www.cloudflarestatus.com |
| API FAIL, frontend OK | Railway service | Railway → Deployments (crash? OOM?) → Logs: `error`, `uncaughtException`, `ECONN`; Metrics: RAM/CPU |
| `/ready` 503, `/health` OK | Database | Railway Postgres service status/logs; `DATABASE_URL` badla to nahi; disk full; logs mein `pg pool error` |
| Sab FAIL | Domain/DNS/Cloudflare | GoDaddy: domain expire? nameservers sahi? Cloudflare: "Active"? |
| Sirf certificate FAIL | SSL | Cloudflare → SSL/TLS; Railway custom domain certificate |
| Slow (5xx kam) | Load ya slow query | Logs `slow query`; `/api/metrics` p95; Railway Metrics; cache hit/miss |

Logs mein ye patterns:
- `"msg":"unhandled"` + `err` → code bug, request `id` se request dhundo.
- `"msg":"slow query"` → index/query dekho (`EXPLAIN ANALYZE`).
- `redis error` → Redis band, par API memory cache par chalti rahegi (SEV-3).
- 429 bahut → koi spam kar raha hai; Cloudflare → Security → WAF/Rate limiting.
- `listening` baar-baar → crash loop (restart policy 5 baar).

## 4. Fix / Mitigate (pehle bleed roko, phir fix)
1. **Galat deploy**: rollback (DEPLOY_RUNBOOK §11). Sabse tez ilaaj.
2. **API down**: website chalu rakho, `frontend/config.js` mein `apiUrl: ""` karke push karo (orders sirf WhatsApp se, database nahi: nuksaan kam).
3. **Secret leak**: Railway Variables mein `ADMIN_TOKEN` turant naya karo; DB password rotate; GitHub history check; (SEV-1).
4. **DB data galat**: koi aur write mat karo, latest backup se restore (`pg_restore`).
5. **Traffic attack**: Cloudflare → "Under Attack mode".

## 5. User update (website par banner + WhatsApp)
`frontend/config.js` mein `notice` bharo, push karo: site ke upar turant banner dikhega (English + Hindi).
```
notice: { en: "We are fixing a technical issue. Please send your order on WhatsApp.",
          hi: "हम एक तकनीकी समस्या ठीक कर रहे हैं। कृपया ऑर्डर WhatsApp पर भेजें।" },
```
Theek hone ke baad `notice: { en: "", hi: "" }`.

Templates
- **Declare (internal)**: `SEV-<n> | <time> | <kya toota> | asar: <kitne/kaun> | owner: <naam> | agla update: <time>`
- **Customer (Hindi)**: `नमस्ते, हमारी वेबसाइट में अभी तकनीकी दिक्कत है। आप अपना ऑर्डर इसी WhatsApp नंबर पर लिख कर भेज दें, हम पूरा करेंगे। जल्द ठीक करेंगे। धन्यवाद, सुषमा ट्रेडर्स`
- **Resolved**: `वेबसाइट अब ठीक चल रही है। असुविधा के लिए क्षमा करें।`
- Update frequency: SEV-1 har 30 min, SEV-2 har 60 min, chahe nayi khabar na ho ("abhi bhi dekh rahe hain").

## 6. Close aur seekho (24 ghante ke andar)
```
Incident: <title>            Severity: SEV-<n>
Start: <time>  Detected: <time>  Fixed: <time>  Duration: <min>
Asar: <kitne orders/log>      Root cause: <ek line>
Kya sahi chala: ...           Kya galat chala: ...
Action items (owner, date): 1) alert add karna ... 2) test add karna ...
```
Har SEV-1/2 ke baad kam se kam ek **naya alert ya test** jodo taaki wahi cheez dobara chup-chaap na ho.
