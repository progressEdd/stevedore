// p:style theme-reference tests (06-05, todo 09): shapes styled only via
// fillRef/lnRef resolve through the theme fmtScheme; explicit spPr/a:ln
// fills (including a:noFill) keep OOXML precedence — the style layer is
// the lowest.
import test from 'node:test';
import assert from 'node:assert/strict';
import { convert } from '../src/index.js';
import { buildDeck } from './lib/deck.mjs';
import { loadTheme } from '../src/pptx/theme.js';
import { parseXml } from '../src/util/xml.js';

const render = (spec) => convert(buildDeck(spec));

const THEME_WITH_FMT = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="Fixture Theme">
  <a:themeElements>
    <a:clrScheme name="Office"><a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1><a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1><a:dk2><a:srgbClr val="44546A"/></a:dk2><a:lt2><a:srgbClr val="E7E6E6"/></a:lt2><a:accent1><a:srgbClr val="4472C4"/></a:accent1></a:clrScheme>
    <a:fontScheme name="Office"><a:majorFont><a:latin typeface="Calibri Light"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>
    <a:fmtScheme name="Fixture">
      <a:fillStyleLst>
        <a:solidFill><a:schemeClr val="phClr"/></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"><a:lumMod val="75000"/><a:lumOff val="25000"/></a:schemeClr></a:solidFill>
        <a:solidFill><a:schemeClr val="phClr"><a:shade val="50000"/></a:schemeClr></a:solidFill>
      </a:fillStyleLst>
      <a:lnStyleLst>
        <a:ln w="9525" cap="flat" cmpd="sng" algn="ctr"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:prstDash val="solid"/></a:ln>
        <a:ln w="19050" cap="flat" cmpd="sng" algn="ctr"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:prstDash val="solid"/></a:ln>
        <a:ln w="28575" cap="flat" cmpd="sng" algn="ctr"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:prstDash val="solid"/></a:ln>
      </a:lnStyleLst>
    </a:fmtScheme>
  </a:themeElements>
</a:theme>`;

const styledSp = (spPrFill, styleRefs) =>
  `<p:sp><p:nvSpPr><p:cNvPr id="60" name="Styled"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>` +
  `<p:spPr><a:xfrm><a:off x="952500" y="952500"/><a:ext cx="1905000" cy="952500"/></a:xfrm>` +
  `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>${spPrFill}</p:spPr>` +
  `<p:style>${styleRefs}</p:style>` +
  `<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp>`;
const STYLE_BOTH = `<a:lnRef idx="1"><a:schemeClr val="accent1"/></a:lnRef><a:fillRef idx="1"><a:schemeClr val="accent1"/></a:fillRef>`;
const withTheme = (shapes) => ({
  masters: [{}],
  extraParts: [{ name: 'ppt/theme/theme1.xml', data: THEME_WITH_FMT }],
  slides: [{ rels: [], shapes }],
});

test('p:style-only shape resolves fillRef+lnRef through the fmtScheme (the probe paints)', () => {
  const { html, diagnostics } = render(withTheme(styledSp('', STYLE_BOTH)));
  assert.ok(/fill="#4472c4"/.test(html), 'fillRef idx1: phClr -> accent1 solid');
  assert.ok(/stroke="#4472c4" stroke-width="1"/.test(html), 'lnRef idx1: phClr line at the matrix width (9525 EMU -> 1px)');
  assert.equal(diagnostics.hasErrors, false);
});

test('fillRef idx=3 applies the matrix transforms on the phClr (shade 50%)', () => {
  const { html } = render(withTheme(
    styledSp('', `<a:fillRef idx="3"><a:schemeClr val="accent1"/></a:fillRef>`)));
  assert.ok(/fill="#223962"/.test(html), 'phClr shade 50000: 4472C4 -> 223962');
});

test('explicit spPr fill beats fillRef (OOXML precedence)', () => {
  const { html } = render(withTheme(
    styledSp('<a:solidFill><a:srgbClr val="FF0000"/></a:solidFill>', STYLE_BOTH)));
  assert.ok(/fill="#ff0000"/.test(html), 'the explicit fill wins');
  assert.ok(/stroke="#4472c4"/.test(html), 'no explicit a:ln — the style line still applies');
});

test('explicit a:noFill beats fillRef; the style line still strokes', () => {
  const { html } = render(withTheme(styledSp('<a:noFill/>', STYLE_BOTH)));
  assert.ok(/fill="none"/.test(html), 'explicit noFill wins over the style layer');
  assert.ok(/stroke="#4472c4"/.test(html), 'the lnRef stroke survives');
});

test('idx=0 resolves nothing (no reference)', () => {
  const { html } = render(withTheme(
    styledSp('', `<a:lnRef idx="0"><a:schemeClr val="accent1"/></a:lnRef><a:fillRef idx="0"><a:schemeClr val="accent1"/></a:fillRef>`)));
  assert.ok(/fill="none"/.test(html), 'no style fill');
  assert.ok(!/stroke="#/.test(html), 'no style stroke');
});

test('loadTheme parses fmtScheme raw nodes; the default theme carries one', () => {
  const parsed = loadTheme(parseXml(THEME_WITH_FMT), null, null);
  assert.equal(parsed.fmtScheme.fillStyleLst.length, 3, 'three fill entries');
  assert.equal(parsed.fmtScheme.fillStyleLst[0].name, 'a:solidFill', 'raw nodes kept');
  assert.equal(parsed.fmtScheme.lnStyleLst[0].name, 'a:ln', 'raw a:ln entries kept');
  const dflt = loadTheme(null, null, null);
  assert.equal(dflt.fmtScheme.fillStyleLst.length, 3, 'the default matrix');
  assert.equal(dflt.fmtScheme.lnStyleLst[2].attrs.w, '28575', '3pt top line');
});
