"""Build src/data/kabupaten.json from cahyadsn/wilayah_boundaries (MIT, Kepmendagri 300.2.2-2430/2025).

Usage: python3 -I scripts/build-kabupaten.py <dir with wilayah_boundaries_kab_NN.sql files>
Source: https://github.com/cahyadsn/wilayah_boundaries/tree/main/db/kab (one file per province)
(The polygons in cahyadsn/wilayah's wilayah_level_1_2.sql are broken for several
districts, e.g. Kota Semarang, so they are not used.)
Keeps kabupaten/kota only (kode NN.NN), with polygons rounded to 0.01 deg (~1 km), finer for small cities.
"""
import glob, json, re, sys

src = "".join(open(f, encoding="utf-8").read() for f in sorted(glob.glob(sys.argv[1] + "/*kab_*.sql")))
row = re.compile(r"\('(\d\d\.\d\d)','([^']*)',\s*[-\d.]+,\s*[-\d.]+,\s*'(\[[^']*\])'")
out = []
for kode, nama, path in row.findall(src):
    # Nesting depth varies per row; collect every ring (a list of [lat, lng] pairs).
    def collect(x):
        if x and isinstance(x[0], (int, float)):
            return None
        if x and isinstance(x[0], list) and x[0] and isinstance(x[0][0], (int, float)):
            return [x]
        return [r for y in x for r in (collect(y) or [])]
    try:
        rings = collect(json.loads(path))
    except json.JSONDecodeError:
        rings = []  # malformed in source: keep the name, no polygon
    def simplify(nd):
        res = []
        for ring in rings:
            pts = []
            for lat, lng in ring:
                p = [round(lng, nd), round(lat, nd)]
                if not pts or pts[-1] != p:
                    pts.append(p)
            if len(pts) >= 4:
                res.append(pts)
        return res
    # Small cities collapse at 0.01 deg; use finer rounding for them.
    simple = simplify(2) or simplify(3) or simplify(4)
    if not simple:
        print("no polygon:", kode, nama)
        out.append({"kode": kode, "nama": nama, "bbox": None, "rings": []}); continue
    xs = [p[0] for r in simple for p in r]; ys = [p[1] for r in simple for p in r]
    out.append({"kode": kode, "nama": nama, "bbox": [min(xs), min(ys), max(xs), max(ys)], "rings": simple})
json.dump(out, open("src/data/kabupaten.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(out), "kabupaten/kota")
