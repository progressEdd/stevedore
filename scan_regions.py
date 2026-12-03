#!/usr/bin/env python3
"""Scan columns/rows of the captures for non-background pixels — find where shapes paint."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import slide_diff as sd

HOME = Path(__file__).resolve().parents[4] / "00-supporting-files/data/internal-tests/deck-vs-pdf"

def load(kind, page):
    name = f"{page:02d}.png" if kind != "pdf" else f"page-{page:02d}.png"
    sub = {"base": "html", "fresh": "html-fresh", "pdf": "pdf"}[kind]
    w, h, rows = sd.read_png((HOME / sub / name).read_bytes())
    return w, h, rows

def is_bg(px, bg=(250, 250, 250)):
    return all(abs(px[i] - bg[i]) <= 6 for i in range(3))

def scan_col(page, x, y0, y1, kinds=("base", "fresh", "pdf")):
    print(f"\n== page {page:02d} column x={x}, y{y0}-{y1}: painted (non-bg) runs ==")
    for kind in kinds:
        w, h, rows = load(kind, page)
        runs, start = [], None
        for y in range(y0, min(y1 + 1, h)):
            bg = is_bg(rows[y][x])
            if not bg and start is None: start = y
            elif bg and start is not None: runs.append((start, y - 1)); start = None
        if start is not None: runs.append((start, min(y1, h - 1)))
        desc = " ".join(f"y{a}-{b}" for a, b in runs) or "(nothing painted)"
        print(f"  {kind:6s} {desc}")

def scan_row(page, y, x0, x1, kinds=("base", "fresh", "pdf")):
    print(f"\n== page {page:02d} row y={y}, x{x0}-{x1}: painted (non-bg) runs ==")
    for kind in kinds:
        w, h, rows = load(kind, page)
        runs, start = [], None
        for x in range(x0, min(x1 + 1, w)):
            bg = is_bg(rows[y][x])
            if not bg and start is None: start = x
            elif bg and start is not None: runs.append((start, x - 1)); start = None
        if start is not None: runs.append((start, min(x1, w - 1)))
        desc = " ".join(f"x{a}-{b}" for a, b in runs) or "(nothing painted)"
        print(f"  {kind:6s} {desc}")

# title-underline rule region: PDF paints y97-100 gradient; where do we paint?
scan_col(7, 300, 60, 130)
scan_col(7, 700, 60, 130)
# footer rule region y717-719
scan_col(7, 300, 675, 719)
scan_col(7, 600, 675, 719)
# page 8 vertical line at x764-768, y121-604
scan_col(8, 766, 110, 130)
scan_col(8, 766, 300, 320)
scan_col(8, 766, 590, 610)
# page 7 flow-band cards: row through the band
scan_row(7, 280, 200, 1250)
# page 14 big block y459-575
scan_row(14, 500, 40, 450)
scan_col(14, 200, 450, 580)
