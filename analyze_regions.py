#!/usr/bin/env python3
"""Region analysis of the diff-fresh vs diff-baseline images (review aid).

For each page: red-pixel row profile (which y-bands carry drift) and connected
components of red (bbox + size), printed compactly. Compares the baseline diff/
against the fresh diff-fresh/ per page so review sees exactly what moved.
"""
import sys
from pathlib import Path
from collections import deque

sys.path.insert(0, str(Path(__file__).resolve().parent))
import slide_diff as sd

HOME = Path(__file__).resolve().parents[4] / "00-supporting-files/data/internal-tests/deck-vs-pdf"
PAGES = [int(p) for p in sys.argv[1:]] or [4, 5, 6, 7, 8, 11, 13, 14, 16, 19, 21, 24]

def red_rows_and_components(path: Path):
    w, h, rows = sd.read_png(path.read_bytes())
    # red mask: R clearly above G and B (the diff image paints differing px red)
    mask = [[False]*w for _ in range(h)]
    for y in range(h):
        row = rows[y]
        for x in range(w):
            r, g, b = row[x]
            if r > 140 and r - max(g, b) > 60:
                mask[y][x] = True
    # row profile: contiguous y-bands with >= 50 red px
    counts = [sum(1 for v in row if v) for row in mask]
    bands = []
    y = 0
    while y < h:
        if counts[y] >= 50:
            y0 = y
            while y < h and counts[y] >= 50: y += 1
            tot = sum(counts[y0:y])
            bands.append((y0, y-1, tot))
        else:
            y += 1
    # connected components (4-neighbour), keep >= 400 px
    seen = [[False]*w for _ in range(h)]
    comps = []
    for yy in range(h):
        for xx in range(w):
            if mask[yy][xx] and not seen[yy][xx]:
                q = deque([(yy, xx)]); seen[yy][xx] = True; n = 0
                x0 = x1 = xx; y0 = y1 = yy
                while q:
                    cy, cx = q.popleft(); n += 1
                    x0 = min(x0, cx); x1 = max(x1, cx)
                    y0 = min(y0, cy); y1 = max(y1, cy)
                    for ny, nx in ((cy-1,cx),(cy+1,cx),(cy,cx-1),(cy,cx+1)):
                        if 0 <= ny < h and 0 <= nx < w and mask[ny][nx] and not seen[ny][nx]:
                            seen[ny][nx] = True; q.append((ny, nx))
                if n >= 400:
                    comps.append((n, x0, y0, x1, y1))
    comps.sort(reverse=True)
    return sum(counts), bands, comps[:8]

for p in PAGES:
    name = f"{p:02d}-diff.png"
    base = HOME / "diff" / name
    fresh = HOME / "diff-fresh" / name
    print(f"\n=== page {p:02d} ===")
    for label, path in (("baseline", base), ("fresh   ", fresh)):
        tot, bands, comps = red_rows_and_components(path)
        bs = " ".join(f"y{y0}-{y1}:{t}" for y0, y1, t in bands)
        print(f"  {label}: red {tot:6d}  bands[{bs}]")
        for n, x0, y0, x1, y1 in comps:
            print(f"     comp {n:6d}px  bbox x{x0}-{x1} y{y0}-{y1}  ({x1-x0+1}x{y1-y0+1})")
