import assert from 'node:assert';
import { LAYOUT, OLD, ROOM, PILLAR, DOOR } from './src/layout.js';
import * as A from './src/arrange.js';
import { GUESS, BASE, clean, full, applySizes, restore, moved, fromOld } from './src/sizes.js';
A.dismiss('sofa'); delete BASE.sofa; delete GUESS.sofa; // it waits outside the room
const original = structuredClone(LAYOUT), after = () => Object.fromEntries(Object.keys(LAYOUT).map(k => [k, LAYOUT[k].home]));
const valid = why => { const s = after(); for (const id of A.SOLID) { const [ex, ez] = A.extent(A.rectOf(LAYOUT[id].size, s[id])), [x, z] = s[id];
  assert(A.isFree(id, s[id], s), `${why}: ${id} overlaps`); assert(x - ex > -1e-6 && x + ex < ROOM.W + 1e-6 && z - ez > -1e-6 && z + ez < ROOM.L + 1e-6, `${why}: ${id} leaves the room`); } };
// no measurements: nothing may change
assert.deepEqual(applySizes({}), { shifted: [], stuck: [] }); assert.deepEqual(LAYOUT, original); assert.deepEqual([ROOM.W, ROOM.L, ROOM.H], GUESS.room);
// bad saved data is ignored, good numbers stay, impossible numbers are dropped
assert.deepEqual(clean({ bed: ['x', 2.1, null], desk: 5, nope: [1, 1, 1], room: [0.1, 5, NaN] }), { bed: [null, 2.1, null], room: [null, 5, null] });
assert.deepEqual(clean(null), {}); assert.deepEqual(full({ bed: [null, 2.1] }).bed, [GUESS.bed[0], 2.1, GUESS.bed[2]]);
// a wider or narrower piece keeps its wall
assert.deepEqual(moved([.52, 1.48, 180], [1.0, 2.0], [1.2, 2.0], [4.2, 4.8], [4.2, 4.8]).map(v => +v.toFixed(3)), [.62, 1.48, 180]);
assert.deepEqual(moved([3.92, 2.65, 270], [1.4, .56], [1.4, .66], [4.2, 4.8], [4.4, 4.8]).map(v => +v.toFixed(3)), [4.07, 2.65, 270]);
// a wider bed pushes the bedside table along the wall, and it stays on it
{ const r = applySizes({ bed: [1.4, null] }); valid('wide bed'); assert.deepEqual(r.stuck, []); assert(r.shifted.some(s => s.id === 'bedside')); assert(Math.abs(LAYOUT.bedside.home[0] - original.bedside.home[0]) < 1e-6, 'bedside left the wall'); }
// room, SW column, and SE door follow their numbers
applySizes({ room: [4.4, 5.1, 2.6], column: [.45, .65] });
assert.deepEqual([ROOM.W, ROOM.L, ROOM.H, PILLAR.x1, PILLAR.x2, +PILLAR.z1.toFixed(3), PILLAR.z2], [4.4, 5.1, 2.6, 0, .45, 4.45, 5.1]);
assert.deepEqual([+DOOR.x1.toFixed(3), +DOOR.x2.toFixed(3)], [3.32, 4.18]);
valid('bigger room');
// your own layout survives a size change; a piece that no longer fits its place is moved to the nearest free one
applySizes({}); { const own = { sideboard: [2.46, 4.54, 180], rug: [1.9, 2.3, 45], picture: ['E', 2, 1.6] }; const r = restore(own); assert.deepEqual(r.mine, own, '5 cm off the wall must stay 5 cm off the wall'); assert.deepEqual(r.shifted, []); }
assert.deepEqual(restore({ bed: ['a', 1, 2], desk: 3, picture: ['Q', 1, 1], zz: [1, 1, 1] }).mine, {});
{ const r = restore({ hamper: [...LAYOUT.bed.home] }); assert(r.mine.hamper); assert.deepEqual(r.stuck, []); assert(A.isFree('hamper', r.mine.hamper, { ...after(), ...r.mine })); }
// a layout from an earlier schema: everything stays where it was on screen, and null/undefined/[] do not throw
applySizes({}); { const own = { corner: [2.2, 2.0, 0], away: ['hamper'] }, r = restore(fromOld(own, {})); assert.deepEqual(r.shifted, []); assert.deepEqual(r.stuck, []); assert.deepEqual(r.mine.corner, own.corner); assert(r.mine.bed.every((v, i) => Math.abs(v - OLD.bed[i]) < 1e-9)); assert.deepEqual(r.mine.away, ['hamper', 'rail', 'mat']); assert.deepEqual(r.mine.picture, ['E', 1.15, 1.68]); }
assert.deepEqual(restore(fromOld(null, {})).stuck, []); assert.deepEqual(restore(fromOld(undefined, {})).stuck, []); assert.deepEqual(restore(fromOld([], {})).stuck, []);
// something that cannot fit is reported, never hidden
assert(applySizes({ wardrobe: [3, 1.5], bed: [2, 2.6], room: [2.7, 3.6] }).stuck.length > 0);
// many plausible measurements: every piece inside and free, unless it was reported
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; let ok = 0, tight = 0, slow = 0;
for (let i = 0; i < 300; i++) { const own = {}; for (const k in GUESS) own[k] = GUESS[k].map(v => rnd() < .5 ? null : v * (.92 + rnd() * .16)); const t0 = performance.now(), r = applySizes(clean(own)); slow = Math.max(slow, performance.now() - t0); if (r.stuck.length) { tight++; continue; } ok++; valid('random ' + i); }
assert(ok > 270, 'too many plausible rooms do not fit: ' + tight); console.log('sizes ok', { ok, tight, slowestMs: Math.round(slow) });
