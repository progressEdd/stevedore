#!/usr/bin/env python3
"""Sample pixels at the named drift regions across baseline / fresh / pdf PNGs."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import slide_diff as sd

HOME = Path(__file__).resolve().parents[4] / "00-supporting-files/data/internal-tests/deck-vs-pdf"

def px(path, x, y):
    w, h, rows = sd.read_png(path.read_bytes())
    return rows[y][x]

def sample(label, page, pts):
    files = [("ours-base", HOME / "html" / f"{page:02d}.png"),
             ("ours-fresh", HOME / "html-fresh" / f"{page:02d}.png"),
             ("pdf-truth", HOME / "pdf" / f"page-{page:02d}.png")]
    print(f"\n== page {page:02d} — {label} ==")
    for name, path in files:
        out = []
        for x, y in pts:
            r, g, b = px(path, x, y)
            out.append(f"({x},{y}) #{r:02x}{g:02x}{b:02x}")
        print(f"  {name:10s} " + "  ".join(out))

# title-underline rule band (y97-100, x50-1279)
sample("title-underline rule y96-101", 7, [(300, 96), (300, 97), (300, 98), (300, 99), (300, 100), (300, 101), (700, 98), (1100, 98)])
# footer rule (y717-719)
sample("footer rule y716-720", 7, [(300, 716), (300, 717), (300, 718), (300, 719), (300, 720), (700, 718)])
# page 8 vertical line x764-768 spanning y121-604
sample("page-8 vertical line x762-770", 8, [(762, 300), (764, 300), (766, 300), (768, 300), (770, 300), (766, 200), (766, 500)])
# page 7 flow-band card interior (y259-335 blocks)
sample("page-7 band card interior", 7, [(300, 280), (400, 300), (650, 280), (1000, 300), (300, 259), (300, 335)])
# page 14 big block y459-575 x49-428
sample("page-14 big block", 14, [(100, 470), (200, 500), (300, 520), (400, 560)])
