import assert from 'node:assert';
import { LAYOUT, OLD, ROOM } from './src/layout.js';
import * as A from './src/arrange.js';
// a full room to try the rules in: the layout this page used to suggest
for (const id of ['rail', 'sofa', 'mat']) A.dismiss(id);
const base = () => structuredClone(OLD), s = base(), near = (a, b, m) => a.forEach((v, i) => assert(Math.abs(v - b[i]) < 1e-6, `${m}: ${a} vs ${b}`));
for (const id of A.SOLID) assert(A.isFree(id, s[id], s), id + ' is not free in the test layout');
assert.deepEqual(A.warnings(s), [], 'test layout has warnings');
// turned rectangles: corner of a 45 degree square misses, edge hits
const sq = A.rectOf([1, 1], [0, 0]); assert(!A.hit(sq, A.rectOf([1, 1], [1.15, 1.15, 45]))); assert(A.hit(sq, A.rectOf([1, 1], [1.15, 0, 45]))); assert(!A.hit(sq, A.rectOf([1, 1], [1.25, 0, 45])));
// corners agree with three.js rotation.y: local +z faces +x at 90 degrees
near(A.cornersOf(A.rectOf([2, 1], [0, 0, 90]))[2], [.5, -1], 'corner');
// drag: outside the room is clamped, onto another piece is refused, sideways slides
near(A.settle('hamper', [9, 9, 180], s.hamper, s), [3.71, 1.56, 270], 'hamper aimed at the column stays free');
near(A.settle('chair', [-3, 3.0, 0], s.chair, { ...s, bedside: [2, 2, 0], tall: [2, 3, 0] }), [.29, 3.0, 0], 'chair clamps to the left wall');
assert.notDeepEqual(A.settle('sideboard', s.bed, s.sideboard, s), s.bed); 
near(A.settle('corner', [s.corner[0], 1.2, 0], s.corner, s), [.22, .22, 0], 'side table cannot enter the bed, it only snaps into its corner');
near(A.settle('chair', s.desk, s.chair, s).slice(0, 2), A.inRoom('chair', s.desk).slice(0, 2), 'chair may tuck under the desk');
{ const b = s.bedside; near(A.settle('bedside', [b[0] + .05, b[1], b[2]], b, s, 0), [b[0] + .05, b[1], b[2]], 'a 5 cm nudge leaves the wall'); }
near(A.settle('rug', [1.7, 1.2, 0], s.rug, s), [1.7, 1.2, 0], 'rug slides under furniture');
near(A.inRoom('bed', [.52, 2, 180]), [.5, 2, 180], 'snaps flush to the wall');
// random drags and turns never leave the room or overlap
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const live = base(), ids = Object.keys(LAYOUT); let turns = 0, refused = 0, moves = 0;
for (let i = 0; i < 6000; i++) { const id = ids[Math.floor(rnd() * ids.length)]; const was = live[id];
  if (rnd() < .3) { const q = A.turned(id, was, rnd() < .5 ? 1 : -1, live); if (q) { live[id] = q; turns++; assert.equal(q[2] % 45, 0); } else refused++; }
  else live[id] = A.settle(id, [rnd() * 5 - .8, rnd() * 6 - .6, was[2]], was, live);
  if (live[id] !== was) moves++;
  const [ex, ez] = A.extent(A.rectOf(LAYOUT[id].size, live[id])), [x, z] = live[id]; assert(x - ex > -1e-6 && x + ex < ROOM.W + 1e-6 && z - ez > -1e-6 && z + ez < ROOM.L + 1e-6, id + ' left the room');
  for (const k of A.SOLID) assert(A.isFree(k, live[k], live), `${k} overlaps after moving ${id}`); }
assert(moves > 1500 && turns > 200);
// carried things keep their place on the piece
near(A.carry([1, 1, 0], [2, 3, 90], [1, 1.5, 0, .7]), [2.5, 3, 90, .7], 'carry');
// warnings and radiator bounds
assert(A.warnings({ ...s, tall: [.3, 4.0, 90] }).some(w => /room door/.test(w.text))); assert(A.warnings({ ...s, chair: [2.4, 3.4, 0] }).some(w => /fridge/.test(w.text) && w.ids.includes('chair')));
assert(!A.isFree('corner', [1.95, 0.25, 0], s), 'cannot overlap radiator body');
assert(A.isFree('corner', [1.95, 0.35, 0], s), 'clears radiator body');
assert(A.warnings({ ...s, corner: [1.95, 0.35, 0] }).some(w => /radiator/.test(w.text) && w.ids.includes('corner')), 'warns within 30 cm of radiator');
assert(!A.warnings({ ...s, corner: [0.95, 0.22, 0] }).some(w => /radiator/.test(w.text)), 'no false radiator warning beside radiator edge');
// items larger than the room are never free
A.enlist('tooBig', { size: [ROOM.W + 0.5, 0.9], home: [ROOM.W / 2, ROOM.L / 2, 0] });
assert(!A.isFree('tooBig', [ROOM.W / 2, ROOM.L / 2, 0], s), 'wider than room cannot be free');
A.dismiss('tooBig');
// walking: stops at the wall and at furniture, slides, leaves the bed
const rects = A.SOLID.map(k => A.rectOf(LAYOUT[k].size, s[k])); let p = [1.9, 3]; for (let i = 0; i < 400; i++) p = A.walk(p, [.02, 0], rects); assert(p[0] < 3.3 && p[0] > 3.1, 'stops at the wardrobe ' + p);
p = [1.9, 3]; for (let i = 0; i < 400; i++) p = A.walk(p, [0, -.02], rects); assert(Math.abs(p[1] - .25) < 1e-6, 'reaches the window ' + p);
p = [.55, 2.35]; for (let i = 0; i < 100; i++) p = A.walk(p, [.02, 0], rects); assert(p[0] > 1.2, 'can leave the bed ' + p);
p = [.62, 4.15]; for (let i = 0; i < 200; i++) p = A.walk(p, [0, -.02], rects); p = A.walk([.62, 4.15], [.0, 0], rects); assert(rects.every(q => !A.hit(A.rectOf([.44, .44], p), q)));
assert(rects.every(q => !A.hit(A.rectOf([.44, .44], A.standAt([.5, 1.5], rects)), q)), 'standAt finds free floor');
console.log('arrange ok', { moves, turns, refused });
