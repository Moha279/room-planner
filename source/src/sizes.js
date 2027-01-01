// Real measurements replace the default studio sizes. No 3D code here, so node can test it.
import { ROOM, PILLAR, DOOR, LAYOUT, OLD } from './layout.js';
import * as A from './arrange.js';
// Metres. Room: width, length, height. Column: how far it sticks out, how long it is. Pieces: width, depth, height.
const TALL = { bed: .78, bedside: .56, tall: 1.72, sideboard: .56, desk: .75, chair: .84, wardrobe: 1.95, white: 1.90, fridge: 1.38, hamper: .62, corner: .48, rail: 1.56, sofa: .80 };
export const GUESS = { room: [ROOM.W, ROOM.L, ROOM.H], column: [+(PILLAR.x2 - PILLAR.x1).toFixed(2), +(PILLAR.z2 - PILLAR.z1).toFixed(2)], ...Object.fromEntries(Object.keys(LAYOUT).map(id => [id, [...LAYOUT[id].size, ...(TALL[id] ? [TALL[id]] : [])]])) };
export const BASE = structuredClone(LAYOUT);
const BASE_DOOR = structuredClone(DOOR);
const LIMITS = { room: [[2.6, 6], [3.5, 9], [2.35, 4]], column: [[.02, 1], [.05, 1.5]] };
export const limit = (id, i) => LIMITS[id]?.[i] || [.1, 3];
// Keep only numbers that make sense; null means "use the guess".
export function clean(saved) {
  const out = {};
  for (const id in GUESS) { if (!Array.isArray(saved?.[id])) continue; const v = GUESS[id].map((_, i) => { const n = saved[id][i], [a, b] = limit(id, i); return Number.isFinite(n) && n >= a && n <= b ? n : null; }); if (v.some(n => n !== null)) out[id] = v; }
  return out;
}
export const full = own => Object.fromEntries(Object.entries(GUESS).map(([id, g]) => [id, g.map((n, i) => own[id]?.[i] ?? n)]));
// Keep the gap to the nearest wall when a piece or the room gets another size.
export function moved([x, z, r = 0, ...rest], from, to, roomFrom, roomTo) {
  const a = A.extent(A.rectOf(from, [x, z, r])), b = A.extent(A.rectOf(to, [x, z, r]));
  const keep = (v, i) => { const lo = v - a[i], hi = roomFrom[i] - v - a[i]; return lo <= hi ? lo + b[i] : roomTo[i] - hi - b[i]; };
  return [keep(x, 0), keep(z, 1), r, ...rest];
}
const gap = (id, [x, z, r]) => { const [ex, ez] = A.extent(A.rectOf(LAYOUT[id].size, [x, z, r])); return [Math.min(x - ex, ROOM.W - x - ex), Math.min(z - ez, ROOM.L - z - ez)]; };
export const fits = (id, p, spots) => Math.min(...gap(id, p)) > -1e-6 && A.isFree(id, p, spots); // inside the room and not in another piece
const ORDER = ['white', 'fridge', 'bed', 'wardrobe', 'desk', 'sideboard', 'bedside', 'tall', 'chair', 'corner', 'hamper', 'rail']; // hardest to place first
// Give every piece a free place near the wanted one. A piece at a wall slides along that wall before it goes anywhere else.
function fit(want) {
  const spots = {}, shifted = [], stuck = [];
  for (const id of [...ORDER, ...A.SOLID.filter(o => !ORDER.includes(o))].filter(o => want[o])) { // your own items come last, so they make way
    const w = A.inRoom(id, want[id], 0), [gx, gz] = gap(id, w), usable = p => fits(id, p, spots);
    const slides = [w]; for (let d = .01; d < Math.max(ROOM.W, ROOM.L); d += .01) for (const s of [d, -d]) { if (gx < .07) slides.push([w[0], w[1] + s, w[2]]); if (gz < .07) slides.push([w[0] + s, w[1], w[2]]); }
    let p = slides.find(usable);
    if (!p) for (const [dx, dz] of A.around(3)) { const q = A.inRoom(id, [w[0] + dx, w[1] + dz, w[2]]); if (usable(q)) { p = q; break; } }
    if (!p) stuck.push(id);
    spots[id] = p || w; const by = Math.hypot(spots[id][0] - want[id][0], spots[id][1] - want[id][1]); if (p && by > .02) shifted.push({ id, by });
  }
  return { spots, shifted, stuck };
}
// Write the sizes into ROOM, PILLAR, DOOR and LAYOUT, and adapt the default layout to them.
export function applySizes(own) {
  const s = full(own), [W, L, H] = s.room;
  Object.assign(ROOM, { W, L, H }); Object.assign(PILLAR, { x1: 0, x2: s.column[0], z1: L - s.column[1], z2: L }); Object.assign(LAYOUT, structuredClone(BASE));
  const dw = BASE_DOOR.x2 - BASE_DOOR.x1, doorOff = GUESS.room[0] - BASE_DOOR.x2; Object.assign(DOOR, { x1: W - doorOff - dw, x2: W - doorOff });
  if (!Object.keys(own).length) return { shifted: [], stuck: [] };
  for (const id in LAYOUT) { LAYOUT[id].size = s[id].slice(0, 2); LAYOUT[id].home = moved(BASE[id].home, BASE[id].size, s[id], GUESS.room, s.room); }
  const { spots, shifted, stuck } = fit(Object.fromEntries(ORDER.map(id => [id, LAYOUT[id].home])));
  for (const id in spots) LAYOUT[id].home = spots[id];
  return { shifted, stuck };
}
// Bring back the layout you made yourself, keeping only places that still make sense. `hung` lists what hangs on a wall, `away` what you put away.
export function restore(saved, hung = ['picture']) {
  const mine = {}, num = (p, i) => Array.isArray(p) && p.length === 3 && p.slice(i).every(Number.isFinite), away = [...new Set(Array.isArray(saved?.away) ? saved.away : [])].filter(id => typeof id === 'string' && (Object.hasOwn(LAYOUT, id) || hung.includes(id)));
  for (const id of Object.keys(LAYOUT)) if (num(saved?.[id], 0)) mine[id] = A.inRoom(id, saved[id], 0);
  for (const id of hung) if (num(saved?.[id], 1) && ['W', 'E', 'S'].includes(saved[id][0])) mine[id] = saved[id];
  if (away.length) mine.away = away;
  const here = A.SOLID.filter(id => !away.includes(id)), want = Object.fromEntries(here.map(id => [id, mine[id] || LAYOUT[id].home])); let shifted = [], stuck = [];
  if (here.some(id => mine[id] || !ORDER.includes(id)) && here.some(id => !fits(id, want[id], want))) {
    const f = fit(want); ({ shifted, stuck } = f);
    for (const id of here) if (mine[id] || f.shifted.some(s => s.id === id)) mine[id] = f.spots[id];
  }
  return { mine, shifted, stuck };
}
// A layout saved when this page still suggested one: write out every place, so nothing you see today jumps.
export function fromOld(raw, own) {
  const { matOpen, ...saved } = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const s = full(own), out = { ...saved }; for (const id in OLD) out[id] ||= moved(OLD[id], BASE[id].size, s[id], GUESS.room, s.room);
  out.picture ||= ['E', out.bed[1], 1.68]; if (matOpen) out.mat = matOpen;
  return { ...out, away: [...(Array.isArray(saved.away) ? saved.away : []), 'rail', 'sofa', ...(matOpen ? [] : ['mat'])] };
}
