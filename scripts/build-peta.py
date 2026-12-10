"""Build src/data/peta.json (SVG paths per kabupaten/kota) from src/data/kabupaten.json.

Usage: python3 -I scripts/build-peta.py
Equirectangular projection, Douglas-Peucker simplification, tiny islets dropped
(the largest ring of every kabupaten is always kept, so none disappears).
"""
import json

TOL = 0.03          # simplification tolerance, degrees (~3 km)
MIN_AREA = 0.0015   # drop rings smaller than this (deg^2) unless it is the largest one
LNG0, LAT0, K = 94.8, 6.2, 10  # map origin (top-left) and pixels per degree

def dp(pts, tol):
    if len(pts) < 3:
        return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    dx, dy = x2 - x1, y2 - y1
    norm = (dx * dx + dy * dy) ** 0.5 or 1e-12
    dmax, idx = 0, 0
    for i in range(1, len(pts) - 1):
        x, y = pts[i]
        d = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / norm if (dx or dy) else ((x - x1) ** 2 + (y - y1) ** 2) ** 0.5
        if d > dmax:
            dmax, idx = d, i
    if dmax <= tol:
        return [pts[0], pts[-1]]
    return dp(pts[: idx + 1], tol)[:-1] + dp(pts[idx:], tol)

def area(r):
    return abs(sum(r[i][0] * r[i - 1][1] - r[i - 1][0] * r[i][1] for i in range(len(r)))) / 2

def path(ring):
    pts = [(round((x - LNG0) * K, 1), round((LAT0 - y) * K, 1)) for x, y in ring]
    out = []
    for p in pts:
        if not out or out[-1] != p:
            out.append(p)
    if len(out) < 3:
        return ""
    return "M" + "L".join(f"{x:g},{y:g}" for x, y in out) + "Z"

kab = json.load(open("src/data/kabupaten.json"))
items, xs, ys = [], [], []
for k in kab:
    rings = sorted(k["rings"], key=area, reverse=True)
    keep = [r for i, r in enumerate(rings) if i == 0 or area(r) >= MIN_AREA]
    d = "".join(path(dp(r, TOL)) or path(r) for r in keep)
    if not d:
        continue
    # Marker point: centroid of the largest ring, in map units.
    r0 = rings[0]
    a = sum(r0[i - 1][0] * r0[i][1] - r0[i][0] * r0[i - 1][1] for i in range(len(r0))) / 2 or 1e-12
    cx = sum((r0[i - 1][0] + r0[i][0]) * (r0[i - 1][0] * r0[i][1] - r0[i][0] * r0[i - 1][1]) for i in range(len(r0))) / (6 * a)
    cy = sum((r0[i - 1][1] + r0[i][1]) * (r0[i - 1][0] * r0[i][1] - r0[i][0] * r0[i - 1][1]) for i in range(len(r0))) / (6 * a)
    items.append({"kode": k["kode"], "nama": k["nama"], "d": d, "c": [round((cx - LNG0) * K, 1), round((LAT0 - cy) * K, 1)]})
    for r in keep:
        xs += [p[0] for p in r]; ys += [p[1] for p in r]

w = round((max(xs) - LNG0) * K + 2); h = round((LAT0 - min(ys)) * K + 2)
json.dump({"viewBox": f"0 0 {w} {h}", "lng0": LNG0, "lat0": LAT0, "k": K, "items": items},
          open("src/data/peta.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(items), "paths, viewBox", w, h)
