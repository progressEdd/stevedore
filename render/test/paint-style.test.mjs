// p:style paint gate (06-05, SC2): a shape styled only via theme
// references paints its matrix fill — and an idx-0 control stays clean.
import test from 'node:test';
import assert from 'node:assert/strict';
import { captureDeck, SKIP } from './lib/paint-gate.mjs';
import { diffFraction } from '../../scripts/test/lib/ink.mjs';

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

const styledSp = (styleRefs) =>
  `<p:sp><p:nvSpPr><p:cNvPr id="60" name="Styled"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>` +
  `<p:spPr><a:xfrm><a:off x="952500" y="952500"/><a:ext cx="1905000" cy="952500"/></a:xfrm>` +
  `<a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>` +
  `<p:style>${styleRefs}</p:style>` +
  `<p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="en-US"/></a:p></p:txBody></p:sp>`;
const deck = (refs) => ({
  masters: [{}],
  extraParts: [{ name: 'ppt/theme/theme1.xml', data: THEME_WITH_FMT }],
  slides: [{ rels: [], shapes: styledSp(refs) }],
});

test('p:style-only shape paints its themed fill (fillRef idx=1)', { skip: SKIP }, () => {
  const { png } = captureDeck(deck('<a:lnRef idx="1"><a:schemeClr val="accent1"/></a:lnRef><a:fillRef idx="1"><a:schemeClr val="accent1"/></a:fillRef>'));
  // box (100,100) 200x100 filled #4472c4 (pre-06-05: invisible)
  const region = diffFraction(png, { x: 100, y: 100, w: 200, h: 100 });
  assert.ok(region.fraction >= 0.9, `themed fill paints: ${region.fraction.toFixed(4)}`);
});

test('idx=0 control: no style reference, nothing paints', { skip: SKIP }, () => {
  const { png } = captureDeck(deck('<a:lnRef idx="0"><a:schemeClr val="accent1"/></a:lnRef><a:fillRef idx="0"><a:schemeClr val="accent1"/></a:fillRef>'));
  const region = diffFraction(png, { x: 100, y: 100, w: 200, h: 100 });
  assert.ok(region.fraction <= 0.01, `no reference, no paint: ${region.fraction.toFixed(4)}`);
});
