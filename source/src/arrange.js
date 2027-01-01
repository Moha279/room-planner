// Placement rules for walking and moving furniture. No 3D code here, so node can test it.
import { ROOM, RADIATOR, PILLAR, DOOR, LAYOUT } from './layout.js';
const rad = r => r * Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sizeOf = id => LAYOUT[id].size;
export const SOLID = Object.keys(LAYOUT).filter(id => !LAYOUT[id].flat);
// Items you add yourself follow the same rules. `flat` ones (rugs, and small things that stand on furniture) never collide.
export function dismiss(id) { delete LAYOUT[id]; const i = SOLID.indexOf(id); if (i >= 0) SOLID.splice(i, 1); }
export function enlist(id, piece) { dismiss(id); LAYOUT[id] = piece; if (!piece.flat) SOLID.push(id); }

// A piece on the floor is a turned rectangle: centre, half sizes, direction.
export const rectOf = ([w, d], [x, z, r = 0]) => ({ x, z, hw: w / 2, hd: d / 2, c: Math.cos(rad(r)), s: Math.sin(rad(r)) });
const zone = (x1, x2, z1, z2) => rectOf([x2 - x1, z2 - z1], [(x1 + x2) / 2, (z1 + z2) / 2]);
export const cornersOf = ({ x, z, hw, hd, c, s }) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * hw * c + b * hd * s, z - a * hw * s + b * hd * c]);
export const extent = ({ hw, hd, c, s }) => [hw * Math.abs(c) + hd * Math.abs(s), hw * Math.abs(s) + hd * Math.abs(c)];
export function hit(a, b, slack = 0.005) { // two turned rectangles are apart when any of their four side directions separates them
  const dx = b.x - a.x, dz = b.z - a.z;
  const reach = (q, ax, az) => q.hw * Math.abs(q.c * ax - q.s * az) + q.hd * Math.abs(q.s * ax + q.c * az);
  return [[a.c, -a.s], [a.s, a.c], [b.c, -b.s], [b.s, b.c]].every(([ax, az]) => Math.abs(dx * ax + dz * az) < reach(a, ax, az) + reach(b, ax, az) - slack);
}
const column = () => zone(PILLAR.x1, PILLAR.x2, PILLAR.z1, PILLAR.z2), radiator = () => zone(RADIATOR.x1, RADIATOR.x2, 0, RADIATOR.w);

// Keep a piece inside the room, and pull it flush when it is nearly touching a wall.
export function inRoom(id, [x, z, r = 0], snap = 0.07) {
  const [ex, ez] = extent(rectOf(sizeOf(id), [x, z, r])), flush = (v, e, max) => { const p = clamp(v, e, max - e); return p - e < snap ? e : max - e - p < snap ? max - e : p; };
  return [flush(x, ex, ROOM.W), flush(z, ez, ROOM.L), ((r % 360) + 360) % 360];
}
// `spots` holds the position of the pieces placed so far: { bed: [x, z, r], ... }
export function isFree(id, pos, spots) {
  if (LAYOUT[id].flat) return true;
  const me = rectOf(sizeOf(id), pos), [ex, ez] = extent(me), pair = o => (id === 'chair' && o === 'desk') || (id === 'desk' && o === 'chair'); // a chair tucks under a desk
  if (2 * ex > ROOM.W + 1e-6 || 2 * ez > ROOM.L + 1e-6) return false;
  return !hit(me, column()) && !hit(me, radiator()) && SOLID.every(o => o === id || !spots[o] || pair(o) || !hit(me, rectOf(sizeOf(o), spots[o])));
}
// Where a dragged piece ends up: the wanted place, else slide along one axis, else stay.
export function settle(id, want, last, spots, snap) {
  for (const p of [want, [want[0], last[1], last[2]], [last[0], want[1], last[2]]]) { const q = inRoom(id, p, snap); if (isFree(id, q, spots)) return q; }
  return last;
}
export function* around(max) { yield [0, 0]; for (let d = 0.05; d <= max; d += 0.05) for (let a = 0; a < 16; a++) yield [d * Math.cos(a * Math.PI / 8), d * Math.sin(a * Math.PI / 8)]; }
// Turn in 45 degree steps. If it does not fit there, use the nearest place where it does; null when there is none within 60 cm.
export function turned(id, [x, z, r], dir, spots) {
  const angle = (Math.round(r / 45) + dir) * 45;
  for (const [dx, dz] of around(0.6)) { const q = inRoom(id, [x + dx, z + dz, angle]); if (isFree(id, q, spots)) return q; }
  return null;
}
// The free place nearest to the wanted one, or null when the room is full.
export function spotFor(id, [x, z, r = 0], spots) { for (const [dx, dz] of around(4)) { const q = inRoom(id, [x + dx, z + dz, r]); if (isFree(id, q, spots)) return q; } return null; }
export const under = (id, [x, z], spots) => hit(rectOf([.02, .02], [x, z]), rectOf(sizeOf(id), spots[id]), 0); // is this point above the piece?
// Things that stand on a piece, and viewpoints tied to it, follow it.
export function carry(from, to, [x, z, r = 0, ...rest]) {
  const a = rad(to[2] - from[2]), dx = x - from[0], dz = z - from[1];
  return [to[0] + dx * Math.cos(a) + dz * Math.sin(a), to[1] - dx * Math.sin(a) + dz * Math.cos(a), (((r + to[2] - from[2]) % 360) + 360) % 360, ...rest];
}
export function warnings(spots) {
  const out = [], leaf = DOOR.x2 - DOOR.x1, front = (id, depth) => { const q = rectOf(sizeOf(id), spots[id]), k = q.hd + depth / 2; return rectOf([sizeOf(id)[0], depth], [q.x + q.s * k, q.z + q.c * k, spots[id][2]]); };
  const see = (area, text, skip) => { for (const id of SOLID) if (id !== skip && spots[id] && hit(rectOf(sizeOf(id), spots[id]), area)) out.push({ ids: skip ? [id, skip] : [id], text }); };
  see(zone(DOOR.x1, ROOM.W, ROOM.L - leaf - 0.03, ROOM.L), 'The room door cannot open fully.');
  see(zone(RADIATOR.x1, RADIATOR.x2, 0, RADIATOR.clear), `This is closer than ${Math.round(RADIATOR.clear * 100)} cm to the radiator, which blocks the heat.`);
  if (spots.white) see(front('white', sizeOf('white')[0] / 2), 'The tall wardrobe doors cannot open fully.', 'white'); // two doors, each half as wide
  if (spots.fridge) see(front('fridge', sizeOf('fridge')[0]), 'The fridge door cannot open fully.', 'fridge');
  return out;
}
// Walking: a 44 cm wide person slides along furniture. Something you already stand in (the bed) never traps you.
const person = (x, z) => rectOf([0.44, 0.44], [x, z]);
export function walk([x, z], [dx, dz], rects) {
  const all = [column(), ...rects], ok = (nx, nz) => all.every(q => !hit(person(nx, nz), q) || hit(person(x, z), q)), cx = v => clamp(v, 0.25, ROOM.W - 0.25), cz = v => clamp(v, 0.25, ROOM.L - 0.25);
  for (const [nx, nz] of [[cx(x + dx), cz(z + dz)], [cx(x + dx), z], [x, cz(z + dz)]]) if (ok(nx, nz)) return [nx, nz];
  return [x, z];
}
export function standAt([x, z], rects) {
  const all = [column(), ...rects];
  for (const [dx, dz] of around(2.5)) { const p = [clamp(x + dx, 0.25, ROOM.W - 0.25), clamp(z + dz, 0.25, ROOM.L - 0.25)]; if (all.every(q => !hit(person(...p), q))) return p; }
  return [x, z];
}
