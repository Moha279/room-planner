// Walking space, free distances and layout ideas. No 3D code here, so node can test it.
import { ROOM, DOOR, PILLAR, WIN, LAYOUT } from './layout.js';
import * as A from './arrange.js';
const rect = (id, s) => A.rectOf(LAYOUT[id].size, s[id]), here = s => A.SOLID.filter(id => s[id]);
const rad = r => r * Math.PI / 180, ahead = (p, d) => [p[0] + Math.sin(rad(p[2])) * d, p[1] + Math.cos(rad(p[2])) * d];

// Every place where a 44 cm wide person can stand, and which of them you can walk to from the door.
export function walkable(s, step = .05) {
  const all = [A.rectOf([PILLAR.x2 - PILLAR.x1, PILLAR.z2 - PILLAR.z1], [(PILLAR.x1 + PILLAR.x2) / 2, (PILLAR.z1 + PILLAR.z2) / 2]), ...here(s).filter(id => id !== 'chair').map(id => rect(id, s))]; // the office chair rolls away
  const nx = Math.floor((ROOM.W - .5) / step + 1e-6) + 1, nz = Math.floor((ROOM.L - .5) / step + 1e-6) + 1, at = i => [.25 + i % nx * step, .25 + Math.floor(i / nx) * step];
  const cells = new Uint8Array(nx * nz); for (let i = 0; i < cells.length; i++) { const me = A.rectOf([.44, .44], at(i)); cells[i] = all.every(q => !A.hit(me, q)) ? 1 : 0; } // 1: free, 2: free and reached
  const queue = []; cells.forEach((c, i) => { const [x, z] = at(i); if (c && x > DOOR.x1 && x < DOOR.x2 && z > ROOM.L - .5) { cells[i] = 2; queue.push(i); } });
  while (queue.length) { const i = queue.pop(), x = i % nx; for (const j of [x > 0 && i - 1, x < nx - 1 && i + 1, i - nx, i + nx]) if (j !== false && cells[j] === 1) { cells[j] = 2; queue.push(j); } }
  return { cells, at, share: cells.filter(c => c === 2).length / cells.length };
}
const FRONT = new Set(['bedside', 'tall', 'sideboard', 'desk', 'wardrobe', 'white', 'fridge', 'rail', 'sofa']); // these are used from the front
// Pieces you cannot get to: nobody can stand in front of them. Your own items count from every side.
// shortcut: an own cabinet that faces the wall is not noticed, give items a "has doors" mark when that matters
export function cutOff(s, r = walkable(s)) {
  return here(s).filter(id => {
    if (id === 'chair') return false; const [w, d] = LAYOUT[id].size, p = s[id];
    const zone = !FRONT.has(id) ? A.rectOf([w + .9, d + .9], p) : A.rectOf([w, .55], [...ahead(p, d / 2 + .275), p[2]]);
    return !r.cells.some((c, i) => c === 2 && A.hit(A.rectOf([.02, .02], r.at(i)), zone));
  });
}

// How far a piece can go to the left, right, window and door before it touches something.
export function gaps(id, s) {
  const p = s[id], [ex, ez] = A.extent(rect(id, s)), others = [...here(s).filter(o => o !== id).map(o => rect(o, s)), A.rectOf([PILLAR.x2 - PILLAR.x1, PILLAR.z2 - PILLAR.z1], [(PILLAR.x1 + PILLAR.x2) / 2, (PILLAR.z1 + PILLAR.z2) / 2])];
  return [[-1, 0, p[0] - ex], [1, 0, ROOM.W - p[0] - ex], [0, -1, p[1] - ez], [0, 1, ROOM.L - p[1] - ez]].map(([dx, dz, wall]) => {
    const from = [p[0] + dx * ex, p[1] + dz * ez], free = d => { const q = A.rectOf(dx ? [d, ez * 2] : [ex * 2, d], [from[0] + dx * d / 2, from[1] + dz * d / 2]); return others.every(o => !A.hit(q, o, .002)); };
    let lo = 0, hi = Math.max(0, wall); if (hi > .001 && !free(hi)) { for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (free(m)) lo = m; else hi = m; } } else lo = hi;
    return { from, to: [from[0] + dx * lo, from[1] + dz * lo], d: lo };
  });
}

/* ---------- layout ideas ---------- */
const STAY = ['white', 'fridge'], FIRST = ['bed', 'wardrobe', 'sofa', 'desk', 'sideboard']; // the fridge needs its socket
const shuffle = (list, rnd) => { const a = [...list]; for (let i = a.length; i-- > 1;) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// All places with the back against a wall. A bed may also stand with its long side there.
function byWall(id) {
  const [w, d] = LAYOUT[id].size, out = [];
  for (const [r, back] of [[90, 'W'], [270, 'E'], [0, 'N'], [180, 'S']]) for (const t of id === 'bed' ? [0, 90, 270] : [0]) {
    const q = [0, 0, (r + t) % 360], [ex, ez] = A.extent(A.rectOf([w, d], q)), side = back === 'W' || back === 'E', half = side ? ez : ex, end = (side ? ROOM.L : ROOM.W) - half;
    for (let u = half; ; u = Math.min(end, u + .1)) { out.push([back === 'W' ? ex : back === 'E' ? ROOM.W - ex : u, back === 'N' ? ez : back === 'S' ? ROOM.L - ez : u, q[2]]); if (u >= end) break; }
  }
  return out;
}
function attempt(now, walls, rnd) {
  const s = {}; for (const id of STAY) if (now[id]) s[id] = now[id];
  const rest = here(now).filter(id => !STAY.includes(id) && id !== 'chair' && !(id === 'corner' && now.sofa)), first = FIRST.filter(id => rest.includes(id));
  for (const id of [...shuffle(first.slice(0, 3), rnd), ...first.slice(3), ...shuffle(rest.filter(id => !first.includes(id)), rnd)]) {
    const p = shuffle(walls[id], rnd).find(q => A.isFree(id, q, s) && (id !== 'desk' || !now.chair || A.isFree('chair', seat(q), s)) && legroom({ ...s, [id]: q, ...(id === 'desk' && now.chair ? { chair: seat(q) } : {}) })); if (!p) return null;
    s[id] = p; if (id === 'desk' && now.chair) s.chair = seat(p);
  }
  if (now.chair && !s.chair) { s.chair = A.spotFor('chair', now.chair, s); if (!s.chair) return null; }
  if (!legroom(s)) return null; const couch = s.sofa && ahead(s.sofa, 1.1);
  if (now.corner && !s.corner) { s.corner = [...couch, s.sofa[2]]; if (!A.isFree('corner', s.corner, s) || A.inRoom('corner', s.corner, 0).some((v, i) => Math.abs(v - s.corner[i]) > .001)) return null; } // the side table becomes the coffee table
  const side = s.bed && ahead([s.bed[0], s.bed[1], s.bed[2] + (s.bed[0] < ROOM.W / 2 ? 90 : 270)], 1);
  for (const id of ['rug', 'mat']) if (now[id]) s[id] = id === 'rug' && couch ? A.inRoom(id, [...couch, s.sofa[2] + 90], 0) : A.inRoom(id, side && id === 'mat' ? [...side, s.bed[2]] : now[id], 0);
  return s;
}
export const legroom = s => { if (!s.sofa) return true; const [w, d] = LAYOUT.sofa.size, zone = A.rectOf([w, .8], [...ahead(s.sofa, d / 2 + .4), s.sofa[2]]); return here(s).every(id => id === 'sofa' || id === 'corner' || !A.hit(rect(id, s), zone)); }; // 80 cm free in front of the sofa
const seat = d => A.inRoom('chair', [...ahead(d, LAYOUT.desk.size[1] / 2 + .28), d[2] + 180], 0);
const light = p => Math.hypot(p[0] - (WIN.x1 + WIN.x2) / 2, p[1]); // distance to the window
function score(s, share) {
  let n = share * 6;
  if (s.desk) n -= light(s.desk) * .5; if (s.wardrobe) n += Math.min(2.5, light(s.wardrobe)) * .4; // light on the desk, tall things away from the window
  if (s.sofa && s.bed) n += Math.min(2, Math.hypot(s.sofa[0] - s.bed[0], s.sofa[1] - s.bed[1])) * .3; if (s.bed) n -= Math.max(0, s.bed[1] + 1 - (ROOM.L - 1)) * .6; // the bed is not next to the door
  return n;
}
// A new arrangement of what is in the room, or null when nothing works. Everything in it is free, reachable and without warnings.
export function idea(now, { rnd = Math.random, tries = 1000, keep = 6 } = {}) {
  const fixed = Object.fromEntries(STAY.filter(id => now[id]).map(id => [id, now[id]])), base = A.warnings(fixed).length, found = [];
  const fine = (id, p) => A.isFree(id, p, fixed) && A.warnings({ ...fixed, [id]: p }).length <= base; // doors, radiator and fridge never move, so this is asked once
  const walls = Object.fromEntries(here(now).filter(id => !STAY.includes(id)).map(id => [id, byWall(id).filter(p => fine(id, p) && (id !== 'desk' || !now.chair || fine('chair', seat(p))))]));
  for (let i = 0; i < tries && found.length < keep; i++) {
    const s = attempt(now, walls, rnd); if (!s || A.warnings(s).length > base) continue;
    const r = walkable(s, .1); if (cutOff(s, r).length || cutOff(s).length) continue;
    found.push({ s, n: score(s, r.share) });
  }
  return found.sort((a, b) => b.n - a.n)[0]?.s || null;
}
