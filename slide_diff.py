#!/usr/bin/env python3
"""slide_diff.py — the phase-05 image-diff net (CONTEXT decision 7).

Per-slide pixel comparison of the deck's HTML render PNGs (html/NN.png)
against the ground-truth PDF page PNGs (pdf/page-NN.png): a diff score
(percent of unmasked pixels differing beyond tolerance), a diff image per
page, and a markdown report — all exported into the gitignored internal
comparison home so review reads from one place. Zero dependencies beyond
the Python standard library: the PNG codec (decode: scanline filters 0-4,
color types 0/2/3/4/6, 8-bit, non-interlaced; encode: filter 0, RGB) is
included.

The notes-toggle corner is masked (the 04-02 button painted into every
capture of the notes-carrying deck); thresholds sit above the measured
font-substitution floor (CONTEXT decision 8: no font work — the PDF itself
is a substituted render). Human sign-off stays the final judge: this is the
instrument, not the gate.

Usage (from the image-diff-net worktree root):
  uv run --no-project python slide_diff.py --self-test
  uv run --no-project python slide_diff.py
  uv run --no-project python slide_diff.py --html-dir D --pdf-dir D --out D
    [--html-pattern '{n:02d}.png'] [--pdf-pattern 'page-{n:02d}.png']
    [--tolerance 16] [--threshold 8.0] [--no-mask] [--fail-over]

Defaults resolve from the repo root (four levels up from this file):
  html-dir  00-supporting-files/data/internal-tests/deck-vs-pdf/html
  pdf-dir   00-supporting-files/data/internal-tests/deck-vs-pdf/pdf
  out       00-supporting-files/data/internal-tests/deck-vs-pdf/diff
The comparison home is gitignored; nothing this script writes is ever
committed, and the deck itself is never named here.
"""

from __future__ import annotations

import argparse
import re
import struct
import sys
import zlib
from datetime import datetime, timezone
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
DEFAULT_HOME = REPO / "00-supporting-files" / "data" / "internal-tests" / "deck-vs-pdf"
# the 04-02 notes toggle: fixed bottom-right (right:16px bottom:16px, ~84x35px
# plus chrome) — mask the whole corner so pre- and post-05-01 captures
# compare cleanly
MASK_W, MASK_H = 140, 70

PNG_SIG = b"\x89PNG\r\n\x1a\n"
CHANNELS = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}


def _chunk(ctype: bytes, payload: bytes) -> bytes:
    return (
        struct.pack(">I", len(payload))
        + ctype
        + payload
        + struct.pack(">I", zlib.crc32(ctype + payload) & 0xFFFFFFFF)
    )


def read_png(data: bytes):
    """Decode a non-interlaced 8-bit PNG -> (width, height, rows of RGB tuples)."""
    if data[:8] != PNG_SIG:
        raise ValueError("not a PNG (bad signature)")
    pos, ihdr, palette, idat = 8, None, None, bytearray()
    while pos + 12 <= len(data):
        (length,) = struct.unpack(">I", data[pos : pos + 4])
        ctype = data[pos + 4 : pos + 8]
        chunk = data[pos + 8 : pos + 8 + length]
        pos += 12 + length
        if ctype == b"IHDR":
            ihdr = struct.unpack(">IIBBBBB", chunk)
        elif ctype == b"PLTE":
            palette = [tuple(chunk[i : i + 3]) for i in range(0, len(chunk), 3)]
        elif ctype == b"IDAT":
            idat += chunk
        elif ctype == b"IEND":
            break
    if ihdr is None:
        raise ValueError("PNG without IHDR")
    w, h, depth, color, comp, filt, inter = ihdr
    if depth != 8:
        raise ValueError(f"bit depth {depth} unsupported (expected 8)")
    if inter != 0:
        raise ValueError("interlaced PNG unsupported")
    if comp != 0 or filt != 0:
        raise ValueError("bad PNG (compression/filter method)")
    ch = CHANNELS[color]
    raw = zlib.decompress(bytes(idat))
    stride = w * ch
    rows, prev, p = [], bytearray(stride), 0
    for _ in range(h):
        f, line = raw[p], bytearray(raw[p + 1 : p + 1 + stride])
        p += 1 + stride
        if f == 1:  # Sub
            for i in range(ch, stride):
                line[i] = (line[i] + line[i - ch]) & 0xFF
        elif f == 2:  # Up
            for i in range(stride):
                line[i] = (line[i] + prev[i]) & 0xFF
        elif f == 3:  # Average
            for i in range(stride):
                a = line[i - ch] if i >= ch else 0
                line[i] = (line[i] + ((a + prev[i]) >> 1)) & 0xFF
        elif f == 4:  # Paeth
            for i in range(stride):
                a = line[i - ch] if i >= ch else 0
                b, c = prev[i], (prev[i - ch] if i >= ch else 0)
                pp = a + b - c
                pa, pb, pc = abs(pp - a), abs(pp - b), abs(pp - c)
                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                line[i] = (line[i] + pr) & 0xFF
        elif f != 0:
            raise ValueError(f"unknown scanline filter {f}")
        if color == 2:
            rows.append([tuple(line[i : i + 3]) for i in range(0, stride, 3)])
        elif color == 6:
            rows.append([tuple(line[i : i + 3]) for i in range(0, stride, 4)])
        elif color == 0:
            rows.append([(line[i],) * 3 for i in range(stride)])
        elif color == 4:
            rows.append([(line[i],) * 3 for i in range(0, stride, 2)])
        else:  # palette
            if palette is None:
                raise ValueError("palette PNG without PLTE")
            rows.append([palette[line[i]] for i in range(stride)])
        prev = line
    return w, h, rows


def write_png(path: Path, w: int, h: int, rgb_rows) -> None:
    """Encode RGB rows as a filter-0 8-bit PNG (stdlib zlib + crc32)."""
    raw = bytearray()
    for row in rgb_rows:
        raw.append(0)
        for px in row:
            raw += bytes(px)
    data = PNG_SIG + _chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
    data += _chunk(b"IDAT", zlib.compress(bytes(raw), 9))
    data += _chunk(b"IEND", b"")
    path.write_bytes(data)


def diff_pair(html_path: Path, pdf_path: Path, tol: int, mask: bool):
    """Compare one pair -> (score_pct, differing, counted, diff_rows) | None on size mismatch."""
    w1, h1, a = read_png(html_path.read_bytes())
    w2, h2, b = read_png(pdf_path.read_bytes())
    if (w1, h1) != (w2, h2):
        return None
    differing = counted = 0
    out = []
    for y in range(h1):
        row = []
        for x in range(w1):
            pa, pb = a[y][x], b[y][x]
            if mask and x >= w1 - MASK_W and y >= h1 - MASK_H:
                row.append((128, 128, 128))  # masked corner — excluded from scoring
                continue
            counted += 1
            d = max(abs(pa[i] - pb[i]) for i in range(3))
            if d > tol:
                differing += 1
                row.append((255, 0, 0))
            else:
                g = (pa[0] * 299 + pa[1] * 587 + pa[2] * 114) // 1000
                row.append((g, g, g))
        out.append(row)
    return 100.0 * differing / max(counted, 1), differing, counted, out


def self_test() -> None:
    """Codec round-trip + every scanline filter — no external inputs needed."""
    import tempfile

    with tempfile.TemporaryDirectory() as td:
        # 1) encode/decode round-trip (RGB)
        img = [
            [(10, 20, 30), (200, 150, 100)],
            [(0, 255, 0), (255, 255, 255)],
            [(1, 2, 3), (254, 253, 252)],
        ]
        p = Path(td) / "rt.png"
        write_png(p, 2, 3, img)
        w, h, rows = read_png(p.read_bytes())
        assert (w, h) == (2, 3) and rows == img, f"round-trip mismatch: {rows}"
        # 2) every scanline filter decodes exactly — hand-computed streams:
        #    5 rows x 2 gray pixels, filters 0..4 over [10,20] [11,22]
        #    [13,26] [15,30] [17,34]
        raw = bytearray()
        raw += bytes([0, 10, 20])  # None
        raw += bytes([1, 11, 11])  # Sub: [11, 11+11=22]
        raw += bytes([2, 13 - 11, 26 - 22])  # Up: [13, 26] (delta vs row above [11,22])
        raw += bytes([3, 15 - ((0 + 13) >> 1), 30 - ((15 + 26) >> 1)])  # Average: [15, 30]
        # Paeth row [17,34]: px0 a=0 b=15 c=0 -> pr=15 -> 17-15=2
        #                 px1 a=17 b=30 c=15 -> pr=30 -> 34-30=4
        raw += bytes([4, 17 - 15, 34 - 30])
        png = (
            PNG_SIG
            + _chunk(b"IHDR", struct.pack(">IIBBBBB", 2, 5, 8, 0, 0, 0, 0))
            + _chunk(b"IDAT", zlib.compress(bytes(raw), 9))
            + _chunk(b"IEND", b"")
        )
        p2 = Path(td) / "filters.png"
        p2.write_bytes(png)
        w, h, rows = read_png(p2.read_bytes())
        expect = [[(v, v, v) for v in r] for r in ([10, 20], [11, 22], [13, 26], [15, 30], [17, 34])]
        assert (w, h) == (2, 5) and rows == expect, f"filter decode mismatch: {rows}"
    print("SELF-TEST-OK (codec round-trip + filters 0-4)")


def main() -> int:
    ap = argparse.ArgumentParser(
        description="phase-05 image-diff net: per-slide pixel compare, html render vs PDF ground truth"
    )
    ap.add_argument("--html-dir", type=Path, default=DEFAULT_HOME / "html")
    ap.add_argument("--pdf-dir", type=Path, default=DEFAULT_HOME / "pdf")
    ap.add_argument("--out", type=Path, default=DEFAULT_HOME / "diff")
    ap.add_argument("--html-pattern", default="{n:02d}.png")
    ap.add_argument("--pdf-pattern", default="page-{n:02d}.png")
    ap.add_argument("--tolerance", type=int, default=16,
                    help="per-pixel channel tolerance (0-255); antialiasing edges absorb below this")
    ap.add_argument("--threshold", type=float, default=9.0,
                    help="score %% above which a page is flagged for review (set above the font-substitution floor; 9.0 calibrated on the phase-05 baseline: text-heavy near-clean pages floor at 8.62)")
    ap.add_argument("--no-mask", action="store_true", help="do not mask the notes-toggle corner")
    ap.add_argument("--fail-over", action="store_true", help="exit 2 when any page scores over the threshold")
    ap.add_argument("--self-test", action="store_true", help="codec self-test, no inputs needed")
    args = ap.parse_args()

    if args.self_test:
        self_test()
        return 0

    html_dir, pdf_dir, out = args.html_dir, args.pdf_dir, args.out
    if not html_dir.is_dir():
        sys.stderr.write(f"slide_diff: html dir not found: {html_dir}\n")
        return 1
    if not pdf_dir.is_dir():
        sys.stderr.write(f"slide_diff: pdf dir not found: {pdf_dir}\n")
        return 1
    pages = sorted(
        int(m.group(1))
        for f in html_dir.iterdir()
        if (m := re.fullmatch(r"(\d+)\.png", f.name))
    )
    if not pages:
        sys.stderr.write(f"slide_diff: no NN.png files in {html_dir}\n")
        return 1
    out.mkdir(parents=True, exist_ok=True)

    rows, flagged = [], 0
    for n in pages:
        hp = html_dir / args.html_pattern.format(n=n)
        cand = pdf_dir / args.pdf_pattern.format(n=n)
        alt = pdf_dir / f"{n:02d}.png"
        pdf = cand if cand.exists() else (alt if alt.exists() else None)
        if not hp.exists() or pdf is None:
            rows.append((n, hp.name, "MISSING", 0, 0, "pair incomplete"))
            flagged += 1
            continue
        res = diff_pair(hp, pdf, args.tolerance, not args.no_mask)
        if res is None:
            rows.append((n, hp.name, "SIZE-MISMATCH", 0, 0, "capture vs pdf dimensions differ"))
            flagged += 1
            continue
        score, differing, counted, diff_rows = res
        hh, ww = len(diff_rows), len(diff_rows[0])
        write_png(out / f"{n:02d}-diff.png", ww, hh, diff_rows)
        flag = score > args.threshold
        if flag:
            flagged += 1
        rows.append((n, hp.name, f"{score:.2f}", differing, counted, "FLAGGED" if flag else "ok"))

    scores = [float(r[2]) for r in rows if r[2] not in ("MISSING", "SIZE-MISMATCH")]
    mean = sum(scores) / len(scores) if scores else 0.0
    rep = [
        "# Deck-vs-PDF image diff report (phase 05 image-diff net)",
        "",
        f"generated: {datetime.now(timezone.utc).isoformat(timespec='seconds')}",
        f"html-dir: `{html_dir}` · pdf-dir: `{pdf_dir}` · out: `{out}`",
        f"tolerance: {args.tolerance}/255 per channel · threshold: {args.threshold}% · "
        f"notes-toggle corner masked: {not args.no_mask}",
        "",
        f"pages: {len(rows)} · mean score: {mean:.2f}% · flagged: {flagged}",
        "",
        "| page | score % | differing px | counted px | status |",
        "|---|---|---|---|---|",
    ]
    for n, name, score, differing, counted, status in rows:
        rep.append(f"| {n} | {score} | {differing} | {counted} | {status} |")
    rep += [
        "",
        "Diff images: `NN-diff.png` (grayscale = html render, red = differing,",
        "gray corner = masked notes-toggle). Scores under the threshold are",
        "typically the font-substitution floor (CONTEXT decision 8: no font",
        "work; the PDF itself is a substituted render). Human sign-off is the",
        "final judge — this report feeds the review checklist.",
        "",
    ]
    (out / "DIFF-REPORT.md").write_text("\n".join(rep) + "\n")
    for r in rows:
        print(f"page {r[0]:>2}: {r[2]:>13}  {r[5]}")
    print(f"pages {len(rows)} · mean {mean:.2f}% · flagged {flagged} · report: {out / 'DIFF-REPORT.md'}")
    if args.fail_over and flagged:
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
