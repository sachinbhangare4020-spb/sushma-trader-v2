# Deploy runbook: GitHub → Railway (backend) → Cloudflare (frontend) → GoDaddy domain

Time needed: about 90 minutes the first time. Screens of Railway, Cloudflare and GoDaddy change now and then, so button names can differ a little, the steps stay the same.
**Rule: koi bhi password / token chat ya GitHub mein paste mat karo.** Sirf Railway/Cloudflare ke Variables/Secrets mein daalo.

---------------------------------------------------------------------------------------------------
## 0. Pehle local par check (5 min)
```
cd backend && npm install && cp .env.example .env     # .env mein apni values
npm test                                              # DATABASE_URL set ho to 15 tests chalte hain
```

## 1. GitHub repo
1. github.com → New repository → `sushma-trader` → **Private** (orders ka code private rakho).
2. Is folder mein:
```
git init && git add . && git commit -m "Sushma Traders website + backend"
git branch -M main
git remote add origin https://github.com/<aapka-username>/sushma-trader.git
git push -u origin main
```
3. `.env` file kabhi commit nahi hoti (`.gitignore` mein hai). `git status` mein `.env` dikhe to ruko.

## 2. Railway: backend deploy
1. railway.com → **New Project → Deploy from GitHub repo** → `sushma-trader` chuno (Railway ko GitHub access do).
2. Service ke **Settings → Root Directory = `/backend`**. (`backend/railway.json` pehle se healthcheck `/health` aur `migrate → start` set karta hai.)
3. Project mein **+ New → Database → Add PostgreSQL**. (Optional cache: **+ New → Database → Add Redis**.)
4. Backend service → **Variables** → ye daalo:

| Variable | Value |
|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}`  (Railway reference, private network, free of internet) |
| `REDIS_URL` | `${{Redis.REDIS_URL}}`  (Redis nahi liya to ye variable mat banao: memory cache chalega) |
| `NODE_ENV` | `production` |
| `ALLOWED_ORIGINS` | `https://sushmatraders.in,https://www.sushmatraders.in` (apna domain; trailing `/` nahi) |
| `ADMIN_TOKEN` | apne computer par `openssl rand -hex 32` chalao aur output paste karo |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | optional (step 7) |
| `SLOW_QUERY_MS` | `200` |

5. Deploy hone do (Deployments tab). Pehli baar `migrate` tables banata hai aur `backend/data/products.json` se **617 products khud load** kar deta hai.
6. **Settings → Networking → Generate Domain**. Mila hua `xxxx.up.railway.app` kholo: `https://xxxx.up.railway.app/ready` par `{"ok":true,"db":true,...}` aana chahiye.

### Logs kaise dekhein
- Railway → service → **Deployments → View Logs** (build logs alag, runtime logs alag).
- Har line JSON hai: `{"level":"error","msg":"unhandled","id":"ab12..","path":"/api/orders"}`. Search box mein `error`, `slow query`, `order saved`, `req` likho.
- Kisi customer ki dikkat: response ka `id` (request id) logs mein search karo, poori kahani mil jaati hai.
- Healthy start ki pehchan: `listening`, `migrate: schema ok`, `seed: 617 products`.

## 3. Cloudflare par domain jodna (GoDaddy se alag domain ke liye)
Domain GoDaddy se kharida hai to usse Cloudflare par "point" karte hain:
1. dash.cloudflare.com → **Add a domain** → `sushmatraders.in` → **Free** plan.
2. Cloudflare purane DNS records scan karega. **Check karo ki MX / email records aaye ya nahi** (agar business email use karte ho), warna email band ho sakta hai.
3. Cloudflare 2 nameservers dega (jaise `xxx.ns.cloudflare.com`).
4. **GoDaddy** → My Products → Domain → **DNS → Nameservers → Change → "I'll use my own nameservers"** → dono Cloudflare nameservers paste → Save.
5. Cloudflare par "Active" aane tak 10 min se 24 ghante lag sakte hain. Mail aayegi.

## 4. Frontend: Cloudflare Pages
1. Cloudflare → **Workers & Pages → Create → Pages → Connect to Git** → `sushma-trader`.
2. Build settings: **Framework: None, Build command: (khali), Build output directory: `frontend`**.
3. Deploy. Test: `https://<project>.pages.dev` kholo.
4. Pages project → **Custom domains → Set up a domain**: `sushmatraders.in` aur `www.sushmatraders.in`. (Domain Cloudflare par hai to DNS records khud ban jaate hain.)
5. `frontend/_headers` file security headers aur cache rules (photos 1 saal, price list 5 min) khud laga deti hai.

## 5. DNS records (final tasveer)
| Type | Name | Target | Proxy |
|---|---|---|---|
| CNAME | `@` (sushmatraders.in) | `<project>.pages.dev` (Pages khud banata hai) | Proxied (orange) |
| CNAME | `www` | `<project>.pages.dev` | Proxied |
| CNAME | `api` | `xxxx.up.railway.app` (Railway se) | Proxied (orange) |
| TXT | jo Railway "verify" ke liye bataye | Railway value | DNS only |

Backend ka custom domain: Railway service → **Settings → Networking → Custom Domain → `api.sushmatraders.in`**. Railway ek CNAME target (aur kabhi TXT) dikhata hai wahi Cloudflare mein daalo.
Agar Railway certificate "pending" rahe, `api` record ko kuch der **DNS only (grey)** rakho, certificate aane ke baad orange karo.

## 6. HTTPS (Cloudflare → SSL/TLS)
1. **Overview → Encryption mode = Full (strict)**. (Flexible mat rakho: redirect loop aur kamzor security.)
2. **Edge Certificates**: *Always Use HTTPS* = ON, *Automatic HTTPS Rewrites* = ON, *Minimum TLS* = 1.2.
3. **HSTS**: pehle sab test karo, phir ON karo (max-age 6 months, preload abhi nahi).
4. www → apex redirect: **Rules → Redirect Rules**: hostname `www.sushmatraders.in` → `https://sushmatraders.in${uri_path}` (301).

## 7. Website ko backend se jodna
```
python3 tools/set_domain.py https://sushmatraders.in/ --api https://api.sushmatraders.in
git add -A && git commit -m "Set domain" && git push      # Pages khud redeploy karega
```
Telegram alert (optional, 3 min): Telegram mein **@BotFather → /newbot** → token. Bot ko ek message bhejo, phir `https://api.telegram.org/bot<TOKEN>/getUpdates` kholo, `chat.id` copy karo. Dono ko Railway Variables mein daalo. Ab har naya order aur har server error aapko Telegram par milega.

## 8. Test karo (frontend + backend dono)
```
./tools/smoke.sh https://sushmatraders.in https://api.sushmatraders.in
```
Ye check karta hai: pages 200, 617 products, HTTP→HTTPS redirect, HSTS, certificate expiry, API health/ready, CORS, admin lock, galat order reject, speed.
(Local par "photo Cache-Control" fail normal hai, wo Cloudflare par `_headers` se pass hota hai.)

Haath se check (phone par): 1) home khule, 2) Hindi toggle, 3) item add, GST dikhe, 4) naam + 10 digit mobile bharo, WhatsApp khule, 5) Railway DB mein order aaya:
```
curl -H "Authorization: Bearer $ADMIN_TOKEN" https://api.sushmatraders.in/api/admin/orders?limit=5
```
Order status badalna: `curl -X PATCH -H "Authorization: Bearer $ADMIN_TOKEN" -H "content-type: application/json" -d '{"status":"confirmed"}' https://api.sushmatraders.in/api/admin/orders/SO-261114-AB12`
Price badalna (cache khud refresh): `PATCH /api/admin/products/<id>` body `{"variants":[{"label":"400g","mrp":275}]}`. Website ki `products.json` ke liye `tools/prices_csv.py` use karo.

## 9. Monitoring (kya lagana hai)
| Cheez | Kaise | Kab alert |
|---|---|---|
| Uptime (site + API) | GitHub Actions `uptime.yml` har 10 min. Repo → Settings → Variables: `FRONTEND_URL`, `API_URL`; Secrets: Telegram token/chat | koi check FAIL |
| Server errors | App khud Telegram bhejta hai (max 1/min) | har `error` log |
| Naya order | Telegram message | har order |
| CPU/RAM | Railway → service → **Metrics** | RAM > 80% ya CPU lagatar > 80% |
| Latency/error rate | `GET /api/metrics` (token ke saath): p50/p95/p99, 5xx rate, cache hit/miss | p95 > 800 ms ya 5xx > 1% |
| Slow DB | logs mein `slow query` (200 ms se upar) | roz 5 se zyada |
| Visitors, cache hit | Cloudflare → Analytics | informational |
| Certificate / domain expiry | `smoke.sh` 14 din pehle FAIL dega; GoDaddy auto-renew ON rakho | |

Free alternative: UptimeRobot par `https://api.sushmatraders.in/ready` ka 5 minute monitor.

## 10. Database optimise + caching (jo already code mein hai)
- **Indexes**: `products(brand,cat)`, name par trigram (search `%fogg%` tez), `orders(created_at)`, `orders(status,created_at)`, `orders(phone)`.
- **Keyset paging** (`before_id`) orders list mein: lakho orders par bhi tez, OFFSET jaisa slow nahi.
- **Pool + timeouts**: max 10 connections, 8 sec `statement_timeout`: atka hua query poori API nahi rokta.
- **Cache 3 layer**: (1) browser/Cloudflare: photos 1 saal, products.json 5 min; (2) API: Redis (ya memory) 60 sec, ek hi query ek saath 100 log maangein to DB par sirf 1 jaati hai; (3) price badalte hi `invalidateAll()`.
- **Backup**: orders aapka paisa-data hai. Railway plan ke hisaab se backups on karo, aur har hafte ek copy lo:
  `pg_dump "$PUBLIC_DATABASE_URL" -Fc -f sushma-$(date +%F).dump` (URL Railway Postgres → Connect → Public URL se). Restore test kabhi ek baar zaroor karo.
- Jab orders 1 lakh se upar jaayein: `EXPLAIN ANALYZE` se query dekho, purane orders archive karo.

## 11. Rollback (galat deploy ho jaye)
- **Backend**: Railway → Deployments → purane successful deployment par **Redeploy / Rollback**.
- **Frontend**: Cloudflare Pages → Deployments → purana deployment → **Rollback to this deployment**.
- Phir `./tools/smoke.sh ...`.
