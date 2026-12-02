#!/usr/bin/env node
// scripts/audit-native-elements.mjs — phase 04, SC3 gate: prove a .pptx is
// an editable native-element deck, not a flat-image deck. Reads the pptx
// with the extract capability's zero-dep zip reader (no installs, no
// network) and counts per slide part: text-carrying shapes (p:sp whose
// txBody concatenates to non-empty a:t), pictures (p:pic), graphicFrames
// (tables/charts), plus notesSlides parts. Exits 1 when the deck has no
// slides, or when EVERY slide is picture-only (a flat deck — decision 7:
// raster is per-element fallback, never the whole slide).
// Usage: node scripts/audit-native-elements.mjs <deck.pptx> [--json]

import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const json = args.includes('--json');
const file = args.find(a => !a.startsWith('--'));
if (!file) {
  process.stderr.write('Usage: node scripts/audit-native-elements.mjs <deck.pptx> [--json]\n');
  process.exit(2);
}

const { ZipReader } = await import('../extract/src/util/zip.js');
const { parseXml } = await import('../extract/src/util/xml.js');

let zip;
try { zip = new ZipReader(new Uint8Array(readFileSync(file))); }
catch (err) { process.stderr.write(`audit-native-elements: ${err.message}\n`); process.exit(2); }

const num = (name) => Number(/slide(\d+)\.xml$/.exec(name)?.[1] ?? 0);
const slideNames = zip.names().filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => num(a) - num(b));
const notesCount = zip.names().filter(n => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(n)).length;

const collectText = (node, out) => {
  if (node.name === 'a:t') out.push(node.textOf());
  for (const c of node.children) collectText(c, out);
};

const slides = slideNames.map((name) => {
  const root = parseXml(Buffer.from(zip.read(name)).toString('utf8'));
  const spTree = root.path('p:cSld/p:spTree');
  const shapes = spTree.all('p:sp');
  const textShapes = shapes.filter(sp => {
    const out = [];
    collectText(sp, out);
    return out.join('').trim() !== '';
  }).length;
  return {
    slide: num(name),
    textShapes,
    pictures: spTree.all('p:pic').length,
    frames: spTree.all('p:graphicFrame').length,
  };
});

const flat = slides.length > 0 && slides.every(s => s.textShapes === 0 && s.frames === 0 && s.pictures > 0);
const report = {
  file,
  slides: slides.length,
  slidesWithNativeText: slides.filter(s => s.textShapes > 0).length,
  totalTextShapes: slides.reduce((a, s) => a + s.textShapes, 0),
  totalPictures: slides.reduce((a, s) => a + s.pictures, 0),
  totalFrames: slides.reduce((a, s) => a + s.frames, 0),
  notesSlides: notesCount,
  flatImageDeck: flat,
};

if (json) process.stdout.write(JSON.stringify(report, null, 2) + '\n');
else {
  process.stdout.write(
    `audit-native-elements: ${report.slides} slides, ${report.slidesWithNativeText} with native text, ` +
    `${report.totalTextShapes} text shapes, ${report.totalPictures} pictures, ` +
    `${report.totalFrames} frames, ${report.notesSlides} notesSlides\n`);
  for (const s of slides)
    process.stdout.write(`  slide ${s.slide}: text=${s.textShapes} pic=${s.pictures} frame=${s.frames}\n`);
}

if (report.slides === 0) {
  process.stderr.write('audit-native-elements: no slides found — not a deck?\n');
  process.exit(1);
}
if (flat) {
  process.stderr.write('audit-native-elements: FLAT-IMAGE DECK — every slide is picture-only (engine B must emit editable native elements; raster is per-element fallback only)\n');
  process.exit(1);
}
if (!json) process.stdout.write('NATIVE-ELEMENTS-OK\n');
