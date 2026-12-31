import assert from 'node:assert';
import fs from 'node:fs';
import { LAYOUT, ROOM } from './src/layout.js';
import * as A from './src/arrange.js';
import { walkable, cutOff, gaps, idea, legroom } from './src/ideas.js';
const { layout, gift } = JSON.parse(fs.readFileSync('my-room.json', 'utf8')), spotsOf = l => Object.fromEntries(Object.keys(LAYOUT).filter(k => !l.away.includes(k)).map(k => [k, l[k] || LAYOUT[k].home]));
const mine = spotsOf(layout), red = spotsOf(gift.mine);
// walking: both known layouts can be walked, and a wall of furniture is noticed
assert.deepEqual(cutOff(red), []); assert.deepEqual(cutOff(mine), []);
assert(cutOff({ ...mine, sofa: [1.0, 3.25, 0], wardrobe: [2.85, 3.25, 0] }).includes('desk'), 'a blocked desk is noticed');
// distances: what is measured is really free, and one centimetre more is not
for (const s of [mine, red]) for (const id of A.SOLID.filter(k => s[k])) { const [ex, ez] = A.extent(A.rectOf(LAYOUT[id].size, s[id])), g = gaps(id, s), [x, z] = s[id];
  assert(g.every(v => v.d >= 0)); assert(g[0].d <= x - ex + 1e-6 && g[1].d <= ROOM.W - x - ex + 1e-6 && g[2].d <= z - ez + 1e-6 && g[3].d <= ROOM.L - z - ez + 1e-6, id); }
{ const s = { bed: [.5, 1.5, 180], corner: [2, 1.5, 0] }, g = gaps('corner', s); assert(Math.abs(g[0].d - (2 - .22 - 1.0)) < .01, 'to the bed ' + g[0].d); assert(Math.abs(g[1].d - (ROOM.W - 2.22)) < 1e-6, 'to the wall'); }
// ideas: every one fits, has no warnings, can be walked, keeps the fridge, and they differ
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const seen = new Set(); let slowest = 0, none = 0;
for (const now of [mine, red]) for (let i = 0; i < 15; i++) {
  const t = performance.now(), s = idea(now, { rnd }); slowest = Math.max(slowest, performance.now() - t); if (!s) { none++; continue; }
  assert.deepEqual(Object.keys(s).sort(), Object.keys(now).sort(), 'same things'); assert.deepEqual(s.fridge, now.fridge); assert.deepEqual(A.warnings(s), []); assert.deepEqual(cutOff(s), []); if (s.sofa) assert(legroom(s), 'sofa is blocked');
  for (const k of Object.keys(s)) { assert(A.isFree(k, s[k], s), k + ' overlaps'); const [ex, ez] = A.extent(A.rectOf(LAYOUT[k].size, s[k])), [x, z] = s[k]; assert(x - ex > -1e-6 && x + ex < ROOM.W + 1e-6 && z - ez > -1e-6 && z + ez < ROOM.L + 1e-6, k + ' left the room'); }
  seen.add(JSON.stringify(s));
}
console.log('ideas', { different: seen.size, none, slowestMs: Math.round(slowest), share: +walkable(red).share.toFixed(2) }); assert(none < 3 && seen.size > 24);
