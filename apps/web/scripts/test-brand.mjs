import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const crest = read('public/brand/tactica-logo-animated.svg');
const layout = read('src/app/layout.tsx');
const nav = read('src/components/TopNav.tsx');

test('TACTICA crest has a meaningful accessible name and valid internal references', () => {
  assert.match(crest, /aria-label="TACTICA Animated Crest"/);
  assert.doesNotMatch(crest, /ga\x66fer/i);
  const ids = new Set([...crest.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
  for (const [, id] of crest.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.has(id), `Missing SVG id: ${id}`);
});

test('crest animation is opt-in and has no always-running SMIL animations', () => {
  assert.match(crest, /@media\s*\(prefers-reduced-motion:\s*no-preference\)\s*\{\s*\.crest-ring\s*\{[^}]*animation:[^}]*\}\s*\.crest-ball\s*\{[^}]*animation:[^}]*\}\s*\}/);
  assert.doesNotMatch(crest, /<animate\b/);
  assert.equal([...crest.matchAll(/\banimation\s*:/g)].length, 2);
});

test('startup and navigation use the square PNG crest', () => {
  for (const source of [layout, nav]) assert.ok(source.includes('/brand/crest.png'));
  const png = readFileSync(new URL('../public/brand/crest.png', import.meta.url));
  assert.equal(png.subarray(0,8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(png.readUInt32BE(16), 384);
  assert.equal(png.readUInt32BE(20), 384);
  assert.match(nav, /alt="" \/>TACTICA/);
});

test('film is user controlled and has a static poster', () => {
  const video = read('src/app/page.tsx').match(/<video[^>]*>[\s\S]*?<\/video>/)[0];
  for (const value of ['controls', 'preload="none"', '/brand/poster.webp', '/brand/reel.mp4']) assert.ok(video.includes(value));
  assert.doesNotMatch(video, /autoplay/i);
});

test('startup overlay stays decorative, nonblocking and reduced-motion aware', () => {
  assert.match(layout, /aria-hidden="true" className="tactica-intro"/);
  assert.match(layout, /pointer-events:none/);
  assert.match(layout, /prefers-reduced-motion:no-preference/);
  assert.match(layout, /body:focus-within/);
});

test('metadata identifies TACTICA without inventing a new deployment URL', () => {
  assert.match(layout, /applicationName: 'TACTICA'/);
  assert.match(layout, /siteName: 'TACTICA'/);
  assert.match(layout, /type: 'image\/png'/);
});
