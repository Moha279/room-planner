import assert from 'node:assert';
import fs from 'node:fs';
import { LAYOUT, ROOM } from './src/layout.js';
import * as A from './src/arrange.js';
import { restore } from './src/sizes.js';
import { NAMES } from './src/content.js';
// the places from the photos: every piece inside the room, nothing in anything else (the sofa waits outside)
const s = Object.fromEntries(Object.keys(LAYOUT).filter(k => k !== 'sofa').map(k => [k, LAYOUT[k].home]));
for (const k of Object.keys(s)) { assert(NAMES[k], k + ' has no name'); const [ex, ez] = A.extent(A.rectOf(LAYOUT[k].size, s[k])), [x, z] = s[k];
  assert(x - ex > -.001 && x + ex < ROOM.W + .001 && z - ez > -.001 && z + ez < ROOM.L + .001, k + ' leaves the room'); assert(A.isFree(k, s[k], s), k + ' overlaps something'); }
// the layout a new browser starts with loads without moving anything, and the sofa finds a place in it
const { layout } = JSON.parse(fs.readFileSync('my-room.json', 'utf8')), r = restore(layout); assert.deepEqual(r.shifted, []); assert.deepEqual(r.stuck, []); assert.deepEqual(r.mine.away, layout.away);
const now = Object.fromEntries(Object.keys(LAYOUT).filter(k => !layout.away.includes(k)).map(k => [k, r.mine[k]])); assert(A.spotFor('sofa', LAYOUT.sofa.home, now), 'no place for the sofa');
// the ready-made layout: everything fits as written, without warnings
const { gift } = JSON.parse(fs.readFileSync('my-room.json', 'utf8')), g = restore(gift.mine), there = Object.fromEntries(Object.keys(LAYOUT).filter(k => !gift.mine.away.includes(k)).map(k => [k, g.mine[k]]));
assert.deepEqual(g.shifted, []); assert.deepEqual(g.stuck, []); assert.deepEqual(A.warnings(there), []); for (const k of Object.keys(there)) assert(A.isFree(k, there[k], there), k + ' overlaps in ' + gift.name);
console.log('layout ok, sofa goes to', A.spotFor('sofa', LAYOUT.sofa.home, now).map(v => +v.toFixed(2)).join());
