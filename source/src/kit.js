// The building kit: real 3D pieces in your sizes, from simple shapes. Front faces +z, like all pieces.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { checkParts } from './item.js';
import { mat, mesh, box, cyl, soft } from './pieces.js';
export const pad = (g, w, h, d, m, x, y, z, r = .05) => mesh(g, new RoundedBoxGeometry(w, h, d, 6, Math.min(r, w / 2.05, h / 2.05, d / 2.05)), m, x, y + h / 2, z);
const legs = (g, w, d, h, m, r = .018) => { for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(g, r * 1.25, r * .8, h, m, a * (w / 2 - r * 3), 0, b * (d / 2 - r * 3)); };
const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const sofa = (g, w, d, h, c, c2, n) => {
  const m = mat(c, { roughness: .92 }), under = mat(shade(c, .8), { roughness: .95 }), leg = mat(c2, { roughness: .5 }), lh = Math.min(.18, h * .2), seat = Math.min(.46, h * .55), arm = Math.min(.2, w * .12), armH = seat + (h - seat) * .5, inner = w - arm * 2, one = inner / n, back = Math.min(.2, d * .24);
  legs(g, w - .08, d - .08, lh + .02, leg); pad(g, w - .03, seat - .13 - lh, d - .03, under, 0, lh, 0, .03);
  for (const s of [-1, 1]) pad(g, arm, armH - lh - .02, d, m, s * (w - arm) / 2, lh + .02, 0, .06);
  pad(g, inner + .02, h - lh - .06, .1, under, 0, lh + .02, -d / 2 + .055, .04);
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * one; pad(g, one - .006, .16, d - back - .06, m, x, seat - .15, back / 2 + .02, .05); pad(g, one - .006, h - seat + .02, back - .03, m, x, seat - .02, -d / 2 + back / 2 + .07, .07).rotation.x = -.1; }
};
const MAKE = {
  sofa, armchair: (g, w, d, h, c, c2) => sofa(g, w, d, h, c, c2, 1),
  chair(g, w, d, h, c, c2) { const seat = Math.min(.46, h * .55); legs(g, w, d, seat, mat(c2, { roughness: .5 })); pad(g, w, .06, d, mat(c), 0, seat - .04, 0, .025); for (const s of [-1, 1]) cyl(g, .014, .014, h - seat - .06, mat(c2), s * (w / 2 - .04), seat, -d / 2 + .03); pad(g, w - .02, (h - seat) * .62, .045, mat(c), 0, h - (h - seat) * .62, -d / 2 + .03, .02); },
  table(g, w, d, h, c, c2) { box(g, w, .035, d, mat(c, { roughness: .55 }), 0, h - .035, 0, .008); const m = mat(c2, { roughness: .5 }); for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, .05, h - .035, .05, m, a * (w / 2 - .045), 0, b * (d / 2 - .045), .006); for (const b of [-1, 1]) box(g, w - .14, .06, .02, m, 0, h - .095, b * (d / 2 - .045), .003); },
  cabinet(g, w, d, h, c, c2, n) { box(g, w, h, d - .02, mat(shade(c, .86), { roughness: .6 }), 0, 0, -.01, .006); const m = mat(c, { roughness: .55 }), k = mat(c2, { roughness: .4 }), one = w / n; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * one, s = i % 2 ? -1 : 1; box(g, one - .008, h - .05, .018, m, x, .035, d / 2 - .011, .004); box(g, .014, Math.min(.16, h * .2), .02, k, x + s * (one / 2 - .035), h * .5, d / 2 + .006, .004); } },
  drawers(g, w, d, h, c, c2, n) { box(g, w, h, d - .02, mat(shade(c, .86), { roughness: .6 }), 0, 0, -.01, .006); const m = mat(c, { roughness: .55 }), k = mat(c2, { roughness: .4 }), one = (h - .05) / n; for (let i = 0; i < n; i++) { box(g, w - .03, one - .012, .018, m, 0, .035 + i * one, d / 2 - .011, .004); box(g, Math.min(.18, w * .3), .014, .02, k, 0, .035 + (i + .62) * one, d / 2 + .006, .004); } },
  shelf(g, w, d, h, c, c2, n) { const m = mat(c, { roughness: .6 }), t = .022; for (const s of [-1, 1]) box(g, t, h, d, m, s * (w - t) / 2, 0, 0, .003); for (let i = 0; i <= n; i++) box(g, w - t, t, d - .01, m, 0, i * (h - t) / n, 0, .003); box(g, w - t, h - .01, .006, mat(c2), 0, .005, -d / 2 + .006, 0); },
  bed(g, w, d, h, c, c2) { const f = mat(c2, { roughness: .6 }), sheet = mat('#f1eee6', { roughness: .95 }), base = Math.min(.32, h * .5), top = Math.min(h, .55); legs(g, w, d, base, f, .025); box(g, w, .12, d, f, 0, base - .1, 0, .01); box(g, w, h, .05, f, 0, 0, -d / 2 + .025, .015); pad(g, w - .04, top - base - .03, d - .08, sheet, 0, base, .02, .05); pad(g, w + .01, .09, d * .66, mat(c, { roughness: .95 }), 0, top - .075, d * .16, .04); const n = w > 1.2 ? 2 : 1; for (let i = 0; i < n; i++) soft(g, Math.min(.7, w / n - .08), .14, .42, sheet, (i - (n - 1) / 2) * w / n, top - .05, -d / 2 + .3, .4, .7); },
  lamp(g, w, d, h, c, c2) { const m = mat(c2, { roughness: .4 }), r = Math.min(w, d) / 2, sh = Math.min(h * .4, r * 1.6), s = mat(c, { side: 2, roughness: 1, emissive: c, emissiveIntensity: .25 }); cyl(g, r * .6, r * .65, .02, m); cyl(g, .012, .012, h - sh * .6, m); mesh(g, new THREE.CylinderGeometry(r * .75, r, sh, 36, 1, true), s, 0, h - sh / 2, 0); },
  plant(g, w, d, h, c, c2) { const r = Math.min(w, d) * .3, ph = Math.min(h * .35, r * 1.9), dark = mat(shade(c, .7), { side: 2 }), m = mat(c, { side: 2 }); cyl(g, r, r * .78, ph, mat(c2)); cyl(g, r * .9, r * .9, .012, mat('#3a2a1e'), 0, ph - .008); for (let i = 0; i < 26; i++) { const a = i * 2.4, k = .35 + .65 * ((i * 7) % 26) / 26, len = (h - ph) * (.65 + .35 * k), out = (1.1 - k) * .9, l = mesh(g, new THREE.SphereGeometry(.5, 10, 8), i % 3 ? m : dark); l.scale.set(w * .13, len, .012); const tilt = new THREE.Group(); tilt.position.set(0, ph, 0); tilt.rotation.set(0, a, 0); const lean = new THREE.Group(); lean.rotation.x = out; l.position.y = len / 2; lean.add(l); tilt.add(lean); g.add(tilt); } },
  box(g, w, d, h, c) { box(g, w, h, d, mat(c, { roughness: .7 }), 0, 0, 0, .008); },
};
const AXIS = { up: [0, 0, 0], length: [0, 0, Math.PI / 2], width: [Math.PI / 2, 0, 0] };
function fromParts(g, parts) {
  const cache = {}, m = c => (cache[c] ||= mat(c, { roughness: .78 }));
  for (const { shape, size, at, color, round, turn, lean, axis } of checkParts(parts)) {
    const [w, d, h] = size.map(v => v / 100), o = new THREE.Group(), s = new THREE.Group(); let k;
    if (shape === 'box') k = pad(s, w, h, d, m(color), 0, -h / 2, 0, Math.max(.0005, round / 100)); else if (shape === 'cushion') k = soft(s, w, h, d, m(color), 0, -h / 2, 0, .35, .5);
    else if (shape === 'ball') { k = mesh(s, new THREE.SphereGeometry(.5, 28, 20), m(color)); k.scale.set(w, h, d); }
    else { k = mesh(s, new THREE.CylinderGeometry(.5, .5, 1, 28), m(color)); k.scale.set(...{ up: [w, h, d], length: [h, w, d], width: [w, d, h] }[axis]); k.rotation.set(...AXIS[axis]); }
    s.rotation.x = -lean * Math.PI / 180; o.rotation.y = turn * Math.PI / 180; o.position.set(at[0] / 100, at[2] / 100, at[1] / 100); o.add(s); g.add(o);
  }
}
// Whatever was built, it ends up exactly as large as the sizes you typed, standing on the floor.
export function snug(g, [w, d, h]) {
  g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g, true); if (b.isEmpty()) return;
  const s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), safeDiv = (a, denom) => (denom > 1e-6 ? a / denom : 1), k = [safeDiv(w, s.x), safeDiv(h, s.y), safeDiv(d, s.z)];
  g.scale.set(...k); g.position.set(-c.x * k[0], -b.min.y * k[1], -c.z * k[2]);
}
export function make(group, { type, size, color, color2, n, parts }) {
  const g = new THREE.Group(), [w, d, h] = size;
  if (parts) fromParts(g, parts); else MAKE[type](g, w, d, h, color, color2, n || ({ sofa: Math.max(1, Math.min(4, Math.round((w - .4) / .65))), cabinet: Math.max(1, Math.min(6, Math.round(w / .45))), drawers: Math.max(1, Math.min(8, Math.round(h / .22))), shelf: Math.max(1, Math.min(8, Math.round(h / .35))) }[type] || 1));
  snug(g, size); group.add(g); return g; // measured before it joins the room, where it may already be turned
}
