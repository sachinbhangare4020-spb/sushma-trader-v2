#!/usr/bin/env python3
"""Edit prices in Excel instead of JSON.

    python3 tools/prices.csv.py export            -> tools/prices.csv  (one row per pack size)
    (open prices.csv in Excel, fill the mrp column, save as CSV UTF-8)
    python3 tools/prices.csv.py import            -> updates products.json (backup: products.json.bak)
    python3 tools/prices.csv.py export --missing  -> only products that still have no price

Columns: id, brand, product, category, pack, mrp, gst
 - pack  : pack size label, e.g. 500 ml. Add a new row with the same id to add another pack size.
 - mrp   : price in rupees (leave empty = Price on request). GST included, as printed on the pack.
 - gst   : optional GST % for this product (empty = brand default from products.json)
Do not change the id column.
"""
import csv, json, os, shutil, sys

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "frontend")
PJ, CSV = os.path.join(ROOT, "products.json"), os.path.join(os.path.dirname(ROOT), "tools", "prices.csv")
cmd = sys.argv[1] if len(sys.argv) > 1 else ""

if cmd == "export":
    data = json.load(open(PJ, encoding="utf-8"))
    missing_only = "--missing" in sys.argv
    n = 0
    with open(CSV, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f); w.writerow(["id", "brand", "product", "category", "pack", "mrp", "gst"])
        for p in data["products"]:
            vs = p.get("variants") or [{}]
            if missing_only and any(v.get("mrp") for v in vs): continue
            for v in vs:
                w.writerow([p["id"], p["brand"], p["name"], p["cat"], v.get("label", ""), v.get("mrp", ""), p.get("gst", "")]); n += 1
    print("Wrote %d rows to %s" % (n, CSV))

elif cmd == "import":
    data = json.load(open(PJ, encoding="utf-8"))
    byid = {p["id"]: p for p in data["products"]}
    rows = {}
    with open(CSV, newline="", encoding="utf-8-sig") as f:
        for r in csv.DictReader(f): rows.setdefault(r["id"].strip(), []).append(r)
    shutil.copy(PJ, PJ + ".bak")
    changed = 0
    for pid, rs in rows.items():
        p = byid.get(pid)
        if not p: print("skip unknown id", pid); continue
        vs = []
        for r in rs:
            label, mrp = (r.get("pack") or "").strip(), (r.get("mrp") or "").replace(",", "").strip()
            if not label and not mrp: continue
            v = {"label": label}
            if mrp:
                try: v["mrp"] = float(mrp) if "." in mrp else int(mrp)
                except ValueError: print("bad price for", pid, repr(mrp)); continue
            vs.append(v)
        g = (rs[0].get("gst") or "").strip()
        if g:
            try: p["gst"] = float(g) if "." in g else int(g)
            except ValueError: pass
        elif "gst" in p: del p["gst"]
        if vs != p.get("variants"): p["variants"] = vs; changed += 1
    json.dump(data, open(PJ, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("Updated %d products. Backup: products.json.bak. Now run: python3 tools/build.py" % changed)
else:
    print(__doc__)
