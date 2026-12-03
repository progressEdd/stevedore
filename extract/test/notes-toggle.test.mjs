// Notes toggle tests (phase 04, decision 5): single-file output gains a
// small fixed control revealing the already-extracted hidden pp-notes
// asides — the deck stays clean by default. Split mode keeps its ✎ index
// flag and gets NO toggle. Decks without notes get no toggle at all
// (byte-stable for them).

import test from 'node:test';
import assert from 'node:assert/strict';
import { convert, convertSplit } from '../src/index.js';
import { buildDeck } from './lib/deck.mjs';

const withNotes = buildDeck({
  masters: [{}],
  slides: [
    { texts: [{ text: 'One', title: true }], notes: ['First note.'] },
    { texts: [{ text: 'Two', title: true }] },
  ],
});
const withoutNotes = buildDeck({
  masters: [{}],
  slides: [{ texts: [{ text: 'One', title: true }] }],
});

test('single-file with notes: toggle button + reveal CSS + script are emitted; asides stay hidden', () => {
  const { html } = convert(withNotes);
  assert.ok(html.includes('<button class="pp-notes-toggle"'), 'the control is emitted');
  assert.ok(html.includes('body.pp-show-notes .pp-notes {'), 'reveal CSS is emitted');
  assert.ok(html.includes("classList.toggle('pp-show-notes')"), 'the reveal script is emitted');
  assert.ok(html.includes('<aside class="pp-notes" hidden>'), 'asides stay hidden by default (clean deck)');
  assert.ok(html.includes('aria-pressed="false"'), 'control starts unpressed');
});

test('single-file without notes: no toggle anywhere (notes-free decks unchanged)', () => {
  const { html } = convert(withoutNotes);
  assert.ok(!html.includes('pp-notes-toggle'));
  assert.ok(!html.includes('pp-show-notes'));
});

test('split mode: no toggle on pages or index (the ✎ index flag stays)', () => {
  const { files } = convertSplit(withNotes);
  const index = files.find(f => f.name === 'index.html');
  const page = files.find(f => f.name === 'slide-01.html');
  assert.ok(index.html.includes('pp-notes-flag'), 'the ✎ flag stays on the index');
  assert.ok(!index.html.includes('pp-notes-toggle'));
  assert.ok(!page.html.includes('pp-notes-toggle'));
});

test('subset conversion: the toggle follows the SUBSET (a subset with no notes gets none)', () => {
  const { html } = convert(withNotes, { slides: [2] }); // slide 2 has no notes
  assert.ok(!html.includes('pp-notes-toggle'));
  const { html: withHtml } = convert(withNotes, { slides: [1] });
  assert.ok(withHtml.includes('pp-notes-toggle'));
});
