// Document renderer (adapted from PPTX2HTML, MIT) — emits the full
// self-contained HTML document. Viewport scaling per decision 15: slides are
// fixed-size boxes scaled by --pp-k to fit the viewport width; because every
// element box is absolutely positioned, slide content never reflows — only
// the scale factor changes. W/H are baked in from presentation.slideSize.

import { escapeXml } from '../util/xml.js';
import { renderSlide } from './slide.js';

// per-slide data embed (01-06): the parsed p:timing + p:transition ride// the slide div as JSON inside <script type="application/json"> — data for
// a future player, never a runtime (decision 22). JSON.stringify output is
// made HTML-safe: '<' would close the script context, so it is escaped.
function timingJsonScript(slide) {
  const json = JSON.stringify({ timing: slide.timing ?? null, transition: slide.transition ?? null })
    .replace(/</g, '\\u003c');
  return `<script type="application/json" class="pp-timing-json">${json}</script>`;
}

// <title> fallback chain (01-06): dc:title, else the first title-placeholder
// text of the first slide, else 'Deck'. Whitespace collapses — a <title> is
// one line even when the placeholder wraps paragraphs.
export function documentTitle(presentation) {
  if (presentation.title) return presentation.title;
  const el = presentation.slides?.[0]?.elements?.find(
    e => e.ph && (e.ph.type === 'title' || e.ph.type === 'ctrTitle') && e.text && e.text.trim() !== '');
  return el ? el.text.trim().replace(/\s+/g, ' ') : 'Deck';
}

// insert per-slide data as the last children of the rendered .pp-slide div
// (broken-slide divs get the same decoration — every emitted slide carries
// its data). Exported: the 01-06 split renderer reuses this verbatim.
// Hidden slides (01-06): kept in the file but flagged — data-hidden="true"
// + the HTML hidden attribute (display:none via BASE_CSS); split mode opts
// out of the hidden attribute with { hiddenAttr: false } so a hidden slide
// still shows when its own page is opened directly, flag intact.
export function decorateSlideHtml(html, slide, opts = {}) {
  let out = html;
  if (slide.hidden && out.startsWith('<div class="pp-slide"')) {
    const flag = ' data-hidden="true"' + (opts.hiddenAttr === false ? '' : ' hidden');
    out = '<div class="pp-slide"' + flag + out.slice('<div class="pp-slide"'.length);
  }
  const close = out.lastIndexOf('</div>');
  if (close < 0) return out;
  const tail = [];
  if (slide.notes != null)
    tail.push(`<aside class="pp-notes" hidden>${escapeXml(slide.notes)}</aside>`);
  tail.push(timingJsonScript(slide));
  return out.slice(0, close) + tail.join('') + '\n' + out.slice(close);
}

// document shell (01-06): the shared <head>/CSS/scaler wrapper, factored
// out of renderDocument — the split renderer reuses it verbatim for
// per-slide pages and the index (same head/CSS/scaler on both sides of
// decision 12). opts.centerViewport switches .pp-viewport from the
// single-file column stack to the one-slide-per-page centering layout
// (justify-content/align-items center, height 100vh).
export function documentShell(bodyHtml, presentation, opts = {}) {
  const W = presentation.slideSize.pxW;
  const H = presentation.slideSize.pxH;
  const viewport = opts.centerViewport
    ? 'display: flex; justify-content: center; align-items: center; height: 100vh;'
    : 'display: flex; flex-direction: column; align-items: center; min-height: 100vh;';
  const title = escapeXml(documentTitle(presentation));
  // (04-02, decision 5) speaker-notes toggle — emitted ONLY when the deck
  // carries notes (the flag is passed by renderDocument, never by the split
  // renderer: split mode keeps its ✎ index flag). The aside stays hidden
  // by default (the `hidden` attribute's UA display:none); the author rule
  // below overrides it only under body.pp-show-notes. The slide box grows
  // to hold the revealed aside (overflow:visible; height:auto) — absolutely
  // positioned .pp-el boxes are unaffected. The button lives OUTSIDE every
  // .pp-slide, so deck-content comparisons never see it.
  const notesToggle = !!opts.notesToggle;
  const notesCss = notesToggle ? `.pp-notes-toggle { position: fixed; right: 16px; bottom: 16px; z-index: 10;
  font: 14px/1.2 system-ui, sans-serif; padding: 8px 14px; border-radius: 8px;
  border: 1px solid #666; background: #2b2b2b; color: #eee; cursor: pointer; }
.pp-notes-toggle[aria-pressed="true"] { background: #2f6b3a; color: #eafbea; border-color: #2f6b3a; }
body.pp-show-notes .pp-slide { overflow: visible; height: auto; }
body.pp-show-notes .pp-notes { display: block; margin: 8px 0 0; padding: 12px 16px;
  max-width: var(--pp-w); box-sizing: border-box; background: #121212; color: #c8c8c8;
  border: 1px solid #3c3c3c; border-radius: 8px; font: 14px/1.5 system-ui, sans-serif;
  white-space: pre-wrap; }
` : '';
  const notesButton = notesToggle
    ? '<button class="pp-notes-toggle" type="button" aria-pressed="false" title="Show speaker notes">✎ Notes</button>\n'
    : '';
  const notesScript = notesToggle ? `<script>
(function () {
  var btn = document.querySelector('.pp-notes-toggle');
  if (!btn) return;
  btn.addEventListener('click', function () {
    var on = document.body.classList.toggle('pp-show-notes');
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.title = on ? 'Hide speaker notes' : 'Show speaker notes';
  });
})();
</script>
` : '';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
:root { --pp-w: ${W}px; --pp-h: ${H}px; }
* { box-sizing: border-box; }
body { margin: 0; background: #1a1a1a; }
.pp-viewport { ${viewport} }
.pp-slide { position: relative; width: var(--pp-w); height: var(--pp-h);
  background: #fff; overflow: hidden; margin: 16px 0;
  transform-origin: top center; transform: scale(var(--pp-k, 1)); }
.pp-el { position: absolute; }
/* (06-03) list reset: browsers default ul/ol to padding-inline-start:40px
   plus 1em block margins; OOXML hanging indents are already fully authored
   on the li (padding-left + text-indent from marL/indent) — the UA chrome
   moved every deck marker ~40px right (page 13: ours x99-102 vs the
   reference x59-63, box left:58) and fed the sits-low symptom on
   list-bearing boxes. Scoped to converter text boxes. */
.pp-text ul, .pp-text ol { margin: 0; padding: 0; }
.pp-slide img { max-width: none; }
.pp-slide[hidden]{display:none}
${notesCss}</style>
</head>
<body>
${bodyHtml}
${notesButton}<script>
(function () {
  var fit = function () {
    var k = Math.min(1, (document.documentElement.clientWidth - 32) / ${W});
    document.querySelectorAll('.pp-slide').forEach(function (s) { s.style.setProperty('--pp-k', k); });
  };
  addEventListener('resize', fit); fit();
})();
</script>
${notesScript}</body>
</html>
`;
}

export function renderDocument(presentation, rctx, opts = {}) {
  const W = presentation.slideSize.pxW;
  const H = presentation.slideSize.pxH;
  // per-slide render wrapped in try/catch: one unreadable slide (e.g. missing
  // media) becomes a .pp-broken placeholder + error diagnostic — content
  // failures never take the whole document down
  const slides = presentation.slides.map(slide => {
    try {
      return decorateSlideHtml(renderSlide(slide, rctx, { ...opts, W, H }), slide);
    } catch (err) {
      rctx.diag.add('error', `failed to render slide ${slide.index}: ${err.message}`, slide.index);
      return `<div class="pp-slide pp-broken">Slide ${slide.index} could not be read</div>`;
    }
  }).join('\n');
  // (04-02, decision 5) the toggle ships only when there is something to
  // reveal — notes-free decks keep byte-identical output
  const hasNotes = presentation.slides.some(
    s => s.notes != null && String(s.notes).trim() !== '');
  // document-level sections data (01-06): one script per document, same
  // '<'-escaping rule as the per-slide timing JSON
  const sectionsJson = presentation.sections?.length
    ? `\n<script type="application/json" class="pp-sections-json">${
        JSON.stringify(presentation.sections.map(s => ({ name: s.name, slides: s.slides })))
          .replace(/</g, '\\u003c')}</script>`
    : '';
  return documentShell(`<div class="pp-viewport">\n${slides}\n</div>${sectionsJson}`, presentation, { notesToggle: hasNotes });
}
