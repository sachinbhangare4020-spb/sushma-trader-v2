#!/usr/bin/env python3
"""Change the website address everywhere (canonical, og tags, sitemap, robots, 404 base, config.js).

    python3 tools/set_domain.py https://sushmatraders.in/
    python3 tools/set_domain.py https://sushmatraders.in/ --api https://api.sushmatraders.in

Run it once after the domain is live, then commit and push.
"""
import os, re, subprocess, sys

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "frontend")
OLD = "https://sachinbhangare4020-spb.github.io/sushma-trader/"
args = [a for a in sys.argv[1:]]
api = None
if "--api" in args:
    i = args.index("--api"); api = args[i + 1].rstrip("/"); del args[i:i + 2]
if not args or not args[0].startswith("https://"):
    sys.exit(__doc__)
new = args[0].rstrip("/") + "/"

# also replace whatever URL config.js currently has
cfg = open(os.path.join(ROOT, "config.js"), encoding="utf-8").read()
m = re.search(r'url:\s*"([^"]+)"', cfg)
olds = {OLD} | ({m.group(1)} if m else set())
n = 0
for d, _, files in os.walk(ROOT):
    if os.sep + "img" in d: continue
    for f in files:
        if not f.endswith((".html", ".js", ".xml", ".txt", ".webmanifest", ".json")) or f == "products.json": continue
        p = os.path.join(d, f); s = open(p, encoding="utf-8").read(); t = s
        for o in olds: t = t.replace(o, new)
        if f == "config.js" and api: t = re.sub(r'apiUrl:\s*"[^"]*"', 'apiUrl: "%s"' % api, t)
        if t != s: open(p, "w", encoding="utf-8").write(t); n += 1
print("Updated %d files to %s%s" % (n, new, (" and API " + api) if api else ""))
subprocess.call([sys.executable, os.path.join(os.path.dirname(__file__), "build.py")])
