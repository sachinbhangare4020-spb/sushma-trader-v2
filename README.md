# Sushma Traders: website + backend

```
frontend/   static website (Cloudflare Pages)     673 products, Hindi/English, GST cart, WhatsApp order
backend/    Node + Postgres + cache (Railway)     saves orders/enquiries, admin API, health, logs
tools/      build.py, set_domain.py, prices_csv.py, smoke.sh
docs/       DEPLOY_RUNBOOK.md  (step by step)   INCIDENT_RUNBOOK.md  (severity, who does what)
.github/    CI tests + 10-minute uptime check with Telegram alert
```

Order of work: read `docs/DEPLOY_RUNBOOK.md` from top to bottom. Website works on its own even if the backend is down: WhatsApp ordering never depends on the API.

Owner photo / logo
- Photo: `frontend/assets/owner/` (owner-480/800/1199, .jpg + .webp). Nayi photo lagani ho to teeno sizes isi naam se badlo (ya mujhse banwao).
- Naam dikhana ho: `frontend/config.js` mein `ownerName: "..."`. Photo hatani ho: `showOwner: false`.
- Logo: `frontend/assets/logo/mark.svg` (favicon aur app icons isi se bane hain).

Daily commands
```
python3 tools/prices_csv.py export --missing   # prices Excel mein bharo
python3 tools/prices_csv.py import
python3 tools/build.py                         # brand pages + sitemap + backend seed copy
./tools/smoke.sh https://YOURDOMAIN https://api.YOURDOMAIN
```
