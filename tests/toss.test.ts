/** Pom-Pom Toss and the story pages: soft, unloseable, readable, and playable with one button. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import bank from '../approved_banks/toss.json';
import { METER_FULL, PomPomToss, giggles, isHit, signAt } from '../src/components/PomPomToss';
import { AvatarView } from '../src/components/AvatarView';
import { getLookById, getPresentationById } from '../src/utils/banks';
import { StoryPages, picturesFor } from '../src/pupclaw/StoryPages';
import { BANDS, FABLE_ANIMALS, FABLE_LESSONS, fableFor, themesFor } from '../src/pupclaw/bank';
import { BLOCKED_WORDS, CAREGIVER_LINE, PERSONAL_DATA_PATTERNS, PUPCLAW_HELP_LINE } from '../src/constants/safety';

const lines = Object.values(bank).flat() as string[];
const src = fs.readFileSync('src/components/PomPomToss.tsx', 'utf8');

test('every toss line is allowed, kind, and never about food', () => {
  for (const t of lines) {
    for (const w of BLOCKED_WORDS) assert.doesNotMatch(t, new RegExp(`\\b${w}\\b`, 'i'), t);
    for (const re of PERSONAL_DATA_PATTERNS) assert.doesNotMatch(t, re, t);
    assert.doesNotMatch(t, /popcorn|candy|cookie|snack|\beat\b|\b(lose|lost|wrong|fail|bad)\b/i, t);
  }
});

test('nobody can lose: every toss fills the giggle meter', () => {
  let m = 0;
  for (let i = 0; i < METER_FULL; i++) {
    const next = giggles(m, false);
    assert.ok(next > m);
    m = next;
  }
  assert.equal(m, METER_FULL, 'misses alone fill it');
  assert.ok(giggles(0, true) > giggles(0, false));
  assert.equal(giggles(METER_FULL, true), METER_FULL);
});

test('the star is easy to hit, stays on screen, and holds still for calm motion', () => {
  for (let t = 0; t < 60000; t += 50) {
    const s = signAt(t, false);
    assert.ok(s.x >= 25 && s.x <= 75 && s.y > 15 && s.y < 30);
  }
  assert.deepEqual(signAt(0, true), signAt(9999, true));
  const s = { x: 50, y: 21 };
  assert.ok(isHit({ x: 65, y: 30 }, s, 350, 350), 'near counts');
  assert.ok(!isHit({ x: 50, y: 90 }, s, 350, 350));
});

test('one button plays the whole game, with the help line on screen and no text box', () => {
  for (const helpLine of [CAREGIVER_LINE, PUPCLAW_HELP_LINE]) {
    const html = renderToStaticMarkup(React.createElement(PomPomToss, { helpLine, onBack: () => {}, children: null }));
    assert.ok(html.includes(helpLine) && html.includes(bank.toss) && html.includes('role="progressbar"'));
    assert.doesNotMatch(html, /<input|<textarea/);
  }
  assert.doesNotMatch(src, /fetch\(|https?:\/\/|localStorage/, 'nothing leaves the device or is stored');
});

test('every story and fable page has a picture that is not food, and the help line', () => {
  const FOOD = /[🍇-🍳🍴-🍿🎂🥐-🥟🧀-🧇🧁]/u;
  let pages = 0;
  let pictured = 0;
  const look = (paras: string[], art: string) => {
    for (const p of paras) {
      const pics = picturesFor(p, art);
      pages++;
      if (pics.length) pictured++;
      for (const x of pics) assert.doesNotMatch(x, FOOD, `${x} for: ${p}`);
    }
    const html = renderToStaticMarkup(React.createElement(StoryPages, { title: 'T', paras, art, font: 20, speaking: false, another: 'More', onRead: () => {}, onStop: () => {}, onTurn: () => {}, onAnother: () => {} }));
    assert.ok(html.includes(PUPCLAW_HELP_LINE));
  };
  for (const band of BANDS) {
    for (const t of themesFor(band)) look(t.tale.paras, t.art);
    for (const l of FABLE_LESSONS) look(fableFor(band, FABLE_ANIMALS[0].id, l.id).paras, FABLE_ANIMALS[0].art);
  }
  assert.ok(pictured / pages > 0.75, `most pages show something from their own words (${pictured} of ${pages})`);
});

test('the toss scene is described, slows for calm motion, and stops for the help screen', () => {
  const settings = { calmMotion: false } as never;
  const look = getLookById('look-006')!;
  const html = renderToStaticMarkup(React.createElement(AvatarView, { bare: true, currentLook: look, presentation: getPresentationById('pres-001'), settings }));
  assert.ok(html.includes('role="img"') && html.includes(look.spoken), 'the friend has a spoken description');
  const calm = renderToStaticMarkup(React.createElement(PomPomToss, { helpLine: CAREGIVER_LINE, calm: true, onBack: () => {}, children: null }));
  assert.ok(calm.includes('data-still="1"'));
  const [, slow, quick] = src.match(/const FLY = still \? (\d+) : (\d+);/)!;
  assert.ok(Number(slow) > Number(quick), 'calm motion is slower, never faster');
  assert.match(src, /if \(paused\) dropTosses\(\);/);
  for (const app of ['src/App.tsx', 'src/pupclaw/PupclawApp.tsx']) assert.match(fs.readFileSync(app, 'utf8'), /<PomPomToss[^]*?paused=\{/, app);
});
