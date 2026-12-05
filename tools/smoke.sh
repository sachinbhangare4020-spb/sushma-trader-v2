#!/usr/bin/env bash
# Quick production check of frontend + backend.   ./tools/smoke.sh https://sushmatraders.in https://api.sushmatraders.in
# Exit code 0 = all good, 1 = something failed (so CI / cron can alert).
FE="${1:?frontend url}"; API="${2:?api url}"; FE="${FE%/}"; API="${API%/}"
fail=0; ok(){ echo "PASS  $1"; }; bad(){ echo "FAIL  $1"; fail=1; }
code(){ curl -s -o /dev/null -m 15 -w '%{http_code}' "$@"; }
chk(){ [ "$2" = "$3" ] && ok "$1" || bad "$1 (got $2, want $3)"; }
hdr(){ curl -sI -m 15 "$1" | tr -d '\r' | grep -i "^$2:" | head -1; }

echo "== Frontend $FE"
chk "home 200" "$(code "$FE/")" 200
chk "products.json 200" "$(code "$FE/products.json")" 200
chk "about 200" "$(code "$FE/about.html")" 200
chk "brand page 200" "$(code "$FE/brands/vini.html")" 200
chk "sitemap 200" "$(code "$FE/sitemap.xml")" 200
chk "manifest 200" "$(code "$FE/manifest.webmanifest")" 200
n=$(curl -s -m 20 "$FE/products.json" | python3 -c "import sys,json;print(len(json.load(sys.stdin)['products']))" 2>/dev/null)
[ "${n:-0}" -ge 100 ] && ok "products.json valid ($n products)" || bad "products.json invalid or too small"
[ -n "$(hdr "$FE/img/vi_3.jpg" cache-control | grep -i immutable)" ] && ok "photos cached long (immutable)" || bad "photo Cache-Control missing (check _headers)"
t=$(curl -s -o /dev/null -m 20 -w '%{time_total}' "$FE/"); awk "BEGIN{exit !($t<2.0)}" && ok "home loads in ${t}s" || bad "home slow: ${t}s"

echo "== Backend $API"
chk "/health 200" "$(code "$API/health")" 200
chk "/ready 200 (db up)" "$(code "$API/ready")" 200
chk "products API 200" "$(code "$API/api/products?limit=1")" 200
chk "admin blocked without token" "$(code "$API/api/admin/orders")" 401
chk "bad order rejected (400)" "$(code -X POST -H 'content-type: application/json' -d '{}' "$API/api/orders")" 400
cors=$(curl -sI -m 15 -H "Origin: $FE" "$API/health" | tr -d '\r' | grep -i '^access-control-allow-origin:')
[ -n "$cors" ] && ok "CORS allows $FE" || bad "CORS does not allow $FE (set ALLOWED_ORIGINS)"
t=$(curl -s -o /dev/null -m 20 -w '%{time_total}' "$API/api/products?limit=48"); awk "BEGIN{exit !($t<1.0)}" && ok "products API ${t}s" || bad "products API slow: ${t}s"

for U in "$FE" "$API"; do
  case "$U" in https://*)
    h="${U#https://}"; h="${h%%/*}"
    chk "http->https redirect $h" "$(code "http://$h/")" 301
    [ -n "$(hdr "$U/" strict-transport-security)" ] && ok "HSTS on $h" || bad "no HSTS on $h (enable in Cloudflare)"
    exp=$(echo | openssl s_client -servername "$h" -connect "$h:443" 2>/dev/null | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2)
    if [ -n "$exp" ]; then d=$(( ( $(date -d "$exp" +%s) - $(date +%s) ) / 86400 )); [ "$d" -gt 14 ] && ok "certificate $h valid $d more days" || bad "certificate $h expires in $d days"; else bad "could not read certificate of $h"; fi;;
  esac
done
[ $fail = 0 ] && echo "ALL OK" || echo "SOME CHECKS FAILED"; exit $fail
