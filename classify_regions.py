#!/usr/bin/env python3
"""Classify every red region in the fresh diff images against known gap classes.

Known classes (covered by todo 10 / accepted sign-offs):
  title-rule   y95-102, wide            → todo 10 gap 1 (gradient paint)
  footer-rule  y715-721, wide           → todo 10 gaps 1+2
  footer-band  y673-714                 → decision 9 expected drift
  title-text   y50-102, narrow          → todo 10 gap 3 + font floor
  text-row     height <= 34             → font-substitution floor (decision 8)
  thin-line    w<=8 tall or h<=8 wide   → gradient-stroke line family (todo 10 gap 1)
  pagenum-corner x>=1124 y>=630         → decision 9 (mask/page number area)
Everything else → UNCLASSIFIED (candidate new gap).
"""
import sys
from pathlib import Path
from collections import deque

sys.path.insert(0, str(Path(__file__).resolve().parent))
import slide_diff as sd

HOME = Path(__file__).resolve().parents[4] / "00-supporting-files/data/internal-tests/deck-vs-pdf"

def components(path):
    w, h, rows = sd.read_png(path.read_bytes())
    mask = [[False]*w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            r, g, b = rows[y][x]
            if r > 140 and r - max(g, b) > 60:
                mask[y][x] = True
    seen = [[False]*w for _ in range(h)]
    out = []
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
                    out.append((n, x0, y0, x1, y1))
    return out

def classify(n, x0, y0, x1, y1):
    w, h = x1-x0+1, y1-y0+1
    if 95 <= y0 <= 102 and w > 800: return "title-rule"
    if 715 <= y0 <= 721 and w > 500: return "footer-rule"
    if 673 <= y0 <= 714 and y1 <= 720 and w > 300 and h > 30: return "footer-band"
    if x0 >= 1124 and y0 >= 630: return "pagenum-corner"
    if 50 <= y0 <= 102 and w <= 1000: return "title-text"
    if h <= 8 and w > 60: return "thin-line-h"
    if w <= 8 and h > 60: return "thin-line-v"
    if h <= 34: return "text-row"
    return "UNCLASSIFIED"

for p in range(1, 27):
    path = HOME / "p05" / "diff" / f"{p:02d}-diff.png"
    comps = sorted(components(path), reverse=True)
    un = [c for c in comps if classify(c[0], c[1], c[2], c[3], c[4]) == "UNCLASSIFIED"]
    if un:
        print(f"\npage {p:02d}: {len(un)} UNCLASSIFIED of {len(comps)} comps")
        for n, x0, y0, x1, y1 in un[:6]:
            print(f"   {n:6d}px  bbox x{x0}-{x1} y{y0}-{y1}  ({x1-x0+1}x{y1-y0+1})")
