#!/usr/bin/env python3
"""Rebuild the SEO pages after you change products.json or config.js.

    python3 tools/build.py

Writes:  brands/<brand>.html  (one crawlable page per brand, full product list)
         sitemap.xml
Needs only Python 3. Reads the site URL from config.js (needs Node.js for that; falls back to the default).
"""
import html, json, os, re, shutil, subprocess, sys, datetime

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "frontend")
os.chdir(ROOT)
DEFAULT_URL = "https://sachinbhangare4020-spb.github.io/sushma-trader/"

def site_config():
    try:
        out = subprocess.check_output(["node", "-e", "global.window={};require('./config.js');console.log(JSON.stringify(window.SITE))"], text=True)
        return json.loads(out)
    except Exception:
        return {"name": "Sushma Traders", "url": DEFAULT_URL}

S = site_config()
URL = S.get("url") or DEFAULT_URL
NAME = S.get("name", "Sushma Traders")
data = json.load(open("products.json", encoding="utf-8"))
e = html.escape

def price_text(p):
    vs = [v for v in p.get("variants", []) if v.get("mrp")]
    if not vs:
        return "Price on request"
    seen, out = set(), []
    for v in vs:
        k = (v.get("label", ""), v["mrp"])
        if k in seen: continue
        seen.add(k)
        out.append(("%s: " % v["label"] if v.get("label") else "") + "Rs %s" % format(v["mrp"], ","))
    return "; ".join(out)

TEMPLATE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}brands/{bid}.html">
<meta name="theme-color" content="#0F5C63">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{url}icons/og.png">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<link rel="manifest" href="../manifest.webmanifest">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Public+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../assets/css/style.css">
<script type="application/ld+json">{ld}</script>
</head>
<body>
<header id="hdr" data-simple></header>
<main class="wrap page">
<h1>{bname} products</h1>
<p class="lead">{tag}. {count} products in the {name} catalogue{by}.</p>
<a class="cta" href="../#{bid}">Open {bname} in the catalogue and order</a>
{sections}
</main>
<footer id="foot"></footer>
<script src="../config.js"></script>
<script src="../assets/js/i18n.js"></script>
<script src="../assets/js/shell.js"></script>
</body>
</html>
"""

os.makedirs("brands", exist_ok=True)
for f in os.listdir("brands"):
    if f.endswith(".html"): os.remove(os.path.join("brands", f))

urls = ["", "about.html", "contact.html", "policies.html"]
for b in data["brands"]:
    items = [p for p in data["products"] if p["brand"] == b["name"]]
    cats = {}
    for p in items: cats.setdefault(p["cat"], []).append(p)
    sections = ""
    for cat, ps in cats.items():
        rows = "".join("<tr><td>{}</td><td>{}</td></tr>".format(e(p["name"]), e(price_text(p))) for p in ps)
        sections += "<h2>{}</h2><table class=\"ptable\"><thead><tr><th>Product</th><th>Pack and MRP</th></tr></thead><tbody>{}</tbody></table>".format(e(cat), rows)
    ld = {"@context": "https://schema.org", "@type": "ItemList", "name": "%s products at %s" % (b["name"], NAME),
          "itemListElement": [{"@type": "ListItem", "position": i + 1, "item": {"@type": "Product", "name": p["name"], "category": p["cat"],
                               "brand": {"@type": "Brand", "name": b["name"]}, "image": URL + p["img"]}} for i, p in enumerate(items[:100])]}
    desc = "%s wholesale catalogue: %d products with MRP and pack sizes. %s. Order on WhatsApp from %s." % (b["name"], len(items), b.get("tag", ""), NAME)
    page = TEMPLATE.format(title=e("%s products, MRP and pack sizes | %s" % (b["name"], NAME)), desc=e(desc), url=URL, bid=b["id"], bname=e(b["name"]),
                           tag=e(b.get("tag", "")), count=len(items), name=e(NAME), by=(" by " + e(b["by"])) if b.get("by") else "",
                           ld=json.dumps(ld).replace("</", "<\\/"), sections=sections)
    open("brands/%s.html" % b["id"], "w", encoding="utf-8").write(page)
    urls.append("brands/%s.html" % b["id"])

today = datetime.date.today().isoformat()
sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
for u in urls:
    sm += "  <url><loc>%s%s</loc><lastmod>%s</lastmod><priority>%s</priority></url>\n" % (URL, u, today, "1.0" if u == "" else "0.7")
open("sitemap.xml", "w", encoding="utf-8").write(sm + "</urlset>\n")
open("robots.txt", "w").write("User-agent: *\nAllow: /\n\nSitemap: %ssitemap.xml\n" % URL)
os.makedirs("../backend/data", exist_ok=True)
shutil.copyfile("products.json", "../backend/data/products.json")   # backend seeds its database from this copy
print("Built %d brand pages and sitemap.xml (%d URLs)" % (len(data["brands"]), len(urls)))
