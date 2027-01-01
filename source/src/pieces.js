import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from './textures.js';
const { rnd } = T;
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...o });
export const mesh = (g, geo, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; g.add(k); return k; };
// Box placed by its bottom centre.
export const box = (g, w, h, d, m, x = 0, y = 0, z = 0, r = .006) => mesh(g, r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z);
export const cyl = (g, r1, r2, h, m, x = 0, y = 0, z = 0, n = 20) => mesh(g, new THREE.CylinderGeometry(r1, r2, h, n), m, x, y + h / 2, z);
const pow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
// Superellipsoid: cushions, duvet, clothes.
export function soft(g, w, h, d, m, x, y, z, ex = .35, ey = .75, wrinkle = 0) {
  const geo = new THREE.SphereGeometry(1, 56, 32), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = Math.asin(THREE.MathUtils.clamp(p.getY(i), -1, 1)), u = Math.atan2(p.getZ(i), p.getX(i)), cv = Math.pow(Math.max(Math.cos(v), 0), ey);
    let X = cv * pow(Math.cos(u), ex) * w / 2, Z = cv * pow(Math.sin(u), ex) * d / 2, Y = pow(Math.sin(v), ey) * h / 2;
    if (wrinkle) Y += wrinkle * (Math.sin(X * 9 + Z * 5) * .5 + Math.sin(Z * 13 - X * 4) * .35 + Math.sin(X * 23 + Z * 17) * .2) * (Y > 0 ? 1 : 0);
    p.setXYZ(i, X, Y, Z); }
  geo.computeVertexNormals(); return mesh(g, geo, m, x, y + h / 2, z);
}
export function wavy(g, w, h, m, x, y, z, folds, amp = .03) {
  const geo = new THREE.PlaneGeometry(w, h, folds * 10, 8), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + .5, v = p.getY(i) / h + .5; p.setZ(i, Math.sin(u * folds * Math.PI * 2 + Math.sin(v * 3) * .25) * amp * (.65 + .35 * (1 - v))); }
  geo.computeVertexNormals(); return mesh(g, geo, m, x, y + h / 2, z);
}
export const M = {
  honey: mat('#ffffff', { map: T.woodTex(34, 34, 66), roughness: .55 }), honeyDark: mat('#e3dcd1', { map: T.woodTex(34, 34, 66), roughness: .55 }),
  oak: mat('#ffffff', { map: T.woodTex(36, 22, 74) }), white: mat('#f3f3ef', { roughness: .5 }), offwhite: mat('#e7e4db', { roughness: .7 }), black: mat('#1b1d1f', { roughness: .55 }), dark: mat('#2a2d30'),
  chrome: mat('#c9ccce', { metalness: .9, roughness: .3 }), steel: mat('#a9acab', { metalness: .55, roughness: .38 }), steelDark: mat('#7c7f7c', { metalness: .4, roughness: .5 }),
  linen: mat('#eee9dc', { roughness: .95, side: 2 }), duvet: mat('#efe9d6', { roughness: .95 }), grey: mat('#50585e', { roughness: .95 }), greyBase: mat('#8d8a86', { roughness: .95 }),
  screen: mat('#0c1316', { roughness: .18, metalness: .2 }), glassFront: mat('#5d6a6b', { roughness: .2 }),
  gold: mat('#c39a4c', { metalness: .8, roughness: .35 }),
};
const G = () => new THREE.Group();
const sub = (g, x = 0, y = 0, z = 0) => { const s = G(); s.position.set(x, y, z); g.add(s); return s; };

export function bed() { const g = G();
  box(g, .94, .74, .035, M.white, 0, 0, -1.01, .015); box(g, .94, .42, .035, M.white, 0, 0, 1.01, .015);
  for (const s of [-1, 1]) box(g, .025, .13, 1.99, M.white, s * .455, .27, 0);
  soft(g, .86, .24, 1.9, M.greyBase, 0, .03, 0, .15, .35); box(g, .88, .16, 1.97, M.offwhite, 0, .34, 0, .05);
  soft(g, 1.01, .3, 1.72, M.duvet, 0, .36, .16, .22, .42, .014);
  soft(g, .74, .19, .44, M.duvet, 0, .5, -.76, .42, .7, .01);
  return g; }

export function bedside() { const g = G(); box(g, .55, .025, .35, M.oak, 0, .675, 0); box(g, .55, .025, .35, M.oak, 0, 0, 0); for (const s of [-1, 1]) box(g, .02, .66, .35, M.oak, s * .265, .02, 0); box(g, .51, .65, .31, M.white, 0, .025, -.01);
  for (const s of [-1, 1]) { box(g, .247, .636, .016, M.white, s * .1265, .032, .158); box(g, .1, .016, .018, M.steel, s * .068, .6, .172); } return g; }

const legs = (g, w, d, h, m) => { for (const a of [-1, 1]) for (const b of [-1, 1]) box(g, .045, h, .045, m, a * (w / 2 - .025), 0, b * (d / 2 - .025)); };
export function tall() { const g = G(), h = 1.2; legs(g, .45, .39, h, M.honey); box(g, .4, h - .1, .33, M.honeyDark, 0, .08, -.01); box(g, .5, .03, .41, M.honey, 0, h, 0);
  for (const y of [.99, .79]) { box(g, .36, .185, .02, M.honey, 0, y, .165); box(g, .27, .1, .01, M.glassFront, 0, y + .042, .173); mesh(g, new THREE.SphereGeometry(.012, 12, 8), M.chrome, 0, y + .092, .19); }
  box(g, .36, .69, .02, M.honey, 0, .085, .165); for (const [y, a] of [[.14, .24], [.45, .27]]) box(g, .27, a, .012, M.honeyDark, 0, y, .171); mesh(g, new THREE.SphereGeometry(.012, 12, 8), M.chrome, -.155, .42, .19);
  // arched mirror
  const mir = sub(g, 0, h + .03, -.06), arch = (w, hh) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, hh - w * .75); s.bezierCurveTo(w, hh, w * .4, hh, 0, hh); s.bezierCurveTo(-w * .4, hh, -w, hh, -w, hh - w * .75); return s; };
  const fr = arch(.18, .55); fr.holes.push(arch(.14, .5)); const f = mesh(mir, new THREE.ExtrudeGeometry(fr, { depth: .02, bevelSize: .008, bevelThickness: .008, bevelSegments: 2, curveSegments: 20 }), M.chrome);
  const glass = mesh(mir, new THREE.ShapeGeometry(arch(.15, .52), 20), mat('#dfe8ea', { metalness: 1, roughness: .06, side: 2 }), 0, .01, .012); glass.castShadow = false; mir.rotation.x = -.13;
  g.userData.mir = mir; return g; }

export function sideboard() { const g = G(), h = .585; legs(g, .8, .43, h, M.honey); box(g, .86, .03, .46, M.honey, 0, h, 0); box(g, .72, h - .08, .02, M.honeyDark, 0, .06, -.2);
  for (const s of [-1, 1]) box(g, .02, h - .1, .38, M.honey, s * .37, .07, 0);
  box(g, .72, .02, .4, M.honey, 0, .23, 0); box(g, .72, .02, .4, M.honey, 0, .4, 0); box(g, .72, .17, .38, M.honeyDark, 0, .055, -.01); box(g, .7, .155, .02, M.honey, 0, .06, .19); box(g, .6, .09, .01, M.honeyDark, 0, .092, .198);
  for (const s of [-1, 1]) mesh(g, new THREE.SphereGeometry(.012, 12, 8), M.chrome, s * .19, .137, .212);
  const gl = sub(g, -.24, h + .03, .02); cyl(gl, .07, .09, .025, M.black); cyl(gl, .012, .018, .1, M.black, 0, .02); const ball = mesh(gl, new THREE.SphereGeometry(.145, 40, 28), mat('#fff', { map: T.globeTex(), roughness: .45 }), 0, .255, 0); ball.rotation.set(0, 3.7, .4);
  g.userData.gl = gl; return g; }

export function desk() { const g = G(); box(g, 1.1, .035, .6, M.white, 0, .705, 0, .006); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(g, .02, .02, .705, M.black, a * .49, 0, b * .24);
  const mon = sub(g, -.12, .74, -.12); mon.rotation.y = .06; box(mon, .54, .33, .022, M.black, 0, .1, 0, .008); box(mon, .515, .29, .004, M.screen, 0, .125, .012, 0); box(mon, .04, .12, .03, M.black, 0, .01, -.02); box(mon, .22, .012, .16, M.black, 0, 0, 0);
  const lap = sub(g, .33, .74, -.14); lap.rotation.y = -.32; const bd = box(lap, .46, .018, .28, mat('#4a2f22', { roughness: .5 }), 0, .16, 0); bd.rotation.x = .32; for (const s of [-1, 1]) { const l = cyl(lap, .009, .009, .19, M.chrome, s * .18, 0, -.03); l.rotation.x = .1; }
  const lp = sub(lap, -.03, .19, .01); lp.rotation.x = .32; box(lp, .31, .012, .21, M.white, 0, 0, 0); const sc = sub(lp, 0, .01, -.105); sc.rotation.x = -.42; box(sc, .31, .2, .008, M.white, 0, 0, 0); box(sc, .295, .185, .004, M.screen, 0, .008, .005, 0);
  const kb = sub(g, -.12, .742, .15); box(kb, .43, .018, .14, M.black, 0, 0, 0); const keys = mat('#33383b'); for (let r = 0; r < 4; r++) box(kb, .4, .005, .024, keys, 0, .017, -.045 + r * .03, .002);
  Object.assign(g.userData, { mon, lap, kb }); return g; }

export function chair() { const g = G(), accent = mat('#9e5a46', { roughness: .95 }), cloth = mat('#383d40', { roughness: .98 });
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5, s = sub(g); s.rotation.y = a; const l = box(s, .29, .025, .045, M.black, .15, .07, 0); l.rotation.z = -.08; mesh(s, new THREE.SphereGeometry(.03, 14, 10), M.black, .29, .03, 0); }
  cyl(g, .025, .025, .32, M.black, 0, .08); soft(g, .5, .1, .48, accent, 0, .41, .02, .3, .6); soft(g, .47, .09, .46, cloth, 0, .435, .025, .3, .6);
  const bk = sub(g, 0, .52, -.24); bk.rotation.x = -.13; soft(bk, .47, .62, .09, accent, 0, 0, -.012, .5, .45); soft(bk, .43, .59, .1, cloth, 0, .015, .008, .5, .45); box(g, .05, .2, .03, M.black, 0, .4, -.24);
  for (const s of [-1, 1]) { box(g, .035, .2, .04, M.black, s * .27, .44, 0); box(g, .07, .03, .26, M.black, s * .27, .64, .02, .014); } return g; }

export function wardrobe() { const g = G(), W = 1.475, H = 1.7, cover = sub(g), line = mat('#15181a'), zip = mat('#d9d8d2'), sx = W / 1.65;
  box(cover, W, H, .44, M.grey, 0, 0, 0, .02); box(cover, W + .02, .11, .46, M.grey, 0, H - .11, 0, .015); box(cover, W + .025, .014, .465, line, 0, H - .12, 0, .002);
  for (const x0 of [-.71, -.45, -.33, .33, .45, .7]) { const x = x0 * sx; box(cover, .034, H - .12, .008, line, x, 0, .222, .002); box(cover, .012, H - .14, .006, zip, x + .004, .01, .228, .001); }
  cover.children.forEach(c => { c.geometry = c.geometry.clone(); const p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + c.position.y, x = p.getX(i) + c.position.x; p.setX(i, p.getX(i) - (y / H) * .06); p.setY(i, p.getY(i) - (y / H) * (.03 + .03 * Math.sin((x / W + .5) * 5))); p.setZ(i, p.getZ(i) + (y / H) * .03); } c.geometry.computeVertexNormals(); });
  return g; }

export function white() { const g = G(); box(g, .8, 1.76, .53, M.white, 0, 0, -.01, .004); for (const s of [-1, 1]) { box(g, .392, 1.68, .018, M.white, s * .2, .06, .264, .004); const k = cyl(g, .022, .022, .025, M.white, s * .045, .84, .285); k.rotation.x = Math.PI / 2; } return g; }
export function fridge() { const g = G(); box(g, .55, 1.4, .52, M.steelDark, 0, .02, -.03, .015); box(g, .56, .025, .57, M.steelDark, 0, 1.415, 0, .01); box(g, .54, .92, .05, M.steel, 0, .05, .255, .015); box(g, .54, .4, .05, M.steel, 0, 1.0, .255, .015); box(g, .5, .02, .03, M.steelDark, 0, .972, .265); return g; }
export function suitcases() { const g = G(), oat = mat('#c9bca6', { roughness: .92 }), sage = mat('#7a8c7e', { roughness: .92 }), sand = mat('#dfd6c7', { roughness: .92 }); const cases = [[.72, .26, .46, oat], [.66, .24, .42, sage], [.58, .22, .38, sand]].map(([w, h, d, m]) => { const c = sub(g); box(c, w, h - .03, d, m, 0, 0, 0, .014); box(c, w + .018, .04, d + .018, M.offwhite, 0, h - .04, 0, .01); box(c, .12, .02, .012, M.steelDark, 0, h / 2 - .01, d / 2 + .006, .004); return c; }); g.userData.cases = cases; cases[1].position.y = .26; cases[2].position.y = .50; cases[1].rotation.y = .03; cases[2].rotation.y = -.04; return g; }
export function rail() { const g = G(); const w = .49; for (const s of [-1, 1]) { cyl(g, .011, .011, 1.44, M.white, s * w, .03); const f = cyl(g, .011, .011, .42, M.white, s * w, 0); f.rotation.x = Math.PI / 2; f.position.y = .02; } const t = cyl(g, .011, .011, .98, M.white); t.rotation.z = Math.PI / 2; t.position.y = 1.47;
  ['#ece8df', '#4f9478', '#1c2540', '#e9ebec', '#22262b'].forEach((c, i) => { const s = sub(g, -.28 + i * .13, .76, 0), m = mat(c, { roughness: .95 }); s.rotation.y = .25 + rnd() * .2; soft(s, .1, .64, .42, m, 0, 0, 0, .7, .4, .01); for (const k of [-1, 1]) { const a = soft(s, .08, .56, .11, m, 0, -.03, k * .23, .8, .4); a.rotation.x = -k * .1; } mesh(s, new THREE.TorusGeometry(.022, .003, 6, 14, 4.2), M.black, 0, .69, 0); }); return g; }
export function hamper() { const g = G(); box(g, .37, .48, .37, mat('#fff', { map: T.quatrefoilTex(), roughness: .95 }), 0, 0, 0, .02); box(g, .378, .19, .378, M.linen, 0, .475, 0, .02); box(g, .33, .004, .33, mat('#a8a296'), 0, .663, 0, 0); for (const s of [-1, 1]) { const t = mesh(g, new THREE.TorusGeometry(.075, .01, 8, 20, Math.PI), M.linen, 0, .55, s * .192); t.rotation.z = Math.PI; } return g; }
export function corner() { const g = G(); box(g, .42, .42, .42, M.dark, 0, 0, 0, .006); box(g, .38, .12, .012, M.black, 0, .27, .211); box(g, .1, .012, .014, M.steelDark, 0, .33, .22); return g; }
export function lamp(shade) { const g = G(); cyl(g, .012, .012, .12, M.white, 0, 0); cyl(g, .05, .055, .012, M.white); const s = mesh(g, new THREE.CylinderGeometry(.055, .085, .12, 28, 1, true), shade, 0, .19, 0); s.castShadow = false; return g; }
export function rug() { const g = G(); const m = mat('#fff', { map: T.rugTex(), roughness: 1 }); const r = mesh(g, new THREE.BoxGeometry(1.3, .009, 1.9), [m, m, m, m, m, m].map((k, i) => i === 2 ? m : mat('#2a2d30')), 0, .005, 0); r.castShadow = false; return g; }
export function matFlat(l) { const g = G(), teal = mat('#1f6b78', { roughness: 1 }), inner = mat('#2f8390', { roughness: 1 }), fr = mat('#175561', { roughness: 1 }); box(g, .68, .009, l, teal, 0, .012, 0, .002); box(g, .54, .002, l - .2, inner, 0, .0205, 0, 0); for (const s of [-1, 1]) for (let i = 0; i < 26; i++) box(g, .008, .004, .05, fr, -.32 + i * .0256, .012, s * (l / 2 + .024), 0); g.traverse(o => o.castShadow = false); return g; }
export function picture() { const g = G(); for (const [w, h, x, y] of [[1, .025, 0, .3375], [1, .025, 0, -.3375], [.025, .7, .4875, 0], [.025, .7, -.4875, 0]]) box(g, w, h, .03, M.black, x, y - h / 2, 0, .003); box(g, .96, .66, .008, mat('#c9c4b8'), 0, -.33, -.006, 0); const print = sub(g, 0, 0, .002); box(print, .94, .64, .004, mat('#efeadf'), 0, -.32, 0, 0); const p = mesh(print, new THREE.PlaneGeometry(.68, .43), mat('#fff', { map: T.harbourTex(), roughness: .6 }), 0, .01, .0035); p.castShadow = false; g.userData.print = print; return g; }
// Two-seat matte teal lounge sofa with rolled seat edges folding into the arms.
export function sofa() { const g = G(), teal = mat('#2f6b6d', { roughness: .82 }), dark = mat('#1b4244', { roughness: .9 }), under = mat('#17181a', { roughness: 1 });
  const pad = (o, w, h, d, m, x, y, z, r) => mesh(o, new RoundedBoxGeometry(w, h, d, 6, Math.min(r, h / 2.05, d / 2.05)), m, x, y + h / 2, z), curve = pts => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seam = (o, pts) => { mesh(o, new THREE.TubeGeometry(curve(pts), 60, .003, 6), dark).castShadow = false; };
  box(g, 1.5, .02, .7, under, 0, .115, 0, 0); pad(g, 1.56, .09, .76, teal, 0, .125, .01, .04); pad(g, 1.63, .14, .82, teal, 0, .2, .01, .06); // the two padded bands under the seat
  for (const x of [-.5, -.17, .17, .5]) { seam(g, [[x, .135, .387], [x, .17, .392], [x, .2, .387]]); seam(g, [[x, .22, .414], [x, .27, .4225], [x, .32, .414]]); }
  const fold = [[.56, .39, 0], [.66, .395, 0], [.755, .435, 0], [.815, .52, 0], [.785, .6, 0], [.695, .612, 0], [.6, .575, 0]], path = curve(fold), t = .045, rim = [[], []], N = 36;
  for (let i = 0; i <= N; i++) { const p = path.getPoint(i / N), q = path.getTangent(i / N); rim[0].push(new THREE.Vector2(p.x - q.y * t, p.y + q.x * t)); rim[1].push(new THREE.Vector2(p.x + q.y * t, p.y - q.x * t)); }
  const tip = path.getPoint(1), way = path.getTangent(1), a0 = Math.atan2(way.y, way.x), nose = [1, 2, 3, 4, 5].map(k => { const a = a0 + Math.PI / 2 - k * Math.PI / 6; return new THREE.Vector2(tip.x + Math.cos(a) * t, tip.y + Math.sin(a) * t); });
  const roll = toCreasedNormals(new THREE.ExtrudeGeometry(new THREE.Shape([...rim[0], ...nose, ...rim[1].reverse()]), { depth: .78, bevelEnabled: true, bevelSize: .036, bevelThickness: .045, bevelSegments: 6, curveSegments: 1 }), 1);
  for (const s of [-1, 1]) {
    pad(g, .61, .17, .74, teal, s * .306, .305, .085, .07); seam(g, [[s * .02, .4, .449], [s * .3, .4, .4565], [s * .58, .4, .449]]); // seat
    const a = sub(g, 0, 0, 0); a.rotation.y = s < 0 ? Math.PI : 0; mesh(a, roll, teal, 0, 0, s < 0 ? -.408 : -.372); seam(g, fold.map(([x, y]) => [s * x, y, .4535]));
    const b = sub(g, s * .4, .4, -.24); b.rotation.x = -.17; soft(b, .84, .36, .27, teal, 0, -.03, 0, .35, .5, .012); soft(b, .85, .3, .31, teal, 0, .2, -.01, .35, .55, .016); // back cushion with the folded head part
    for (const z of [-.3, .3]) { box(g, .055, .012, .16, M.steel, s * .6, .112, z, .003); const l = box(g, .05, .12, .012, M.steel, s * .6, .02, z + Math.sign(z) * .06, .003); l.rotation.x = Math.sign(z) * -.35; const f = cyl(g, .026, .026, .07, M.chrome, s * .6, 0, z + Math.sign(z) * .085); f.rotation.z = Math.PI / 2; f.position.y = .026; }
  }
  pad(g, 1.56, .5, .13, teal, 0, .22, -.365, .05); return g; }
