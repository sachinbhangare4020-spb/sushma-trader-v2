'use strict';
// Loads backend/data/products.json (kept in sync by tools/build.py), or SEED_FILE into the products table. Upserts, so it is safe to re-run.
const fs = require('fs'), path = require('path');
const db = require('../src/db');

async function run() {
  const file = process.env.SEED_FILE || [path.join(__dirname, '../data/products.json'), path.join(__dirname, '../../frontend/products.json')].find(f => fs.existsSync(f));
  if (!file) { console.log('seed: products.json not found, skipping (set SEED_FILE or run python3 tools/build.py)'); return; }
  const d = JSON.parse(fs.readFileSync(file, 'utf8')), gst = {};
  d.brands.forEach(b => { gst[b.name] = b.gst; });
  let n = 0;
  for (let i = 0; i < d.products.length; i += 100) {                       // batches of 100 = few round trips
    const part = d.products.slice(i, i + 100), vals = [], ph = [];
    part.forEach((p, j) => {
      const o = j * 9;
      ph.push('($' + (o + 1) + ',$' + (o + 2) + ',$' + (o + 3) + ',$' + (o + 4) + ',$' + (o + 5) + ',$' + (o + 6) + ',$' + (o + 7) + ',$' + (o + 8) + ',$' + (o + 9) + ')');
      vals.push(p.id, p.brand, p.cat, p.name, p.sub || null, p.img || null, p.gst != null ? p.gst : (gst[p.brand] != null ? gst[p.brand] : 18), JSON.stringify(p.variants || []), JSON.stringify(p.bullets || []));
    });
    await db.query('INSERT INTO products (id,brand,cat,name,sub,img,gst,variants,bullets) VALUES ' + ph.join(',') +
      ' ON CONFLICT (id) DO UPDATE SET brand=EXCLUDED.brand,cat=EXCLUDED.cat,name=EXCLUDED.name,sub=EXCLUDED.sub,img=EXCLUDED.img,gst=EXCLUDED.gst,variants=EXCLUDED.variants,bullets=EXCLUDED.bullets,updated_at=now()', vals);
    n += part.length;
  }
  console.log('seed: ' + n + ' products loaded from ' + file);
}
module.exports = { run };
if (require.main === module) run().then(() => db.close()).catch(e => { console.error(e.message); process.exit(1); });
