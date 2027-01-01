import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ROOM, WIN, RADIATOR, PILLAR, DOOR, LAYOUT, OLD } from './layout.js';
import * as A from './arrange.js';
import { GUESS, BASE, limit, clean, full, applySizes, restore, moved, fits, fromOld } from './sizes.js';
import * as T from './textures.js';
import * as P from './pieces.js';
import { build, WOOD } from './added.js';
import { TYPES, PLACES, SIDES, BOXY, guess, lengthwise, lwh, upgrade, valid, readParts, question, httpUrl, MAX_PHOTO_CHARS, DATA_IMG_RE } from './item.js';
import { cut, plainColour, bounds, tones } from './cutout.js';
import { NAMES } from './content.js';
import { walkable, cutOff, gaps, idea } from './ideas.js';
const { box, cyl, mesh, mat, wavy, soft, M } = P;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const PAGE = '<!DOCTYPE html>\n' + document.documentElement.outerHTML; // the untouched page, for "Save a copy"
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const safeHex = (c, d) => (typeof c === 'string' && /^#[0-9a-f]{3,6}$/i.test(c) ? c : d);
const safeDataImg = s => (typeof s === 'string' && DATA_IMG_RE.test(s) ? s : '');
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const svgEl = (tag, attrs = {}) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v)); return n; };
const svgIcon = (d, size = 22) => { const s = svgEl('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', width: size, height: size }); s.append(svgEl('path', { d })); return s; };
const toolBtn = (act, label, d) => { const b = el('button', 'icon'); b.dataset.act = act; b.setAttribute('aria-label', label); b.title = label; b.append(svgIcon(d)); return b; };
const fillSelect = (node, pairs) => node.replaceChildren(...pairs.map(([v, label]) => { const o = el('option', '', label); o.value = v; return o; }));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp01 = v => Math.min(1, Math.max(0, v)), mix = (a, b, k) => a + (b - a) * k;

const stage = $('#stage'), canvas = $('#view'), labels = $('#labels');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
catch (e) { document.body.classList.add('no3d'); }

/* ---------- side panel: works even without 3D ---------- */
// A saved copy carries its own data and its own name in the browser storage, so two copies never overwrite each other.
const baked = (() => { try { const raw = JSON.parse($('#saved').textContent); return isObj(raw) ? raw : {}; } catch { return {}; } })(), KEY = 'room-' + (/^\w+$/.test(baked.id || '') ? baked.id + '-' : ''), mem = isObj(baked.data) ? baked.data : {};
const store = {
  get: k => { try { const v = localStorage.getItem(KEY + k); if (v) { const parsed = JSON.parse(v); return isObj(parsed) || Array.isArray(parsed) || typeof parsed === 'number' ? parsed : {}; } } catch {} return structuredClone(mem[k] ?? {}); },
  obj: k => { const v = store.get(k); return isObj(v) ? v : {}; },
  set: (k, v) => { mem[k] = v; try { localStorage.setItem(KEY + k, JSON.stringify(v)); return true; } catch { return false; } },
};
const canSave = (() => { try { localStorage.setItem(KEY + 'test', '1'); localStorage.removeItem(KEY + 'test'); return true; } catch { return false; } })();
const look = store.obj('look'), oldLook = k => (typeof look[k] === 'string' ? look[k] : '');
let mode = ['day', 'evening', 'night'].includes(look.mode) ? look.mode : 'day', scheme = ['petrol', 'olive', 'none', 'own'].includes(look.scheme) ? look.scheme : 'none';
if (scheme === 'petrol' && store.get('v') !== 3) scheme = 'none'; // petrol was the old suggestion, not a choice
const ownColour = /^#[0-9a-f]{6}$/i.test(oldLook('color')) ? look.color : '#a65f4b', saveLook = () => store.set('look', { mode, scheme, color: $('#owncolor').value });
$('#owncolor').value = ownColour; for (const [n, v] of [['mode', mode], ['scheme', scheme]]) $(`input[name=${n}][value=${v}]`).checked = true;
// Real sizes go in before anything is built, so the whole room follows them.
const ownSizes = clean(store.obj('sizes')), SIZE = full(ownSizes), measured = Object.keys(ownSizes).length > 0, fitted = applySizes(ownSizes), { W, L, H } = ROOM;
const wx1 = Math.min(Math.max(.1, WIN.x1), W - .5), wx2 = Math.max(wx1 + .4, Math.min(WIN.x2, W - .1)), wy1 = WIN.y1, wy2 = Math.min(WIN.y2, H - .1);
// Items you added yourself. item.js says what is in one.
let added = store.get('added'); added = Array.isArray(added) ? added.map(upgrade).filter(valid) : [];
const recordOf = id => added.find(a => a.id === id), hung = () => ['picture', ...added.filter(a => a.kind === 'wall').map(a => a.id)], isWall = id => hung().includes(id);
function enroll(a) { NAMES[a.id] = a.name; if (a.kind !== 'wall') { const at = Array.isArray(a.at) && a.at.length === 3 && a.at.every(Number.isFinite) ? a.at : [W / 2, L * .7, 0]; A.enlist(a.id, { size: a.size.slice(0, 2), home: at, flat: a.kind !== 'floor' }); } }
added.forEach(enroll);
{ // migrate layouts saved by an earlier schema so nothing jumps
  const had = k => { try { return localStorage.getItem(KEY + k) !== null; } catch { return false; } };
  if (had('layout') && !had('v')) {
    store.set('layout', fromOld(store.obj('layout'), ownSizes));
    const l = store.obj('plans').list;
    if (Array.isArray(l)) store.set('plans', { list: l.filter(p => isObj(p) && isObj(p.mine)).map(p => ({ ...p, mine: fromOld(p.mine, ownSizes) })) });
  }
  store.set('v', 3);
}
const restored = restore(store.obj('layout'), hung()), out = id => !!mine.away?.includes(id); let mine = restored.mine;

const tabs = $$('[role=tab]');
const openTab = b => tabs.forEach(x => { const on = x === b; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
tabs.forEach((b, i) => { b.onclick = () => openTab(b); b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; openTab(n); n.focus(); } }; });

/* ---------- real sizes ---------- */
const sizeField = (id, i, name) => {
  const [a, b] = limit(id, i), v = ownSizes[id]?.[i], n = m => String(+(m * 100).toFixed(1));
  const inp = el('input'); inp.type = 'number'; inp.inputMode = 'decimal'; inp.step = 'any'; inp.autocomplete = 'off';
  inp.min = n(a); inp.max = n(b); inp.dataset.id = id; inp.dataset.i = String(i);
  inp.placeholder = n(GUESS[id][i]); inp.value = v ? n(v) : '';
  inp.setAttribute('aria-label', `${name} in centimetres, my guess is ${n(GUESS[id][i])}`);
  return inp;
};
$('#roomsizes').replaceChildren(...[['room', 0, 'Width, left wall to right wall'], ['room', 1, 'Length, window to door'], ['room', 2, 'Height'], ['column', 0, 'Corner column, how far it sticks out'], ['column', 1, 'Corner column, how long it is']].map(([id, i, name]) => {
  const tr = el('tr'), th = el('th', '', name), td = el('td'); th.scope = 'row'; td.append(sizeField(id, i, name)); tr.append(th, td); return tr;
}));
const ORDER = id => lengthwise(id) ? [1, 0, 2] : [0, 1, 2]; // L, W, H as places in the stored size
$('#piecesizes').replaceChildren(...Object.keys(BASE).map(id => {
  const tr = el('tr'), th = el('th', '', NAMES[id]); th.scope = 'row'; tr.append(th);
  ORDER(id).forEach((i, k) => { const td = el('td'); if (GUESS[id][i]) td.append(sizeField(id, i, `${NAMES[id]} ${['length', 'width', 'height'][k]}`)); tr.append(td); });
  return tr;
}));
const madeRoom = [...fitted.shifted.filter(m => !restored.mine[m.id]), ...restored.shifted];
function fitReport(mine, went) { // does the layout on screen fit the real sizes, and what had to move for it
  if (!measured && !resized) return;
  const here = A.SOLID.filter(id => !out(id)), s = Object.fromEntries(here.map(id => [id, mine[id] || LAYOUT[id].home])), stuck = here.filter(id => !fits(id, s[id], s)), name = id => NAMES[id], bad = [...new Set(A.warnings(s).map(w => w.text))];
  const nodes = [];
  if (stuck.length) nodes.push(el('p', 'warn', `No free place for: ${stuck.map(name).join(', ')}. It overlaps something now. Move or turn other pieces to make room.`));
  else { const p = el('p'); p.append(el('b', '', bad.length ? 'Every piece has a place, but check this:' : 'Everything fits.')); nodes.push(p); }
  for (const w of bad) nodes.push(el('p', 'warn', w));
  if (went.length) nodes.push(el('p', '', `Moved to make room: ${went.map(m => `${name(m.id)} (${m.by < 1 ? Math.round(m.by * 100) + ' cm' : m.by.toFixed(1) + ' m'})`).join(', ')}.`));
  $('#fit').replaceChildren(...nodes);
}
$('#sizes').addEventListener('submit', e => {
  e.preventDefault(); const typed = {};
  for (const f of $$('#sizes input')) if (f.value !== '') (typed[f.dataset.id] ||= [])[f.dataset.i] = f.valueAsNumber / 100;
  const next = clean(typed), to = full(next), layout = store.obj('layout'), pr = store.obj('plans'), plansList = Array.isArray(pr.list) ? pr.list : [], plans = { list: plansList };
  for (const l of [layout, ...plansList.filter(p => isObj(p) && isObj(p.mine)).map(p => p.mine)]) for (const id in LAYOUT) if (l[id]) l[id] = moved(l[id], SIZE[id] || LAYOUT[id].size, to[id] || LAYOUT[id].size, SIZE.room, to.room); // your own places keep their distance to the wall too
  if (!store.set('sizes', next) || !store.set('layout', layout) || !store.set('plans', plans) || !store.set('resized', { now: true })) { $('#fit').replaceChildren(el('p', 'warn', 'Your browser could not save these sizes. Free up storage or open the file in Chrome or Edge outside a private window.')); $('#fit').focus(); return; }
  location.reload(); // shortcut: the room is rebuilt from scratch, change to a live rebuild if the short flash annoys
});
const resized = !!store.obj('resized').now; store.set('resized', {});
fitReport(restored.mine, madeRoom);
if (resized) { openTab($('#t4')); $('#fit').focus({ preventScroll: true }); $('#fit').scrollIntoView({ block: 'nearest' }); }
if (renderer) start();

function start() {
renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .05, 60);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
const controls = new OrbitControls(camera, canvas); controls.enableDamping = !still; controls.dampingFactor = .09;

/* ---------- room shell ---------- */
const walls = {}, wall = n => (walls[n] ||= { shell: new THREE.Group(), extra: [] });
const plaster = T.plasterBump(), wallMat = () => mat('#f4f2ec', { bumpMap: plaster, bumpScale: 1.1, roughness: .95 }), skirt = mat('#a9713d', { roughness: .6 });
for (const n of ['N', 'E', 'S', 'W', 'top']) scene.add(wall(n).shell);
box(scene, W + .2, .1, L + .35, mat('#8b6a49'), W / 2, -.102, L / 2 - .075, .01).castShadow = false;
{ const f = mesh(scene, new THREE.PlaneGeometry(W, L), mat('#fff', { map: T.floorTex(), roughness: .48 }), W / 2, 0, L / 2); f.rotation.x = -Math.PI / 2; f.castShadow = false; }
{ // window wall: dark charcoal 3-pane studio casement window
  const g = wall('N').shell, s = new THREE.Shape([[-.1, 0], [W + .1, 0], [W + .1, H], [-.1, H]].map(p => new THREE.Vector2(...p)));
  s.holes.push(new THREE.Path([[wx1, wy1], [wx1, wy2], [wx2, wy2], [wx2, wy1]].map(p => new THREE.Vector2(...p))));
  const m = wallMat(); m.bumpMap = plaster.clone(); m.bumpMap.repeat.set(1, 1); mesh(g, new THREE.ExtrudeGeometry(s, { depth: .25, bevelEnabled: false }), m, 0, 0, -.25);
  const ww = wx2 - wx1, hh = wy2 - wy1, cx = (wx1 + wx2) / 2, fz = -.2, fm = M.charcoal;
  for (const [w, h, x, y] of [[ww, .06, cx, wy1], [ww, .06, cx, wy2 - .06], [.06, hh, wx1 + .03, wy1], [.06, hh, wx2 - .03, wy1], [.05, hh, wx1 + ww / 3, wy1], [.05, hh, wx1 + ww * 2 / 3, wy1]]) box(g, w, h, .06, fm, x, y, fz, .005);
  for (const k of [-1 / 6, 1 / 6]) box(g, .016, .1, .025, M.brass, cx + k * ww, Math.min(1.42, wy2 - .2), fz + .055);
  box(g, ww + .12, .035, .30, M.oak, cx, wy1 - .035, -.08, .006);
  const radX1 = Math.max(wx1, RADIATOR.x1), radX2 = Math.min(wx2, Math.max(radX1 + .2, RADIATOR.x2)), radW = radX2 - radX1, radCx = (radX1 + radX2) / 2, fins = Math.max(12, Math.floor(radW / .0385));
  for (let i = 0; i < fins; i++) box(g, .031, .56, .065, M.cream, radX1 + i * (radW / fins), .15, RADIATOR.w / 2, .012);
  box(g, radW, .02, RADIATOR.w, M.cream, radCx, .71, RADIATOR.w / 2);
  const rod = cyl(g, .012, .012, Math.min(W, ww + .76), M.charcoal, cx, 0, .09), rodY = Math.min(2.50, H - .08); rod.rotation.z = Math.PI / 2; rod.position.y = rodY;
  for (const x of [Math.max(.16, wx1 - .14), Math.min(W - .16, wx2 + .14)]) wavy(g, .28, rodY - .05, M.linen, x, .05, .1, 5, .034);
  box(g, W, .08, .014, skirt, W / 2, 0, .007, .003);
}
const sky = new THREE.Mesh(new THREE.PlaneGeometry(wx2 - wx1, wy2 - wy1), new THREE.MeshBasicMaterial({ toneMapped: false }));
sky.position.set((wx1 + wx2) / 2, (wy1 + wy2) / 2, -.235); wall('N').shell.add(sky);
const skies = {}, setSky = m => { sky.material.map = skies[m] ||= T.skyTex(m); sky.material.needsUpdate = true; };
{ // left wall with SW structural corner column
  const g = wall('W').shell; box(g, .1, H, L, wallMat(), -.05, 0, L / 2, 0);
  box(g, PILLAR.x2 - PILLAR.x1, H, PILLAR.z2 - PILLAR.z1, wallMat(), (PILLAR.x1 + PILLAR.x2) / 2, 0, (PILLAR.z1 + PILLAR.z2) / 2, 0);
  box(g, .014, .08, PILLAR.z1, skirt, .007, 0, PILLAR.z1 / 2, .003); box(g, .02, .07, .07, M.white, .008, .42, 1.0, 0);
}
{ // right wall with painted accent wall band
  const g = wall('E').shell; box(g, .1, H, L, wallMat(), W + .05, 0, L / 2, 0); box(g, .014, .08, L, skirt, W - .007, 0, L / 2, .003);
}
const bandMat = mat('#24505e', { bumpMap: plaster, bumpScale: .8, roughness: .9 }), band = box(wall('E').shell, .004, 1.24, L, bandMat, W - .003, .08, L / 2, 0); band.castShadow = false;
{ // south wall with SE warm-oak entry door
  const g = wall('S').shell, dx = (DOOR.x1 + DOOR.x2) / 2, z = L - .012; box(g, W, H, .1, wallMat(), W / 2, 0, L + .05, 0);
  box(g, .98, DOOR.h + .06, .022, M.oak, dx, 0, z, .004); box(g, .86, DOOR.h, .03, M.oak, dx, .005, z - .008, .004);
  box(g, .72, .82, .012, M.birch, dx, 1.08, z - .022, .004); box(g, .72, .74, .012, M.birch, dx, .18, z - .022, .004);
  box(g, .04, .18, .012, M.charcoal, DOOR.x1 + .08, .96, z - .028); box(g, .12, .018, .02, M.charcoal, DOOR.x1 + .125, 1.05, z - .055);
  box(g, .08, .08, .012, M.white, DOOR.x1 - .20, 1.08, L - .006); box(g, Math.max(.05, DOOR.x1 - .09 - PILLAR.x2), .08, .014, skirt, (PILLAR.x2 + DOOR.x1 - .09) / 2, 0, L - .007, .003);
}
box(wall('top').shell, W + .2, .05, L + .35, mat('#fff', { map: T.ceilTex(), roughness: .6 }), W / 2, H, L / 2 - .075, 0).receiveShadow = false;
// Each shell owns its materials, so a wall can turn invisible while still casting its shadow.
for (const w of Object.values(walls)) {
  const seen = new Map();
  w.shell.traverse(o => { if (o.isMesh) o.material = seen.get(o.material) || seen.set(o.material, o === sky || o === band ? o.material : o.material.clone()).get(o.material); });
  w.mats = [...new Set(seen.values())];
}
const ghost = (n, hide) => { const w = walls[n]; if (w.hidden === hide) return; w.hidden = hide; w.mats.forEach(m => { m.colorWrite = m.depthWrite = !hide; }); w.extra.forEach(o => { o.visible = !hide; }); };

/* ---------- movable pieces ---------- */
const paper = () => mat('#f6f1df', { roughness: 1, side: 2, emissive: '#ffd9a0', emissiveIntensity: 0 });
const shades = { pendant: paper(), lamp: paper() }, bulbMat = mat('#fff', { emissive: '#fff0da', emissiveIntensity: 3 });
const shared = new Set([...Object.values(shades), bulbMat]); // the light switch changes these, so never clone or tint them
const RIDES = { lamp: 'corner', suitcases: 'white' }; // these stand on a piece and go where it goes
const items = {}, picks = [], blobMap = T.blobTex();
const KEEP = { sideboard: ['turntable', 'plant'], desk: ['mon', 'kb', 'mug'] }; // things standing on a piece keep their own shape when it is stretched
function stretch(id, g) {
  const s = [0, 2, 1].map(i => GUESS[id][i] ? SIZE[id][i] / GUESS[id][i] : 1); g.userData.base = new THREE.Vector3(...s);
  for (const n of KEEP[id] || []) { const o = g.userData[n]; o.userData.base = new THREE.Vector3(...s.map(v => 1 / v)); o.scale.copy(o.userData.base); }
  return g;
}
function add(id, group, spec = {}) {
  const seen = new Map(), own = m => shared.has(m) ? m : seen.get(m) || seen.set(m, m.clone()).get(m);
  group.traverse(o => { if (!o.isMesh) return; o.userData.item = id; o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material); });
  const it = items[id] = { id, group, mats: [...seen.values()], ...spec };
  if (it.size && !it.flat) { // soft contact shadow
    const b = new THREE.Mesh(new THREE.PlaneGeometry(it.size[0] * 1.5, it.size[1] * 1.5), new THREE.MeshBasicMaterial({ map: blobMap, transparent: true, depthWrite: false }));
    b.rotation.x = -Math.PI / 2; it.blob = new THREE.Group(); it.blob.add(b); scene.add(it.blob);
  }
  scene.add(group); picks.push(group); return it;
}
for (const id in BASE) add(id, stretch(id, id === 'mat' ? P.matFlat(1.2) : P[id]()), LAYOUT[id]);
const topOf = id => SIZE[id][2], ride = (on, p) => A.carry(BASE[on].home, LAYOUT[on].home, [...p, topOf(on)]);
add('suitcases', P.suitcases(), { home: ride('white', [BASE.white.home[0], BASE.white.home[1], BASE.white.home[2]]) }); add('lamp', P.lamp(shades.lamp), { home: ride('corner', [BASE.corner.home[0], BASE.corner.home[1], BASE.corner.home[2]]) });
const pic = add('picture', P.picture());
{ const g = new THREE.Group(); g.position.set(W / 2, 0, L / 2); cyl(g, .055, .055, .04, M.brass, 0, H - .04); cyl(g, .004, .004, .44, M.charcoal, 0, H - .44);
  const dome = mesh(g, new THREE.SphereGeometry(.26, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat('#6a7f6d', { roughness: .55, side: 2 }), 0, H - .62, 0); dome.castShadow = false;
  mesh(g, new THREE.SphereGeometry(.07, 16, 12), shades.pendant, 0, H - .58, 0).castShadow = false; add('pendant', g); }
{ const g = new THREE.Group(); g.position.set(.85, 0, .42); cyl(g, .003, .003, .42, M.brass, 0, H - .42); cyl(g, .022, .022, .05, M.brass, 0, H - .46); mesh(g, new THREE.SphereGeometry(.04, 16, 12), bulbMat, 0, H - .50, 0).castShadow = false; add('swag', g); }

/* ---------- lights ---------- */
const sun = new THREE.DirectionalLight('#fff', 3); sun.target.position.set(W / 2 + .25, 0, L / 2 - .25); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
const reach = Math.max(4, Math.hypot(W, L) * .68); Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 16 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 3; scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight('#fff', '#b98f66', 1), fill = new THREE.DirectionalLight('#eaf2f5', .6); fill.position.set(.8, 6, 7); scene.add(hemi, fill);
const bulb = (x, y, z) => { const p = new THREE.PointLight('#fff', 0, 9, 2); p.position.set(x, y, z); scene.add(p); return p; };
const Lp = bulb(W / 2, H - .66, L / 2), Ls = bulb(.85, H - .58, .42), Lb = bulb(0, 1, 0); for (const l of [Lp, Ls, Lb]) l.color.set('#ffe2bd'); for (const m of Object.values(shades)) m.emissive.set('#ffe2bd');
Lp.shadow.mapSize.set(1024, 1024); Lp.shadow.bias = -.002; Lp.shadow.normalBias = .03; Lp.shadow.radius = 4;
const MODES = {
  day: { sun: 4.4, sunC: '#fff0d8', sunP: [.7, 4.4, -4.6], hemi: 1, fill: .45, ambient: .4, lamp: 0, expo: 1.02 },
  evening: { sun: 2.6, sunC: '#ff9d5c', sunP: [-.6, 2.6, -5], hemi: .42, fill: .16, ambient: .18, lamp: .55, expo: 1 },
  night: { sun: .12, sunC: '#7f9fd0', sunP: [.7, 4.4, -4.6], hemi: .2, fill: .07, ambient: .1, lamp: 1, expo: 1.12 },
};
const SCHEMES = { own: ownColour, petrol: '#24505e', olive: '#6f7d57', none: null };

/* ---------- put every piece where it belongs ---------- */
function place(it) {
  const [x, z, r, y = 0] = it.at; it.group.position.set(x, y, z); it.group.rotation.y = r * Math.PI / 180;
  if (it.blob) { it.blob.position.set(x, .016, z); it.blob.rotation.y = it.group.rotation.y; it.blob.children[0].material.opacity = .5 * Math.max(0, 1 - y * 1.6); }
}
const PIC = ['E', 1.15, 1.68]; let picAt = PIC;
const onWall = ([n, u, y], off = .017) => n === 'W' ? [off, y, u, 90] : n === 'E' ? [W - off, y, u, 270] : [u, y, L - off, 180];
function hang(it, p, off) { const q = onWall(p, off); it.wall = p[0]; it.group.position.set(q[0], q[1], q[2]); it.group.rotation.y = q[3] * Math.PI / 180; }
function settleAll() {
  for (const it of Object.values(items)) {
    if (it.at) place(it); if (it.group.userData.base) it.group.scale.copy(it.group.userData.base);
    it.group.visible = it.shown = !out(RIDES[it.id] || it.id); if (it.blob) it.blob.visible = it.shown;
  }
  hang(pic, picAt); Lb.position.copy(items.lamp.group.position).add(new THREE.Vector3(.02, .26, 0)); Lb.visible = items.lamp.shown;
  outline(); refresh();
}
function applyMode() {
  const m = MODES[mode]; sun.intensity = m.sun; sun.color.set(m.sunC); sun.position.set(...m.sunP); hemi.intensity = m.hemi; fill.intensity = m.fill; scene.environmentIntensity = m.ambient; renderer.toneMappingExposure = m.expo;
  Lp.intensity = 9 * m.lamp; Ls.intensity = 4.2 * m.lamp; Lb.intensity = 1.5 * m.lamp; Lp.castShadow = m.lamp > 0;
  shades.pendant.emissiveIntensity = m.lamp; shades.lamp.emissiveIntensity = .9 * m.lamp; bulbMat.emissiveIntensity = m.lamp ? 3 : 0;
  setSky(mode); document.documentElement.dataset.mode = mode; refresh();
}
function applyScheme() { const c = SCHEMES[scheme]; if (c) bandMat.color.set(c); band.visible = !!c; refresh(); }

/* ---------- selection ---------- */
let sel = null, hov = null, moving = false, past = []; const keys = new Set(), trace = new THREE.Group(); scene.add(trace);
const frameM = new THREE.MeshBasicMaterial({ color: '#f0a92e' });
function frameAt([w, d], [x, z, a = 0], y = .022) { // a bright frame on the floor, so the piece keeps its own colours
  const g = new THREE.Group(), e = .02; for (const [bw, bd, bx, bz] of [[w + e * 4, e, 0, d / 2 + e * 1.5], [w + e * 4, e, 0, -d / 2 - e * 1.5], [e, d + e * 2, w / 2 + e * 1.5, 0], [e, d + e * 2, -w / 2 - e * 1.5, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, .006, bd), frameM); m.position.set(bx, 0, bz); g.add(m); }
  g.position.set(x, y, z); g.rotation.y = a * Math.PI / 180; return g;
}
const rulerM = new THREE.MeshBasicMaterial({ color: '#12323d', depthTest: false }), rulers = [];
function measureLines() { // while you move a piece: the free space on its four sides
  for (const r of rulers.splice(0)) r.e.remove(); if (!moving || !A.SOLID.includes(sel) || out(sel)) return;
  for (const { from: [x, z], to: [u, v], d } of gaps(sel, spots())) {
    if (d < .01) continue; const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(u - x) + .014, .004, Math.abs(v - z) + .014), rulerM), e = document.createElement('span'); m.position.set((x + u) / 2, .04, (z + v) / 2); m.renderOrder = 8; trace.add(m);
    e.textContent = cm(d); $('#gaps').append(e); rulers.push({ e, pos: () => m.position });
  }
}
function outline() {
  trace.traverse(l => l.geometry?.dispose()); trace.clear(); measureLines();
  const it = items[sel]; if (it?.size && it.group.visible) trace.add(frameAt(it.size, it.at, .022 + (it.at[3] || 0)));
}
function tint() { for (const it of Object.values(items)) { const a = it.id === sel ? (moving || it.size ? 0 : .12) : it.id === hov ? .04 : 0; for (const m of it.mats) { m.emissive.set(a ? '#f0a92e' : '#000'); m.emissiveIntensity = a; } } dirty(); }
function select(id) { sel = id === sel ? null : id; tint(); outline(); renderCard(); $$('.pieces button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === sel)); }
const TOOLS = { left: ['Turn left', 'M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-3'], right: ['Turn right', 'm16 5 4 4-4 4M20 9H10a5.5 5.5 0 0 0 0 11h3'], back: ['Put it back in the default layout', 'M4 11 12 4l8 7M6 10v10h12V10'], edit: ['Change size or picture', 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4'], away: ['Take it out of the room', 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13'] };
function renderCard() {
  const c = $('#card'), own = sel && recordOf(sel); c.hidden = !sel || moving; c.replaceChildren(); $('#bar').replaceChildren();
  if (moving) {
    const acts = sel && canMove(sel) ? [...(isWall(sel) ? [] : ['left', 'right']), ...(own ? ['edit'] : sel === 'sofa' ? [] : ['back']), 'away'] : [];
    const what = el('div', 'what');
    if (acts.length) { const m = el('div'); m.id = 'meas'; what.append(el('b', '', NAMES[sel]), m); }
    else what.append(el('b', '', 'Drag a piece to move it'), el('p', '', 'Drag the empty floor to look around.'));
    $('#bar').append(what, ...acts.map(a => toolBtn(a, ...TOOLS[a])));
    return measure();
  }
  if (!sel) return;
  const close = el('button', 'x'); close.setAttribute('aria-label', 'Close');
  const xSvg = svgEl('svg', { viewBox: '0 0 24 24', width: 18, height: 18, 'aria-hidden': 'true' });
  xSvg.append(svgEl('path', { d: 'M6 6l12 12M18 6L6 18', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' })); close.append(xSvg);
  const nodes = [close, el('h2', '', NAMES[sel])];
  if (out(sel)) nodes.push(el('p', '', 'This is not in the room now. You find it under My room.'));
  else { const m = el('div'); m.id = 'meas'; nodes.push(m); }
  if (own) nodes.push(el('p', 'moved', `${sizeText(own.size, own.type)}${own.price ? `, €${own.price}` : ''}`));
  else if (SIZE[sel]) nodes.push(el('p', 'moved', sizeText(SIZE[sel], sel)));
  if (own?.photos.length) {
    const shotsDiv = el('div', 'shots');
    own.photos.forEach((p, i) => { const src = safeDataImg(p.img); if (!src) return; const img = el('img'); img.src = src; img.alt = `Photo ${i + 1}, ${SIDES[p.side].toLowerCase()}`; shotsDiv.append(img); });
    if (shotsDiv.childNodes.length) nodes.push(shotsDiv);
  }
  const row = el('div', 'row');
  if (canMove(keyOf(sel)) && !out(keyOf(sel))) {
    const mv = el('button', 'btn', 'Move it'); mv.dataset.act = 'move'; row.append(mv);
    if (!(sel in RIDES)) { const aw = el('button', 'btn', 'Take it out'); aw.dataset.act = 'away'; row.append(aw); }
  }
  if (own) {
    const ed = el('button', 'btn', 'Change it'); ed.dataset.act = 'edit'; row.append(ed);
    if (own.link && httpUrl(own.link)) { const lk = el('a', 'btn', 'Shop page'); lk.href = own.link; lk.target = '_blank'; lk.rel = 'noopener noreferrer'; row.append(lk); }
  }
  nodes.push(row); c.replaceChildren(...nodes);
  measure();
}
function closeCard() { const b = $$('.pieces button').find(x => x.dataset.id === sel); select(sel); b?.focus({ preventScroll: true }); if (innerWidth < 900 && VIEWS[view].fit) goto(view); }
for (const box of [$('#card'), $('#bar')]) box.addEventListener('click', e => {
  if (e.target.closest('.x')) return closeCard();
  const act = e.target.closest('[data-act]')?.dataset.act, key = sel;
  if (act === 'edit') openMake(recordOf(sel)); else if (act === 'move') { setMoving(true); $('#move').focus({ preventScroll: true }); } else if (act === 'away') putAway(key);
  else if (act === 'back') { remember(); delete mine[key]; if (key !== 'picture' && !A.isFree(key, LAYOUT[key].home, spots())) { mine = JSON.parse(past.pop()); tell('Something stands on that place now. Move the other piece first.'); } else commit(); }
  else if (act) { turn(key, act === 'left' ? 1 : -1); $(`#bar [data-act=${act}]`)?.focus(); }
});
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
const aim = e => { const r = canvas.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ptr, camera); };
const hitAt = e => { aim(e); return ray.intersectObjects(picks, true).find(h => shown(h.object)); }, pick = e => hitAt(e)?.object.userData.item || null;
let down = null, queued = 0;
canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
const watching = () => stage.classList.contains('inside') && !moving; // while you walk, a click must not open a card
canvas.addEventListener('pointerup', e => { if (!watching() && down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { const id = pick(e); if (id ? id !== sel : sel) select(id || sel); } down = null; });
canvas.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch' || queued || watching()) return; queued = requestAnimationFrame(() => { queued = 0; const id = pick(e); if (id !== hov) { hov = id; canvas.style.cursor = !id ? '' : moving && canMove(keyOf(id)) ? 'move' : 'pointer'; tint(); } }); });
canvas.addEventListener('dblclick', e => { const id = !moving && pick(e); if (!id || !canMove(keyOf(id))) return; if (sel !== id) select(id); setMoving(true); }); // also while you walk
canvas.addEventListener('pointerleave', () => { if (hov) { hov = null; tint(); } });

/* ---------- views ---------- */
const V = (...a) => new THREE.Vector3(...a), dock = $('.dock');
const corners = (x1, x2, y1, y2, z1, z2) => [x1, x2].flatMap(x => [y1, y2].flatMap(y => [z1, z2].map(z => V(x, y, z))));
const ROOMBOX = corners(-.1, W + .1, -.1, H, -.25, L + .1), PLANBOX = [...corners(-.1, W + .1, 0, H, -.25, L + .1), ...corners(-.6, W + .1, 0, 0, -.4, L + .5)];
const VIEWS = {
  room: { p: V(-6.4, 6.6, 9.4), c: V(2.1, .8, 2.4), fov: 30, fit: 1 }, other: { p: V(9.2, 8.2, 8.8), c: V(2.0, .8, 2.4), fov: 30, fit: 1 },
  plan: { p: V(W / 2, 13, L / 2 + .012), c: V(W / 2, 0, L / 2), fov: 26, fit: 2 },
  door: { p: V((DOOR.x1 + DOOR.x2) / 2, 1.58, L - .32), c: V(1.8, 1.0, 1.1), fov: 68 }, bed: { p: V(3.15, 1.15, 1.15), c: V(1.2, 1.0, 2.2), fov: 70 }, desk: { p: V(1.55, 1.48, 1.10), c: V(0.35, 0.9, 0.95), fov: 66 }, window: { p: V((wx1 + wx2) / 2, 1.58, .35), c: V(2.2, .95, 3.6), fov: 70 },
};
let view = 'room', tween = null, edge = 0, lastX = null, lastY = 0, held = false; // held: F keeps the view still, so the mouse can reach the buttons
function pose(name) {
  const v = VIEWS[name], a = camera.aspect, p = v.p.clone(), c = v.c.clone(), host = { bed: 'bed', desk: 'desk' }[name]; let fov = v.fov;
  if (host) for (const q of [p, c]) { const [x, z] = A.carry(OLD[host], items[host].at, [q.x, q.z]); q.x = x; q.z = z; } // these two follow the furniture
  if (!v.fit && name !== 'bed') [p.x, p.z] = A.standAt([p.x, p.z], solids());
  const dir = p.clone().sub(c).normalize();
  const w = stage.clientWidth, h = stage.clientHeight, small = innerWidth < 900, box = stage.getBoundingClientRect(), low = box.bottom - (small && sel && !moving ? $('#card') : dock).getBoundingClientRect().top; let sx = 0, sy = low / 2;
  const top = w < 700 ? 64 : 0; // on a narrow screen the buttons at the top get their own strip
  if (v.fit) { // step back until every corner of the room fits in the free area above the controls, then centre it there
    const cam = new THREE.PerspectiveCamera(fov, a, .05, 90), pts = v.fit === 2 ? PLANBOX : ROOMBOX; let lo = 3, hi = 70, b;
    for (let i = 0; i < 24; i++) {
      const d = (lo + hi) / 2; cam.position.copy(v.c).addScaledVector(dir, d); cam.lookAt(v.c); cam.updateMatrixWorld(); b = new THREE.Box2();
      for (const q of pts) { const n = q.clone().project(cam); b.expandByPoint(new THREE.Vector2(n.x * w / 2, -n.y * h / 2)); }
      if (b.max.x - b.min.x > w - 40 || b.max.y - b.min.y > h - low - top - (top ? 16 : 40)) lo = d; else hi = d;
    }
    p.copy(cam.position); sx = (b.min.x + b.max.x) / 2; sy = (b.min.y + b.max.y + low - top) / 2;
  } else if (a < 1) fov = Math.min(86, fov + 14);
  return { p, c: v.fit ? v.c.clone() : p.clone().addScaledVector(dir, -.12), fov, sx, sy, inside: !v.fit, plan: v.fit === 2 };
}
let at = { sx: 0, sy: 0 };
const apply = b => { at = b; camera.position.copy(b.p); controls.target.copy(b.c); camera.fov = b.fov; const w = stage.clientWidth, h = stage.clientHeight; camera.setViewOffset(w, h, b.sx, b.sy, w, h); camera.lookAt(b.c); };
const slim = v => { stage.classList.toggle('slim', v); $('#more').setAttribute('aria-expanded', !v); }, touch = matchMedia('(pointer: coarse)').matches;
function goto(name, instant) {
  const i = !VIEWS[name].fit; view = name;
  if (i !== stage.classList.contains('inside')) { slim(i || moving); stage.classList.remove('typed'); if (i) { hov = null; if (sel && !moving) select(sel); if (!moving) tell(touch ? 'Hold the arrows to walk. Drag to look around.' : 'Move the mouse to look around, walk with the arrow keys or WASD. F holds the view still.'); } }
  stage.classList.toggle('inside', i); $('#inside').setAttribute('aria-pressed', i); keys.clear(); const b = pose(name);
  Object.assign(controls, { enableRotate: !b.plan, enableZoom: !i, enablePan: false, minDistance: i ? .01 : 3, maxDistance: i ? 1 : 40, maxPolarAngle: Math.PI * (i ? .92 : .49), rotateSpeed: i ? -.35 : .7 }); // inside a room, dragging turns your head
  edge = 0; lastX = null; held = false; canvas.style.cursor = i && !moving ? 'default' : ''; $$('[data-view]').forEach(x => x.setAttribute('aria-pressed', x.dataset.view === name)); labels.classList.toggle('plan', b.plan); planLines.visible = b.plan;
  if (instant || still) { apply(b); tween = null; } else tween = { from: { p: camera.position.clone(), c: controls.target.clone(), fov: camera.fov, sx: at.sx, sy: at.sy }, to: b, s: performance.now(), d: 1300 };
  controls.enabled = !tween; dirty();
}

/* ---------- plan labels ---------- */
const planLines = new THREE.Group(), inkM = new THREE.LineBasicMaterial({ color: '#0f2f3a', depthTest: false }), tags = []; scene.add(planLines);
const pline = pts => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map(p => V(p[0], .05, p[1]))), inkM); l.renderOrder = 9; planLines.add(l); };
const tag = (txt, pos, cls, on) => { const e = document.createElement('span'); e.textContent = txt; e.className = cls; labels.append(e); tags.push({ e, pos, on }); };
const dim = (a, b, txt) => { const dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz), ux = -dz / n * .07, uz = dx / n * .07; pline([a, b]); for (const p of [a, b]) pline([[p[0] - ux, p[1] - uz], [p[0] + ux, p[1] + uz]]); tag(txt, () => V((a[0] + b[0]) / 2, .05, (a[1] + b[1]) / 2), 'dim'); };
const meters = (id, i) => ownSizes[id]?.[i] ? `${SIZE[id][i].toFixed(2)} m` : `about ${SIZE[id][i].toFixed(1)} m`;
dim([0, L + .38], [W, L + .38], meters('room', 0)); dim([-.38, 0], [-.38, L], meters('room', 1));
{ const r = DOOR.x2 - DOOR.x1; pline([...Array.from({ length: 25 }, (_, i) => { const a = i / 24 * Math.PI / 2; return [DOOR.x2 - Math.cos(a) * r, L - Math.sin(a) * r]; }), [DOOR.x2, L]]); }
tag('Door', () => V((DOOR.x1 + DOOR.x2) / 2, .05, L - .32), 'dim'); tag('Window', () => V((wx1 + wx2) / 2, .05, -.3), 'dim');
const SHORT = { bed: 'Bed', desk: 'Desk', sideboard: 'Credenza', wardrobe: 'Oak closet', tall: 'Bookcase', bedside: 'Bedside', white: 'Wardrobe', fridge: 'Fridge', hamper: 'Basket', rug: 'Rug', rail: 'Coat rack', corner: 'Side table', sofa: 'Loveseat', mat: 'Runner' };
for (const id in SHORT) tag(SHORT[id], () => { const p = items[id].group.position.clone(); return id === 'rug' ? p.add(V(0, .02, .45)) : p.setY(.9).add(V(0, 0, id === 'fridge' ? -.42 : 0)); }, 'name', () => items[id].group.visible);
const myTags = () => { for (let i = tags.length; i--;) if (tags[i].mine) { tags[i].e.remove(); tags.splice(i, 1); } for (const a of added) if (a.kind !== 'wall') { tag(a.name, () => items[a.id].group.position.clone().setY(1), 'name', () => items[a.id].shown); tags.at(-1).mine = true; } };


/* ---------- render only when something changed ---------- */
let need = 2, last = 0; const vv = V();
function dirty() { need = 2; }
function refresh() { renderer.shadowMap.needsUpdate = true; dirty(); }
function size() {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  const b = pose(view); if (tween) tween.to = b; else apply(b.inside ? { ...b, p: camera.position.clone(), c: controls.target.clone() } : b); dirty(); // inside, a resize must not send you back to the start
}
controls.addEventListener('change', dirty);
function frame(now) {
  requestAnimationFrame(frame);
  if (tween) { const k = clamp01((now - tween.s) / tween.d), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, { from: a, to: b } = tween; apply({ p: V().lerpVectors(a.p, b.p, e), c: V().lerpVectors(a.c, b.c, e), fov: mix(a.fov, b.fov, e), sx: mix(a.sx, b.sx, e), sy: mix(a.sy, b.sy, e) }); if (k >= 1) { tween = null; controls.enabled = true; } dirty(); } else { if (edge && watching()) look(edge * 1.9 * Math.min(.05, (now - last) / 1000), 0); if (keys.size && stage.classList.contains('inside')) stroll(Math.min(.05, (now - last) / 1000)); controls.update(); } last = now;
  if (need <= 0) return; need--;
  const c = camera.position, o = .02; ghost('N', c.z < -o); ghost('S', c.z > L + o); ghost('W', c.x < -o); ghost('E', c.x > W + o); ghost('top', c.y > H); for (const id of hung()) items[id].group.visible = items[id].shown && !walls[items[id].wall].hidden;
  items.pendant.group.visible = items.swag.group.visible = view !== 'plan';
  renderer.render(scene, camera);
  { const w = stage.clientWidth, h = stage.clientHeight; for (const g of view === 'plan' ? [...tags, ...rulers] : rulers) { g.e.hidden = !!g.on && !g.on(); if (g.e.hidden) continue; vv.copy(g.pos()).project(camera); g.e.hidden = vv.z > 1; g.e.style.transform = `translate(-50%,-50%) translate(${(vv.x + 1) / 2 * w}px,${(1 - vv.y) / 2 * h}px)`; } }
}

/* ---------- controls ---------- */
$$('[data-view]').forEach(b => { b.onclick = () => goto(b.dataset.view); });
$$('input[name=mode]').forEach(i => i.addEventListener('change', () => { mode = i.value; applyMode(); warnLook(); }));
$$('input[name=scheme]').forEach(i => i.addEventListener('change', () => { scheme = i.value; applyScheme(); warnLook(); if (view !== 'room') goto('room'); }));
$('#owncolor').addEventListener('input', e => { SCHEMES.own = e.target.value; const b = $('input[name=scheme][value=own]'); if (!b.checked) b.click(); else { applyScheme(); warnLook(); } });
$('#more').onclick = () => { slim(!stage.classList.contains('slim')); if (VIEWS[view].fit) goto(view); };
$('#full').onclick = () => { const v = document.body.classList.toggle('wide'); $('#full').setAttribute('aria-pressed', v); $('#full').title = v ? 'Show the side panel' : 'Full view'; };
const toStage = () => { if (innerWidth < 900) stage.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); };
$('.pieces').onclick = e => { const id = e.target.dataset.id; if (!id) return; select(id); if (!sel) return; if (isWall(id)) goto(wallAt(id)[0] === 'W' ? 'other' : 'room'); else if (!VIEWS[view].fit) goto('room', false); else if (innerWidth < 900) goto(view); toStage(); };

/* ---------- walking ---------- */
const solids = () => A.SOLID.map(id => items[id]).filter(Boolean).filter(it => it.group.visible).map(it => A.rectOf(it.size, [it.group.position.x, it.group.position.z, it.group.rotation.y * 180 / Math.PI]));
const UP = V(0, 1, 0), MOVES = { KeyW: 'go', KeyS: 'back', KeyA: 'left', KeyD: 'right', ArrowUp: 'go', ArrowDown: 'back', ArrowLeft: 'turnL', ArrowRight: 'turnR' };
function stroll(dt) {
  const on = k => +keys.has(k), look = controls.target.clone().sub(camera.position).applyAxisAngle(UP, (on('turnL') - on('turnR')) * 1.7 * dt), ahead = V(look.x, 0, look.z).normalize(), side = V(-ahead.z, 0, ahead.x);
  const step = ahead.multiplyScalar(on('go') - on('back')).add(side.multiplyScalar(on('right') - on('left'))), p = camera.position;
  if (step.lengthSq()) { step.setLength(1.3 * dt); [p.x, p.z] = A.walk([p.x, p.z], [step.x, step.z], solids()); p.y += (1.6 - p.y) * Math.min(1, dt * 5); $$('#spots button').forEach(b => b.setAttribute('aria-pressed', false)); }
  controls.target.copy(p).add(look); camera.lookAt(controls.target); dirty();
}
// Inside the room your head follows the mouse, no click needed. Near the left and right edge it keeps turning.
function look(yaw, pitch) {
  const d = controls.target.clone().sub(camera.position), n = d.length(), up = Math.min(1.3, Math.max(-1.3, Math.asin(d.y / n) + pitch)), a = Math.atan2(d.x, d.z) - yaw;
  controls.target.copy(camera.position).add(V(Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)).multiplyScalar(n)); camera.lookAt(controls.target); dirty();
}
canvas.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || !watching() || held || e.buttons || tween || e.clientY - canvas.getBoundingClientRect().top < 72 /* the top strip belongs to the buttons */) { edge = 0; lastX = null; return; }
  const b = canvas.getBoundingClientRect(), u = (e.clientX - b.left) / b.width; if (lastX !== null) look((e.clientX - lastX) * .0036, (lastY - e.clientY) * .0026); lastX = e.clientX; lastY = e.clientY;
  edge = u < .12 ? u / .12 - 1 : u > .88 ? (u - .88) / .12 : 0;
});
for (const [o, n] of [[canvas, 'pointerleave'], [window, 'blur']]) o.addEventListener(n, () => { edge = 0; lastX = null; });
$$('#pad button').forEach(b => {
  const k = b.dataset.k, off = () => setTimeout(() => keys.delete(k), 160); // so a quick tap is still a step
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); keys.add(k); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, off);
  b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('click', e => { if (!e.detail) { keys.add(k); setTimeout(off, 250); } }); // Enter or Space takes one step
});
$('#inside').onclick = () => { if (VIEWS[view].fit) goto('door'); };
const calm = () => stage.classList.remove('busy');
addEventListener('blur', () => { keys.clear(); calm(); }); addEventListener('keyup', e => { if (keys.delete(MOVES[e.code]) && !keys.size) calm(); });
{ // the boxes step aside while you drag or look around
  let from = null; addEventListener('pointerdown', e => { from = e.target === canvas ? [e.clientX, e.clientY] : null; }, true);
  addEventListener('pointermove', e => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 5) stage.classList.add('busy'); }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { from = null; calm(); }, true);
}

/* ---------- moving furniture ---------- */
const rideStart = { lamp: items.lamp.home, suitcases: items.suitcases.home };
const floor = () => Object.keys(LAYOUT), canMove = id => isWall(id) || id in LAYOUT, keyOf = id => RIDES[id] || id;
const spots = () => Object.fromEntries(floor().filter(id => !out(id)).map(id => [id, mine[id] || LAYOUT[id].home]));
let hush = 0; function tell(s) { clearTimeout(hush); const h = $('#hint'); h.hidden = !s; h.textContent = s; if (s) hush = setTimeout(() => { h.hidden = true; }, 6000); }
const saveOrWarn = (k, v, msg) => { const ok = store.set(k, v); if (!ok && canSave) tell(msg || 'Browser storage is full — changes may not save. Use “Save a copy” as a backup.'); return ok; };
const warnLook = () => { if (!saveLook() && canSave) tell('Browser storage is full — changes may not save. Use “Save a copy” as a backup.'); };
const forget = id => { past = past.map(s => { const m = JSON.parse(s); delete m[id]; if (Array.isArray(m.away)) m.away = m.away.filter(o => o !== id); return JSON.stringify(m); }); };
// Small things stand on whatever is under them, and travel with it. Nothing stands on the office chair.
const heightOf = id => SIZE[id]?.[2] ?? recordOf(id).size[2];
function hostOf(p, s) { let best = null; for (const id of A.SOLID) if (id !== 'chair' && s[id] && A.under(id, p, s) && (!best || heightOf(id) > heightOf(best))) best = id; return best; }
function ridersOf(id) { const s = spots(); return added.filter(a => a.kind === 'top' && s[a.id] && hostOf(s[a.id], s) === id).map(a => [a.id, s[a.id]]); }
function put(id, q, from = spots()[id], riders = ridersOf(id)) { mine[id] = q; for (const [r, p] of riders) mine[r] = A.inRoom(r, A.carry(from, q, p), 0); }
const wallAt = id => id === 'picture' ? picAt : mine[id] || recordOf(id).at;
function applyMine() {
  const s = spots(); for (const a of added) if (a.kind === 'wall') hang(items[a.id], wallAt(a.id), a.size[1] / 2 + .003);
  for (const id of floor()) { const p = mine[id] || LAYOUT[id].home, kind = recordOf(id)?.kind, host = kind === 'top' && hostOf(p, s); items[id].at = kind === 'top' ? [...p, host ? heightOf(host) + .002 : 0] : kind === 'flat' ? [...p, .002 * added.findIndex(a => a.id === id)] : p; }
  for (const id in rideStart) items[id].at = A.carry(LAYOUT[RIDES[id]].home, items[RIDES[id]].at, rideStart[id]);
  picAt = mine.picture || PIC; settleAll(); measure(); if (!drag) showWays();
}
const remember = () => { past.push(JSON.stringify(mine)); };
function commit() { if (mine.away && !mine.away.length) delete mine.away; saveOrWarn('layout', mine); applyMine(); fitReport(mine, past.length ? [] : madeRoom); renderMine(); $('#undo').disabled = !past.length; $('#undo').hidden = !moving && !past.length; }
function setMoving(v) {
  moving = v; stage.classList.toggle('moving', v); $('#move').setAttribute('aria-pressed', v); $('#move span').textContent = v ? 'Done moving' : 'Move furniture'; $('#undo').hidden = !v && !past.length; tell('');
  if (v && sel) { const k = keyOf(sel); sel = canMove(k) && !out(k) ? k : null; } edge = 0; lastX = null; canvas.style.cursor = '';
  slim(v || stage.classList.contains('inside')); if (!v && sel && stage.classList.contains('inside')) sel = null;
  renderCard(); tint(); outline(); if (VIEWS[view].fit) goto(view);
}
function turn(id, dir) { const q = A.turned(id, spots()[id], dir, spots()); if (!q) return tell('There is no room to turn it here. Pull it into open floor first.'); remember(); put(id, q); commit(); tell(''); }
const cm = v => v < .995 ? Math.round(v * 100) + ' cm' : v.toFixed(2) + ' m', from = (v, name) => v < .015 ? 'against the ' + name : cm(v) + ' from the ' + name;
function measure() { // distances and warnings for the selected piece
  const box = $('#meas'), key = keyOf(sel); if (!box || !sel || out(key)) return; if (!canMove(key)) { box.replaceChildren(el('p', '', 'Fixed to the ceiling.')); return; } let txt, bad = [];
  if (isWall(key)) { const [n, u, y] = wallAt(key); txt = `middle at ${cm(y)} height, on the ${{ W: 'left', E: 'right', S: 'door' }[n]} wall, ${n === 'S' ? cm(u) + ' from the left wall' : cm(u) + ' from the window wall'}`; }
  else { const s = spots(), [x, z] = s[key], [ex, ez] = A.extent(A.rectOf(items[key].size, s[key])), l = x - ex, r = W - x - ex, n = z - ez, d = L - z - ez; txt = (l <= r ? from(l, 'left wall') : from(r, 'right wall')) + ', ' + (n <= d ? from(n, 'window wall') : from(d, 'door wall')); bad = A.warnings(s).filter(w => w.ids.includes(key)); if (!A.isFree(key, s[key], s)) bad.push({ text: 'It overlaps something here.' }); }
  box.replaceChildren(el('p', '', `${txt[0].toUpperCase() + txt.slice(1)}.`), ...[...new Set(bad.map(w => w.text))].map(w => el('p', 'warn', w)));
}
let drag = null; const floorAt = y => ray.ray.intersectPlane(new THREE.Plane(UP, -y), V());
function wallUnder() { // which visible wall is under the pointer, as [wall, distance along it, height]
  let best = null, far = Infinity;
  for (const [n, a, v] of [['W', 'x', .017], ['E', 'x', W - .017], ['S', 'z', L - .017]]) {
    if (walls[n].hidden) continue; const q = ray.ray.intersectPlane(new THREE.Plane(V(+(a === 'x'), 0, +(a === 'z')), -v), V()); if (!q) continue;
    const u = a === 'x' ? q.z : q.x, d = q.distanceTo(camera.position); if (u < -.3 || u > (a === 'x' ? L : W) + .3 || q.y < -.3 || q.y > H + .3 || d > far) continue; far = d; best = [n, u, q.y];
  }
  return best;
}
const wide = id => id === 'picture' ? [.90, .03, .68] : recordOf(id).size, lim = (v, [a, b]) => Math.min(b, Math.max(a, v));
const range = (id, n) => { const e = wide(id)[0] / 2, a = PILLAR.x2 + .02 + e; return { W: [e, PILLAR.z1 - e - .02], E: [e, L - e], S: [a, Math.max(a, DOOR.x1 - .09 - e)] }[n]; }; // clear of the corner column and door
const rise = id => { const h = wide(id)[2] / 2; return [h + .02, H - h - .02]; }, onto = (id, [n, u, y]) => [n, lim(u, range(id, n)), lim(y, rise(id))];
stage.addEventListener('pointerdown', e => {
  if (!moving || e.target !== canvas || e.button || tween) return; if (drag) return e.stopPropagation();
  const h = hitAt(e), id = h && keyOf(h.object.userData.item); if (!id) return; if (!canMove(id)) return tell('That one is fixed to the ceiling.');
  e.stopPropagation(); canvas.setPointerCapture(e.pointerId); if (sel !== id) select(id);
  drag = { id, pointer: e.pointerId, x: e.clientX, y: e.clientY, was: JSON.stringify(mine), start: isWall(id) ? wallAt(id) : spots()[id], riders: isWall(id) ? [] : ridersOf(id), level: h.point.y, far: h.distance }; drag.last = drag.start;
  if (isWall(id)) { const w = wallUnder(); drag.off = w ? [drag.start[1] - w[1], drag.start[2] - w[2]] : [0, 0]; } else { const q = floorAt(drag.level); drag.off = q ? [drag.start[0] - q.x, drag.start[1] - q.z] : [0, 0]; }
}, true); // runs before the camera controls, which never see this pointer
canvas.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pointer) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.on && Math.hypot(dx, dy) < 5) return; drag.on = true; aim(e);
  if (isWall(drag.id)) { const w = wallUnder(); if (!w) return; mine[drag.id] = drag.last = onto(drag.id, [w[0], w[1] + drag.off[0], w[2] + drag.off[1]]); return applyMine(); }
  let want; const r = drag.start[2];
  if (stage.classList.contains('inside')) { // at eye level the floor is seen edge-on, so up and down on screen means further and nearer
    const k = 2 * drag.far * Math.tan(camera.fov * Math.PI / 360) / stage.clientHeight, look = controls.target.clone().sub(camera.position).setY(0).normalize();
    want = [drag.start[0] - look.z * dx * k - look.x * dy * k * 1.6, drag.start[1] + look.x * dx * k - look.z * dy * k * 1.6, r];
  } else { const q = floorAt(drag.level); if (!q) return; want = [q.x + drag.off[0], q.z + drag.off[1], r]; }
  drag.last = A.settle(drag.id, want, drag.last, spots()); put(drag.id, drag.last, drag.start, drag.riders); applyMine();
});
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (!drag || e.pointerId !== drag.pointer) return; const d = drag; drag = null; if (d.on) { past.push(d.was); commit(); } });
$('#move').onclick = () => setMoving(!moving);
$('#undo').onclick = () => { if (!past.length) return; mine = JSON.parse(past.pop()); if (sel && out(sel)) { sel = null; tint(); } commit(); renderCard(); outline(); };
$('#reset').onclick = () => { remember(); mine = restore({ away: ['rail', 'sofa', 'mat'] }, hung()).mine; commit(); setMoving(true); tell('Everything is back in the default layout. Undo brings your layout back.'); toStage(); };
addEventListener('keydown', e => {
  if ($('dialog[open]')) return;
  if (e.key === 'Escape') { if (sel) closeCard(); else if (moving) setMoving(false); return; }
  if (e.target.closest?.('form')) return; // typing must not move the furniture
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); return $('#undo').click(); }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const hot = !e.repeat && !e.target.closest?.('input,textarea,select') && e.code;
  if (hot === 'KeyM') return $('#move').click();
  if (hot === 'KeyI') { e.preventDefault(); return openMake(); } // or the letter lands in the name field
  if (hot && e.key === '?') return $('#help').click();
  const button = { KeyL: '#idea', KeyC: '#ways', KeyP: '#photo', Digit1: '[data-view=room]', Digit2: '[data-view=other]', Digit3: '[data-view=plan]', Digit4: '#inside' }[hot]; if (button) return $(button).click();
  if (hot === 'KeyF' && watching()) { held = !held; edge = 0; lastX = null; return tell(held ? 'The view holds still. Press F to look around again.' : 'The mouse looks around again.'); }
  if (moving && e.code === 'Delete' && sel) return putAway(sel);
  const arrow = !!e.code?.startsWith('Arrow'); if (arrow && e.target.closest?.('input,[role=tab]')) return;
  const key = sel;
  if (moving && sel && canMove(key) && !isWall(key) && (arrow || e.code === 'KeyR')) { // arrows nudge the piece 5 cm in the direction you see on screen, without wall snap (5 cm would never leave a wall)
    e.preventDefault(); if (e.code === 'KeyR') return turn(key, e.shiftKey ? 1 : -1);
    const f = view === 'plan' ? V(0, 0, -1) : camera.getWorldDirection(V()).setY(0), a = Math.round(Math.atan2(f.x, f.z) / (Math.PI / 2)) * Math.PI / 2 + { ArrowUp: 0, ArrowLeft: Math.PI / 2, ArrowDown: Math.PI, ArrowRight: -Math.PI / 2 }[e.code], was = spots()[key];
    const q = A.settle(key, [was[0] + Math.sin(a) * .05, was[1] + Math.cos(a) * .05, was[2]], was, spots(), 0); if (Math.hypot(q[0] - was[0], q[1] - was[1]) < .001) return tell('Something is in the way on that side.'); remember(); put(key, q); return commit();
  }
  if (stage.classList.contains('inside') && MOVES[e.code]) { e.preventDefault(); keys.add(MOVES[e.code]); stage.classList.add('typed', 'busy'); }
});

/* ---------- layout ideas, walking space, photo ---------- */
$('#idea').onclick = () => {
  const was = spots(), s = idea(was); if (!s) return tell('I found no other arrangement for all these pieces. Take one out of the room and try again.');
  const load = A.SOLID.filter(id => was[id]).map(id => [id, ridersOf(id)]); remember();
  for (const [id, riders] of load) put(id, s[id], was[id], riders); for (const id of ['rug', 'mat']) if (s[id]) mine[id] = s[id];
  const by = s.sofa || s.bed, wall = by && { 90: 'W', 270: 'E', 180: 'S' }[by[2]]; if (wall && hung().length === 1) mine.picture = onto('picture', [wall, wall === 'S' ? by[0] : by[1], 1.65]); // your own pictures stay, so this one does too
  commit(); toStage(); tell(touch ? 'A new idea. Tap New idea for another one, or Undo to go back.' : 'A new idea. Press L for another one, or Ctrl+Z to go back.');
};
const wayMap = document.createElement('canvas'); wayMap.width = Math.round(W * 100); wayMap.height = Math.round(L * 100);
const wayTex = new THREE.CanvasTexture(wayMap), ways = new THREE.Mesh(new THREE.PlaneGeometry(W, L), new THREE.MeshBasicMaterial({ map: wayTex, transparent: true, opacity: .55, depthWrite: false, toneMapped: false })); wayTex.colorSpace = THREE.SRGBColorSpace;
ways.rotation.x = -Math.PI / 2; ways.position.set(W / 2, .032, L / 2); ways.visible = false; scene.add(ways);
function showWays() { // where a person can walk, and what they cannot get to
  if (!ways.visible) return; const s = spots(), r = walkable(s), c = wayMap.getContext('2d'), far = cutOff(s, r); c.clearRect(0, 0, wayMap.width, wayMap.height);
  for (const k of [1, 2]) { c.fillStyle = k === 1 ? '#f0a92e' : '#1f9d8a'; r.cells.forEach((v, i) => { if (v === k) { const [x, z] = r.at(i); c.fillRect(x * 100 - 22, z * 100 - 22, 44, 44); } }); }
  wayTex.needsUpdate = true; dirty(); $('#waysay').textContent = far.length ? `You cannot get to: ${far.map(id => NAMES[id]).join(', ')}.` : 'You can walk to everything.'; $('#waysay').classList.toggle('warn', !!far.length);
}
$('#ways').onclick = () => {
  const v = ways.visible = !ways.visible; $('#ways').setAttribute('aria-pressed', v); $('#wayinfo').hidden = !v; showWays(); dirty(); if (!v) return tell('');
  if (VIEWS[view].fit && view !== 'plan') goto('plan'); toStage(); tell($('#waysay').textContent + ' Green is where you can walk.');
};
$('#photo').onclick = () => {
  const on = ways.visible, w = canvas.width, h = canvas.height, c = document.createElement('canvas'), g = c.getContext('2d'), css = getComputedStyle(document.documentElement), sky = g.createLinearGradient(0, 0, 0, h); c.width = w; c.height = h;
  sky.addColorStop(0, css.getPropertyValue('--sky1').trim()); sky.addColorStop(1, css.getPropertyValue('--sky2').trim()); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  trace.visible = ways.visible = false; camera.clearViewOffset(); renderer.render(scene, camera); g.drawImage(canvas, 0, 0);
  trace.visible = true; ways.visible = on; camera.setViewOffset(stage.clientWidth, stage.clientHeight, at.sx, at.sy, stage.clientWidth, stage.clientHeight); dirty();
  c.toBlob(b => { if (!b) return tell('The photo could not be made. Try again in a smaller window.'); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'sample-studio-photo.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); tell('The photo is in your downloads.'); }, 'image/png');
};
$('#help').onclick = () => $('#keys').showModal();

/* ---------- put away, bring back, layouts ---------- */
const cms = v => +(v * 100).toFixed(1), sizeText = (size, type) => lwh(size, type).map((v, i) => v === undefined || (type === 'rug' && i > 1) ? '' : `${'LWH'[i]} ${cms(v)}`).filter(Boolean).join(' × ') + ' cm';
function putAway(id) { remember(); mine.away = [...(mine.away || []), id]; if (sel === id) select(id); commit(); tell('Taken out of the room. You find it under My room.'); }
function bring(id) {
  remember(); mine.away = (mine.away || []).filter(o => o !== id); let full = false;
  if (id in LAYOUT) { const want = mine[id] || LAYOUT[id].home, q = A.spotFor(id, want, spots()); full = !q; if (q && Math.hypot(q[0] - want[0], q[1] - want[1]) > .001) mine[id] = q; }
  commit(); if (!moving) setMoving(true); if (sel !== id) select(id); toStage(); if (full) tell('There is no free place for it, so it overlaps something. Move or take out another piece.');
}
const plans = (() => { const l = store.obj('plans').list; return Array.isArray(l) ? l.filter(p => isObj(p) && typeof p.name === 'string' && isObj(p.mine)) : []; })();
// A layout that comes with the page (my-room.json) is listed once, so deleting it keeps it deleted.
const gifted = store.obj('gifted');
if (isObj(mem.gift) && typeof mem.gift.name === 'string' && isObj(mem.gift.mine) && !gifted[mem.gift.name]) { if (!plans.some(p => p.name === mem.gift.name)) plans.push(mem.gift); if (store.set('plans', { list: plans })) store.set('gifted', { ...gifted, [mem.gift.name]: true }); }
const planOf = p => { const has = Array.isArray(p.has) ? p.has : [], away = Array.isArray(p.mine.away) ? p.mine.away : []; return restore({ ...p.mine, away: [...away, ...added.map(a => a.id).filter(o => !has.includes(o))] }, hung()).mine; };
const PAINT = { sofa: '#cf943a', bed: '#f4efe5', wardrobe: '#cbb492', white: '#dde2d8', fridge: '#ede7d9', desk: '#e5d4b6', chair: '#3a5c4e', corner: '#cbb492', hamper: '#c9a672', rug: '#eee6d6', mat: '#b99a6d', rail: '#2b3034', sideboard: '#8a6242', tall: '#8a6242', bedside: '#8a6242' }, footprint = (id, p) => A.cornersOf(A.rectOf(items[id].size, p)).map(q => q.map(v => (v * 100).toFixed(1)).join()).join(' ');
function mini(p) { // a small floor plan, window at the top
  const m = planOf(p), ids = floor().filter(id => !m.away?.includes(id)).sort((a, b) => !!items[b].flat - !!items[a].flat);
  const svg = svgEl('svg', { class: 'mini', viewBox: `-4 -4 ${W * 100 + 8} ${L * 100 + 8}`, 'aria-hidden': 'true' });
  svg.append(svgEl('rect', { width: W * 100, height: L * 100, fill: '#f1dfc4', stroke: '#12323d', 'stroke-width': '8' }), svgEl('path', { d: `M${wx1 * 100} 0H${wx2 * 100}`, stroke: '#7fb4c4', 'stroke-width': '12' }));
  for (const id of ids) svg.append(svgEl('polygon', { points: footprint(id, m[id] || LAYOUT[id].home), fill: safeHex(recordOf(id)?.color || PAINT[id], '#c98a4a'), stroke: '#12323d', 'stroke-width': '3' }));
  return svg;
}
function renderMine() {
  myTags();
  const btn = (act, id, text) => { const n = el('button', 'btn', text); n.dataset.do = act; n.dataset.id = id; return n; };
  $('#things').replaceChildren(...added.map(a => {
    const li = el('li'), imgSrc = a.photos[0] ? safeDataImg(a.photos[0].img) : '';
    if (imgSrc) { const img = el('img'); img.src = imgSrc; img.alt = ''; li.append(img); }
    else { const dot = el('span', 'dot'); dot.style.background = safeHex(a.color, '#c98a4a'); li.append(dot); }
    const t = el('span', 't', a.name);
    t.append(el('span', '', `${sizeText(a.size, a.type)}${a.price ? `, €${a.price}` : ''}${out(a.id) ? ', not in the room' : ''}`));
    li.append(t, out(a.id) ? btn('bring', a.id, 'Add to room') : btn('edit', a.id, 'Change'), btn('delete', a.id, 'Delete'));
    return li;
  }));
  const cost = added.reduce((n, a) => n + (out(a.id) ? 0 : a.price || 0), 0); $('#total').hidden = !cost; $('#total').textContent = `The new items in the room cost €${Math.round(cost * 100) / 100}.`;
  const gone = (mine.away || []).filter(id => !recordOf(id)); $('#goneBox').hidden = !gone.length;
  $('#gone').replaceChildren(...gone.map(id => {
    const li = el('li'), t = el('span', 't', NAMES[id]);
    t.append(el('span', '', SIZE[id] ? sizeText(SIZE[id], id) : ''));
    li.append(t, btn('bring', id, 'Add to room'));
    return li;
  }));
  $('.pieces').replaceChildren(...[...Object.keys(BASE), 'picture', ...added.map(a => a.id)].filter(id => !out(id)).map(id => {
    const li = el('li'), b = el('button', '', NAMES[id]);
    b.dataset.id = id; b.setAttribute('aria-pressed', String(sel === id)); li.append(b); return li;
  }));
  $('#plans').replaceChildren(...plans.map((p, i) => {
    const li = el('li');
    li.append(mini(p), el('span', 't', p.name), btn('open', i, 'Open'), btn('forget', i, 'Delete'));
    return li;
  }));
}
$('#p5').addEventListener('click', e => {
  const { do: act, id } = e.target.dataset; if (!act) return;
  if (act === 'bring') bring(id);
  if (act === 'edit') { const rec = recordOf(id); if (rec) openMake(rec); }
  if (act === 'delete') { const rec = recordOf(id); if (rec && confirm(`Delete “${rec.name}” for good? This cannot be undone.`)) { if (sel === id) select(id); added = added.filter(a => a.id !== id); forget(id); saveOrWarn('added', added); unfurnish(id); delete mine[id]; if (mine.away) mine.away = mine.away.filter(o => o !== id); commit(); } }
  if (act === 'open') { const p = plans[Number(id)]; if (!p) return; remember(); mine = planOf(p); hangAll(); if (sel) select(sel); commit(); toStage(); tell(`“${p.name}” is open.`); }
  if (act === 'forget') { const idx = Number(id), p = plans[idx]; if (p && confirm(`Delete the layout “${p.name}”?`)) { plans.splice(idx, 1); saveOrWarn('plans', { list: plans }); renderMine(); } }
});
$('#saveplan').addEventListener('submit', e => {
  e.preventDefault(); const f = e.target.n, name = f.value.trim(); if (!name) return; const old = plans.findIndex(p => p.name === name), p = { name, mine: structuredClone(mine), has: added.map(a => a.id) };
  if (old >= 0) { if (!confirm(`Replace the layout “${name}”?`)) return; plans[old] = p; } else plans.push(p); saveOrWarn('plans', { list: plans }); f.value = ''; renderMine();
});
const hangAll = () => { for (const id of hung()) if (mine[id]) mine[id] = onto(id, mine[id]); };

/* ---------- items you add yourself ---------- */
const disposeGroup = (group, blob) => {
  const mats = new Set(), maps = new Set();
  group.traverse(o => {
    if (!o.isMesh) return;
    o.geometry?.dispose();
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m) { mats.add(m); if (m.map) maps.add(m.map); }
  });
  for (const map of maps) map.dispose();
  for (const m of mats) m.dispose();
  if (blob) blob.traverse(o => { if (!o.isMesh) return; o.geometry?.dispose(); o.material?.dispose(); }); // keep shared blobMap
};
function furnish(a) {
  const g = new THREE.Group(), it = add(a.id, g, LAYOUT[a.id] || {}); it.wall = 'E';
  build(g, a).catch(() => { disposeGroup(g, null); g.clear(); return build(g, { ...a, photos: [], parts: null }); }).then(mats => {
    if (items[a.id] !== it) { disposeGroup(g, null); return; }
    g.traverse(o => { o.userData.item = a.id; }); it.mats = mats; tint(); refresh();
  });
}
function unfurnish(id) {
  const entry = items[id]; if (!entry) return;
  const { group, blob } = entry; scene.remove(group); if (blob) scene.remove(blob);
  disposeGroup(group, blob);
  const idx = picks.indexOf(group); if (idx >= 0) picks.splice(idx, 1);
  delete items[id]; delete NAMES[id]; A.dismiss(id); refresh();
}
const dlg = $('#make'), form = $('#makeform'), F = n => $('#f-' + n), pic2d = $('#pic').getContext('2d'); let shots = [], cur = 0, editing = null, dropAt = null, fixed = new Set(), fitTo = null; // a shot: { src, crop, cut, strength, side, made, tones }
const shot = () => shots[cur], picSay = s => { $('#picsay').textContent = s; }, cmOf = k => F(k).valueAsNumber / 100;
fillSelect(F('type'), Object.entries(TYPES).map(([k, [name]]) => [k, name])); fillSelect($('#side'), Object.entries(SIDES));
const sizeNow = () => { const [l, w, h] = ['l', 'w', 'h'].map(cmOf), type = F('type').value; return lengthwise(type) ? [w, l, type === 'rug' ? .02 : h] : [l, w, h]; }; // stored as [front, depth, height]
function openMake(a = null, at = null) {
  edge = 0; editing = a; dropAt = at; shots = []; cur = 0; fixed = new Set(a ? ['l', 'w', 'h', 'type', 'color', 'color2'] : []); form.reset(); picSay(''); $('#partsay').textContent = '';
  $('#maketitle').textContent = a ? 'Change this item' : 'Add an item'; $('#put').textContent = a ? 'Save the changes' : 'Put it in my room'; $('#gemini').open = !!a?.parts;
  if (a) { F('name').value = a.name; F('type').value = a.type; typeFields(); F('kind').value = a.kind; lwh(a.size, a.type).forEach((v, i) => { F('lwh'[i]).value = cms(v); }); F('n').value = a.n ?? ''; F('price').value = a.price ?? ''; F('link').value = a.link || ''; F('parts').value = a.parts ? JSON.stringify({ parts: a.parts }) : ''; for (const c of ['color', 'color2']) if (a[c]) F(c).value = a[c]; else fixed.delete(c); } else typeFields();
  strip(); if (!dlg.open) dlg.showModal(); if (a?.photos.length) takePics(a.photos.map(p => p.img), a.photos.map(p => p.side)); else redraw();
}
function typeFields() { // the fields follow the type; what you typed yourself stays
  const type = F('type').value, [, places, size, counts, most] = TYPES[type], old = F('kind').value, photo = ['rug', 'picture', 'cutout'].includes(type) && shots[0]?.made, usual = lwh(size, type);
  fillSelect(F('kind'), places.map(p => [p, PLACES[p]])); if (places.includes(old)) F('kind').value = old; $('#kindrow').hidden = places.length < 2;
  $('#rn').hidden = F('n').disabled = !counts; F('n').max = most || 1; $('#ln').textContent = counts || ''; $('#rh').hidden = F('h').disabled = type === 'rug'; $('#lhint').textContent = lengthwise(type) ? 'L is the long side, W the short side, H from the floor to the top.' : 'L is along the front, W from front to back, H from the floor to the top.';
  ['l', 'w', 'h'].forEach((k, i) => { if (!fixed.has(k)) F(k).value = usual[i]; });
  if (photo) { const r = photo.height / photo.width, l = F('l').valueAsNumber || usual[0]; if (type === 'rug') { if (!fixed.has('w')) F('w').value = Math.round(l * (r > 1 ? 1 / r : r)); } else if (!fixed.has('h')) F('h').value = Math.min(250, Math.round(l * r)); }
  $('#coltwo').hidden = ['rug', 'picture', 'cutout', 'box'].includes(type); $('#sidehint').textContent = BOXY.includes(type) ? 'A straight photo of one side can be put on that side. Choose the side here.' : 'The photos give the colours. They are kept with the item, so you can look at them.';
}
for (const k of ['l', 'w', 'h']) F(k).addEventListener('input', () => { fixed.add(k); typeFields(); }); for (const c of ['color', 'color2']) F(c).addEventListener('input', () => fixed.add(c));
F('type').addEventListener('change', () => { fixed.add('type'); typeFields(); }); F('name').addEventListener('input', () => { const g = !fixed.has('type') && guess(F('name').value); if (g && g !== F('type').value) { F('type').value = g; typeFields(); } });
function strip() {
  const btns = shots.map((s, i) => {
    const b = el('button'); b.type = 'button'; b.dataset.shot = String(i); b.setAttribute('aria-pressed', String(i === cur)); b.setAttribute('aria-label', `Photo ${i + 1}, ${SIDES[s.side].toLowerCase()}`);
    const src = safeDataImg(s.thumb); if (src) { const img = el('img'); img.src = src; img.alt = ''; b.append(img); }
    return b;
  });
  if (shots.length < 6) { const addBtn = el('button', '', '+'); addBtn.type = 'button'; addBtn.id = 'more-pics'; addBtn.setAttribute('aria-label', 'Add photos'); btns.push(addBtn); }
  $('#strip').replaceChildren(...btns); form.classList.toggle('nopic', !shots.length);
}
$('#strip').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.id) return $('#file').click(); cur = +b.dataset.shot; strip(); redraw(); $(`#strip [data-shot="${cur}"]`).focus(); });
async function takePics(list, sides) { // sides: photos that were saved before, and are cut out already
  const mineIs = editing, open = dlg.open; let said = '';
  for (const [i, from] of list.entries()) {
    if (shots.length >= 6) { said = 'Six photos are the most for one item.'; break; }
    if (typeof from === 'string' && !/^data:image\//i.test(from)) { said = 'Offline mode does not fetch remote URLs. Right-click the picture, choose “Copy image”, then press Ctrl+V here.'; continue; }
    if (typeof from !== 'string' && from.size > 25 * 1024 * 1024) { said = 'One file is too large (max 25 MB). Try a smaller photo.'; continue; }
    const url = typeof from === 'string' ? from : URL.createObjectURL(from);
    try {
      const img = new Image();
      await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; }); if (!dlg.open || !open || editing !== mineIs) return;
      const w = img.naturalWidth || 600, h = img.naturalHeight || 600, k = Math.min(1, 1000 / Math.max(w, h)), c = document.createElement('canvas'), t = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height); g.getImageData(0, 0, 1, 1); // throws when a website protects its picture
      t.width = t.height = 112; const f = 112 / Math.min(c.width, c.height); t.getContext('2d').drawImage(c, (112 - c.width * f) / 2, (112 - c.height * f) / 2, c.width * f, c.height * f);
      shots.push({ src: c, crop: null, cut: false, strength: 32, side: sides?.[i] || 'ref', thumb: t.toDataURL('image/webp', .8) }); cur = shots.length - 1; if (!sides) judge(); else redraw();
    } catch { said = 'One file is not a picture the browser can open. Try a JPG, PNG or WebP.'; }
    finally { if (typeof from !== 'string') URL.revokeObjectURL(url); }
  }
  if (sides) cur = 0; strip(); redraw(); if (said) picSay(said);
}
function part() { const { src, crop } = shot(), [x, y, w, h] = crop || [0, 0, src.width, src.height], k = Math.min(1, 512 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, x, y, w, h, 0, 0, c.width, c.height); return { x, y, w, h, c, g, d: g.getImageData(0, 0, c.width, c.height) }; }
function judge() { const { c, d } = part(); shot().cut = !!plainColour(d.data, c.width, c.height); redraw(); if (!shot().cut) picSay('This photo has a busy background. Drag a rectangle around the item, so the colours come from the item only.'); }
function redraw() {
  const o = shot(); if (!o) return typeFields(); const { src, crop } = o, { x, y, w, h, c, g, d } = part(), px = d.data; $('#cutout').checked = o.cut; $('#strength').value = o.strength; $('#strengthrow').hidden = !o.cut; $('#side').value = o.side; o.made = null;
  const keep = o.cut ? cut(px, c.width, c.height, o.strength) : Uint8Array.from({ length: c.width * c.height }, (_, i) => +(px[i * 4 + 3] > 20)), b = bounds(keep, c.width, c.height);
  if (b) { o.tones = tones(px, keep, c.width, c.height); for (let i = 0; i < keep.length; i++) if (!keep[i]) px[i * 4 + 3] = 0; g.putImageData(d, 0, 0); o.made = document.createElement('canvas'); o.made.width = b[2] - b[0]; o.made.height = b[3] - b[1]; o.made.getContext('2d').drawImage(c, -b[0], -b[1]); picSay(''); } else picSay('Nothing is left of the picture. Move “How much to remove” to the left.');
  const v = $('#pic'), q = Math.min(devicePixelRatio, 2); v.width = v.clientWidth * q; v.height = v.clientHeight * q; const s = Math.min(v.width / src.width, v.height / src.height), ox = (v.width - src.width * s) / 2, oy = (v.height - src.height * s) / 2; fitTo = { s: s / q, ox: ox / q, oy: oy / q };
  pic2d.globalAlpha = .22; pic2d.drawImage(src, ox, oy, src.width * s, src.height * s); pic2d.globalAlpha = 1; if (b) pic2d.drawImage(c, ox + x * s, oy + y * s, w * s, h * s);
  if (crop) { pic2d.strokeStyle = '#e0901a'; pic2d.lineWidth = 2 * q; pic2d.strokeRect(ox + x * s, oy + y * s, w * s, h * s); }
  const [one, two] = shots[0].tones || []; if (one && !fixed.has('color')) F('color').value = one; if (!fixed.has('color2')) F('color2').value = two || WOOD; typeFields();
}
$('#cutout').addEventListener('change', e => { shot().cut = e.target.checked; redraw(); }); $('#strength').addEventListener('input', e => { shot().strength = +e.target.value; redraw(); }); $('#side').addEventListener('change', e => { shot().side = e.target.value; strip(); });
$('#whole').onclick = () => { shot().crop = null; judge(); }; $('#drop').onclick = () => { shots.splice(cur, 1); cur = Math.max(0, cur - 1); strip(); redraw(); picSay(''); };
{ let a = null; const v = $('#pic'), at = e => { const r = v.getBoundingClientRect(), { src } = shot(); return [lim((e.clientX - r.left - fitTo.ox) / fitTo.s, [0, src.width]), lim((e.clientY - r.top - fitTo.oy) / fitTo.s, [0, src.height])]; };
  const box = e => { const b = at(e); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])]; };
  v.addEventListener('pointerdown', e => { if (shot()) { a = at(e); v.setPointerCapture(e.pointerId); } });
  v.addEventListener('pointermove', e => { if (!a) return; const [x, y, w, h] = box(e), { s, ox, oy } = fitTo, q = v.width / v.clientWidth; redraw(); pic2d.strokeStyle = '#e0901a'; pic2d.lineWidth = 2 * q; pic2d.strokeRect((ox + x * s) * q, (oy + y * s) * q, w * s * q, h * s * q); });
  v.addEventListener('pointerup', e => { if (!a) return; const b = box(e), p = at(e); a = null; if (b[2] * fitTo.s > 12 && b[3] * fitTo.s > 12) { shot().crop = b.map(Math.round); judge(); } else { // a click takes the colour from there
    const { src } = shot(), c = src.getContext('2d').getImageData(Math.min(src.width - 1, p[0] | 0), Math.min(src.height - 1, p[1] | 0), 1, 1).data; F('color').value = '#' + [...c].slice(0, 3).map(n => n.toString(16).padStart(2, '0')).join(''); fixed.add('color'); redraw(); picSay('Took the main colour from there.'); } }); v.addEventListener('pointercancel', () => { a = null; redraw(); }); }
$('#choose').onclick = () => $('#file').click(); $('#file').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) takePics(f); };
for (const id of ['add', 'add2']) $('#' + id).onclick = () => openMake();
// Gemini cannot give a 3D file, but it can describe the item as a list of parts. You carry the question there and the answer back, so nothing is sent from here.
$('#ask').onclick = async () => {
  const text = question({ name: F('name').value.trim(), type: F('type').value, size: sizeNow() }), say = $('#partsay');
  try { await navigator.clipboard.writeText(text); say.textContent = 'Copied. Paste it in Gemini, add all your photos there, and send it.'; }
  catch { F('parts').value = text; F('parts').select(); say.textContent = 'Your browser did not copy it. The question is in the box: press Ctrl+C, then clear the box for the answer.'; }
};
F('parts').addEventListener('input', () => { const v = F('parts').value.trim(), say = $('#partsay'); if (!v) return void (say.textContent = 'Empty: the item uses the building kit.'); try { say.textContent = `Good, ${readParts(v).length} parts. Now put it in your room.`; } catch (e) { say.textContent = e.message; } });
form.addEventListener('submit', e => {
  if (e.submitter?.value === 'no') return; e.preventDefault(); if (shots.some(s => !s.made)) return picSay('One photo is empty. Remove it, or use the whole picture.');
  const type = F('type').value, kind = F('kind').value, name = F('name').value.trim(), old = editing, wasWall = old?.kind === 'wall', answer = F('parts').value.trim(); let parts = null; if (!name) { F('name').value = ''; return F('name').reportValidity(); }
  if (answer) try { parts = readParts(answer); } catch (err) { $('#gemini').open = true; $('#partsay').textContent = err.message; return F('parts').focus(); }
  const encodePhoto = c => { for (const [mime, q] of [['image/webp', .85], ['image/webp', .65], ['image/jpeg', .75]]) { const dataUrl = c.toDataURL(mime, q); if (dataUrl.length <= MAX_PHOTO_CHARS) return dataUrl; } return c.toDataURL('image/jpeg', .55); };
  const photos = shots.map(s => ({ img: encodePhoto(s.made), side: s.side }));
  if (photos.some(p => p.img.length > MAX_PHOTO_CHARS)) return picSay('One photo is still too large after compressing. Crop it tighter or choose a smaller photo.');
  const a = { id: old?.id || 'x' + Date.now().toString(36), name, type, kind, size: sizeNow(), color: F('color').value, color2: F('color2').value, n: TYPES[type][3] && F('n').value ? F('n').valueAsNumber : null, photos, parts, price: F('price').value === '' ? null : F('price').valueAsNumber, link: F('link').value.trim(), at: null };
  if (!valid(a)) return picSay('Something in these fields is not possible. Check the sizes and the link.');
  if (kind === 'wall' ? a.size[2] > H - .05 : a.size[2] > H) return picSay(`It is higher than your room (${cms(H)} cm).`);
  const before = added, keepPos = old && (kind === 'wall') === wasWall ? (wasWall ? wallAt(old.id) : mine[old.id] || LAYOUT[old.id].home) : null;
  a.at = keepPos || (kind === 'wall' ? ['E', L * .3, 1.6] : kind === 'top' && !dropAt && !out('desk') ? [...spots().desk.slice(0, 2), 0] : [...(dropAt || [W / 2, L * .7]), 0]);
  added = old ? added.map(o => o.id === a.id ? a : o) : [...added, a];
  if (!store.set('added', added) && canSave) { added = before; store.set('added', added); return picSay('The storage of this browser is full. Use fewer photos, or delete an item you no longer need.'); }
  if (old) { if (wasWall !== (kind === 'wall')) forget(old.id); unfurnish(old.id); } else past.push(JSON.stringify({ ...mine, away: [...(mine.away || []), a.id] })); // undo takes a new item out again
  enroll(a); furnish(a); let full = false;
  if (kind === 'wall') a.at = mine[a.id] = onto(a.id, a.at); else { const q = A.spotFor(a.id, a.at, spots()); full = !q; a.at = mine[a.id] = q || A.inRoom(a.id, a.at); }
  const savedAdded = store.set('added', added); dlg.close(); if (sel) select(sel); commit(); if (!out(a.id)) { if (!moving) setMoving(true); select(a.id); } toStage();
  tell(!savedAdded && canSave ? 'Browser storage is full — the final position may not save. Use “Save a copy” as a backup.' : full ? 'There is no free place for it, so it overlaps something. Move or take out another piece.' : old ? 'Saved.' : canSave ? 'Drag it where you want it.' : 'This browser does not save anything here. Use “Save a copy” before you close the page.');
});
// A picture can be dropped from a folder or another website, or pasted.
function picturesIn(d) {
  const f = [...d.files].filter(o => o.type.startsWith('image/')); if (f.length || d.files.length) return f;
  const html = d.getData('text/html'), img = html && new DOMParser().parseFromString(html, 'text/html').querySelector('img')?.getAttribute('src'), link = (d.getData('text/uri-list') || d.getData('text/plain')).split('\n')[0].trim();
  return [img, link].filter(u => u && /^data:image\//i.test(u)).slice(0, 1);
}
const offer = (list, at) => { if (!dlg.open) openMake(null, at); if (list.length) takePics(list); else picSay('Drop or paste the image itself (right-click -> Copy image -> Ctrl+V), not a web link.'); };
const carries = e => ['Files', 'text/uri-list', 'text/html'].some(k => e.dataTransfer?.types.includes(k)), shade = v => (dlg.open ? dlg : document.body).classList.toggle('over', v);
addEventListener('dragstart', e => { if (e.target.closest?.('img,a')) e.preventDefault(); });
addEventListener('dragover', e => { if (carries(e)) { e.preventDefault(); shade(true); } }); addEventListener('dragleave', e => { if (!e.relatedTarget) shade(false); });
addEventListener('drop', e => { if (!carries(e)) return; e.preventDefault(); shade(false); let at = null; if (e.target === canvas && VIEWS[view].fit) { aim(e); const q = floorAt(0); if (q && q.x > 0 && q.x < W && q.z > 0 && q.z < L) at = [q.x, q.z]; } offer(picturesIn(e.dataTransfer), at); });
addEventListener('paste', e => {
  const list = picturesIn(e.clipboardData), typing = e.target.closest?.('input,textarea'); if (typing && !(list[0] instanceof File)) return; // text goes into the field
  if (list.length || dlg.open) { e.preventDefault(); offer(list, null); }
});

/* ---------- keep it: a copy as a file, and a plan on paper ---------- */
$('#copy').onclick = () => {
  const data = Object.fromEntries([['sizes', store.obj('sizes')], ['v', 3]]); Object.assign(data, { layout: mine, added, plans: { list: plans }, look: { mode, scheme, color: $('#owncolor').value } });
  const text = JSON.stringify({ id: 'c' + Date.now().toString(36), data }).replace(/</g, '\\u003c'), a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([PAGE.replace(/(<script id="saved"[^>]*>)[^]*?(<\/script>)/, (_, x, y) => x + text + y)], { type: 'text/html' })); a.download = `sample-studio-${new Date().toLocaleDateString('sv')}.html`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};
function sheet() {
  const s = spots(), here = floor().filter(id => s[id]), label = id => NAMES[id], full3 = id => recordOf(id)?.size || SIZE[id], w = W * 100, l = L * 100, r = (DOOR.x2 - DOOR.x1) * 100, dx = DOOR.x1 * 100;
  const order = [...here].sort((a, b) => (items[b].flat && recordOf(b)?.kind !== 'top') - (items[a].flat && recordOf(a)?.kind !== 'top')), where = id => { const [ex, ez] = A.extent(A.rectOf(items[id].size, s[id])), [x, z] = s[id], a = x - ex, b = W - x - ex, c = z - ez, d = L - z - ez; return `${from(Math.min(a, b), a <= b ? 'left wall' : 'right wall')}, ${from(Math.min(c, d), c <= d ? 'window wall' : 'door wall')}`; };
  const rows = [...here.map(id => [label(id), sizeText(full3(id), recordOf(id)?.type || id), where(id)]), ...hung().filter(id => !out(id)).map(id => { const [n, u, y] = wallAt(id), k = wide(id); return [label(id), `${cms(k[0])} × ${cms(k[2])} cm`, `middle ${cm(y)} high on the ${{ W: 'left', E: 'right', S: 'door' }[n]} wall, ${cm(u)} from the ${n === 'S' ? 'left' : 'window'} wall`]; })];
  const svg = svgEl('svg', { viewBox: `-30 -30 ${w + 60} ${l + 60}`, 'font-family': 'inherit', 'text-anchor': 'middle', 'font-size': 11 });
  svg.append(
    svgEl('rect', { width: w, height: l, fill: '#fff', stroke: '#12323d', 'stroke-width': 5 }),
    svgEl('path', { d: `M${wx1 * 100} 0H${wx2 * 100}`, stroke: '#7fb4c4', 'stroke-width': 7 }),
    svgEl('rect', { x: PILLAR.x1 * 100, y: PILLAR.z1 * 100, width: (PILLAR.x2 - PILLAR.x1) * 100, height: (PILLAR.z2 - PILLAR.z1) * 100, fill: '#c9d3d6' }),
    svgEl('path', { d: `M${dx} ${l}A${r} ${r} 0 0 1 ${dx + r} ${l - r}V${l}H${dx}`, fill: 'none', stroke: '#12323d', 'stroke-dasharray': '5 4' }),
    ...order.map(id => svgEl('polygon', { points: footprint(id, s[id]), fill: items[id].flat ? 'none' : '#eef3f4', stroke: '#12323d', 'stroke-width': 1.5 })),
    ...order.map(id => { const t = svgEl('text', { x: s[id][0] * 100, y: s[id][1] * 100 + (id === 'rug' ? 60 : 4) }); t.textContent = label(id); return t; }),
  );
  const tWin = svgEl('text', { x: w / 2, y: -12 }); tWin.textContent = `Window wall, ${cms(W)} cm wide`;
  const tLen = svgEl('text', { transform: `translate(-14 ${l / 2}) rotate(-90)` }); tLen.textContent = `${cms(L)} cm long`;
  const tDoor = svgEl('text', { x: dx + r / 2, y: l + 18 }); tDoor.textContent = 'Door';
  svg.append(tWin, tLen, tDoor);
  const table = el('table'), thead = el('thead'), headTr = el('tr'), tbody = el('tbody');
  for (const h of ['Piece', 'Size', 'Place']) headTr.append(el('th', '', h));
  thead.append(headTr);
  for (const q of rows) { const tr = el('tr'); for (const v of q) tr.append(el('td', '', v)); tbody.append(tr); }
  table.append(thead, tbody);
  $('#sheet').replaceChildren(el('h1', '', 'Sample studio'), svg, table);
}
$('#print').onclick = () => print(); addEventListener('beforeprint', sheet);

added.forEach(furnish); hangAll();
size(); applyMine(); applyScheme(); applyMode(); commit(); goto('room', true); new ResizeObserver(size).observe(stage); requestAnimationFrame(frame);
}
