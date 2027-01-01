import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from './textures.js';
const { rnd } = T;
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...o });
export const mesh = (g, geo, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; g.add(k); return k; };
// Box placed by its bottom centre.
export const box = (g, w, h, d, m, x = 0, y = 0, z = 0, r = .006) => mesh(g, r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z);
export const cyl = (g, r1, r2, h, m, x = 0, y = 0, z = 0, n = 20) => mesh(g, new THREE.CylinderGeometry(r1, r2, h, n), m, x, y + h / 2, z);
const pow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
// Superellipsoid: cushions, duvet, garments.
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
  walnut: mat('#ffffff', { map: T.woodTex(26, 38, 34), roughness: .52 }), walnutDark: mat('#d8cfc4', { map: T.woodTex(26, 36, 26), roughness: .55 }),
  birch: mat('#ffffff', { map: T.woodTex(36, 36, 76), roughness: .58 }), oak: mat('#ffffff', { map: T.woodTex(32, 34, 62), roughness: .56 }),
  white: mat('#f4f2ec', { roughness: .55 }), sageCream: mat('#dde2d8', { roughness: .58 }), cream: mat('#ede7d9', { roughness: .42 }),
  charcoal: mat('#2b3034', { roughness: .55 }), black: mat('#1c1e20', { roughness: .55 }), dark: mat('#2c3033'),
  brass: mat('#c7a255', { metalness: .82, roughness: .32 }), chrome: mat('#cdd1d3', { metalness: .88, roughness: .28 }),
  steel: mat('#9da2a5', { metalness: .55, roughness: .38 }), steelDark: mat('#5b6166', { metalness: .45, roughness: .48 }),
  linen: mat('#f1ece1', { roughness: .95, side: 2 }), duvet: mat('#f4efe5', { roughness: .95 }), terracotta: mat('#bd6648', { roughness: .92 }),
  sage: mat('#6a7f6d', { roughness: .88 }), forest: mat('#3a5c4e', { roughness: .92 }), ochre: mat('#cf943a', { roughness: .88 }),
  screen: mat('#0c1418', { roughness: .18, metalness: .2 }), rattan: mat('#fff', { map: T.rattanTex(), roughness: .92 }),
};
const G = () => new THREE.Group();
const sub = (g, x = 0, y = 0, z = 0) => { const s = G(); s.position.set(x, y, z); g.add(s); return s; };
const taperedLegs = (g, w, d, h, m, r = .02) => { for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(g, r * 1.25, r * .75, h, m, a * (w / 2 - .06), 0, b * (d / 2 - .06)); };

// 1.20 x 2.00 x 0.78 walnut slatted platform bed with cream duvet and terracotta throw.
export function bed() {
  const g = G();
  taperedLegs(g, 1.12, 1.92, .16, M.walnutDark, .026);
  box(g, 1.20, .14, 2.00, M.walnut, 0, .15, 0, .01);
  // Slatted walnut headboard
  box(g, 1.20, .06, .04, M.walnut, 0, .72, -.98, .008);
  for (const s of [-1, 1]) box(g, .05, .58, .04, M.walnut, s * .575, .2, -.98, .006);
  for (let i = -6; i <= 6; i++) box(g, .045, .48, .022, M.walnutDark, i * .082, .25, -.98, .003);
  box(g, 1.14, .16, 1.92, M.white, 0, .28, .01, .04);
  soft(g, 1.20, .24, 1.56, M.duvet, 0, .33, .20, .22, .44, .014);
  soft(g, 1.26, .16, .52, M.terracotta, 0, .43, .72, .22, .42, .008);
  for (const s of [-1, 1]) soft(g, .50, .16, .38, M.linen, s * .28, .44, -.72, .42, .72, .01);
  return g;
}

// 0.46 x 0.46 x 0.56 slatted walnut bedside table with brass pull.
export function bedside() {
  const g = G();
  taperedLegs(g, .42, .42, .16, M.walnutDark, .016);
  box(g, .46, .025, .46, M.walnut, 0, .535, 0, .005);
  box(g, .46, .025, .46, M.walnut, 0, .16, 0, .004);
  for (const s of [-1, 1]) box(g, .025, .36, .46, M.walnut, s * .2175, .18, 0, .004);
  box(g, .42, .35, .02, M.walnutDark, 0, .185, -.22, .002);
  box(g, .41, .16, .02, M.birch, 0, .365, .218, .004);
  mesh(g, new THREE.SphereGeometry(.014, 14, 10), M.brass, 0, .445, .238);
  return g;
}

// 0.80 x 0.34 x 1.72 open 5-tier walnut bookcase with books, vase, and bin.
export function tall() {
  const g = G(), w = .80, d = .34, h = 1.72, t = .024;
  for (const s of [-1, 1]) box(g, t, h, d, M.walnut, s * (w - t) / 2, 0, 0, .004);
  const ys = [.08, .44, .80, 1.16, 1.50, h - t];
  for (const y of ys) box(g, w - t, t, d, M.walnut, 0, y, 0, .003);
  const bookCols = ['#c86f4c', '#3b5c50', '#d4a346', '#2f4950', '#e8dfd1', '#8b5e3c', '#6a7f6d'];
  for (const [row, startX] of [[1, -.28], [2, -.12], [3, -.32]]) {
    let x = startX;
    for (let i = 0; i < 6; i++) {
      const bw = .032 + ((i + row) % 3) * .01, bh = .2 + ((i * 3 + row) % 4) * .025;
      box(g, bw, bh, .2, mat(bookCols[(i + row * 2) % bookCols.length], { roughness: .85 }), x, ys[row] + t, -.02, .003);
      x += bw + .006;
    }
  }
  cyl(g, .06, .048, .22, M.cream, .22, ys[2] + t, 0);
  box(g, .32, .26, .28, M.rattan, -.18, ys[0] + t, 0, .012);
  box(g, .32, .26, .28, M.rattan, .18, ys[0] + t, 0, .012);
  return g;
}

// 1.20 x 0.42 x 0.56 fluted walnut credenza with vinyl turntable and potted plant.
export function sideboard() {
  const g = G(), w = 1.20, d = .42, h = .56;
  taperedLegs(g, w - .08, d - .06, .16, M.walnutDark, .02);
  box(g, w, .40, d - .015, M.walnutDark, 0, .16, -.007, .008);
  box(g, w + .004, .025, d, M.walnut, 0, h - .025, 0, .005);
  for (let i = 0; i < 20; i++) box(g, .036, .35, .016, M.walnut, -w / 2 + .06 + i * ((w - .12) / 19), .185, d / 2 - .008, .006);
  for (const s of [-1, 1]) mesh(g, new THREE.SphereGeometry(.012, 12, 8), M.brass, s * .14, .36, d / 2 + .01);
  // Vinyl turntable
  const turntable = sub(g, -.28, h, 0);
  box(turntable, .40, .055, .32, M.charcoal, 0, 0, 0, .006);
  cyl(turntable, .13, .13, .012, M.black, -.04, .055, 0, 32);
  cyl(turntable, .04, .04, .014, M.terracotta, -.04, .055, 0, 20);
  box(turntable, .01, .01, .2, M.brass, .14, .062, -.02, .002).rotation.y = .35;
  // Ceramic potted plant
  const plant = sub(g, .36, h, 0);
  cyl(plant, .09, .075, .15, M.cream, 0, 0, 0, 20);
  cyl(plant, .08, .08, .01, mat('#3b2a1e'), 0, .142, 0, 16);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI * 2 / 12, l = mesh(plant, new THREE.SphereGeometry(.05, 10, 8), i % 2 ? M.sage : M.forest);
    l.scale.set(.6, 1.8, .18);
    const pivot = sub(plant, 0, .15, 0); pivot.rotation.order = 'YXZ'; pivot.rotation.set(.45, a, 0); l.position.y = .09; pivot.add(l);
  }
  Object.assign(g.userData, { turntable, plant });
  return g;
}

// 1.20 x 0.65 x 0.75 birch studio desk with monitor, wireless keyboard, and ceramic mug.
export function desk() {
  const g = G();
  box(g, 1.20, .035, .65, M.birch, 0, .715, 0, .008);
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const leg = cyl(g, .022, .016, .72, M.walnut, a * .50, 0, b * .24);
    leg.rotation.z = -a * .06; leg.rotation.x = b * .05;
  }
  box(g, 1.0, .04, .02, M.walnutDark, 0, .64, -.24, .004);
  const mon = sub(g, -.04, .75, -.14);
  box(mon, .62, .34, .022, M.charcoal, 0, .10, 0, .008);
  box(mon, .59, .30, .004, M.screen, 0, .12, .012, 0);
  box(mon, .04, .11, .03, M.charcoal, 0, .01, -.02);
  box(mon, .22, .012, .15, M.charcoal, 0, 0, 0);
  const kb = sub(g, -.04, .752, .14);
  box(kb, .36, .014, .12, M.white, 0, 0, 0, .004);
  for (let r = 0; r < 3; r++) box(kb, .33, .005, .022, M.steel, 0, .013, -.03 + r * .03, .002);
  const mug = sub(g, .42, .75, .10);
  cyl(mug, .04, .036, .09, M.terracotta, 0, 0, 0, 18);
  mesh(mug, new THREE.TorusGeometry(.024, .006, 8, 16, Math.PI), M.terracotta, .04, .045, 0).rotation.z = -Math.PI / 2;
  Object.assign(g.userData, { mon, kb, mug });
  return g;
}

// 0.56 x 0.56 x 0.84 forest-green upholstered studio swivel chair.
export function chair() {
  const g = G();
  for (let i = 0; i < 5; i++) {
    const s = sub(g); s.rotation.y = i * Math.PI * 2 / 5;
    box(s, .26, .024, .04, M.black, .13, .07, 0).rotation.z = -.08;
    mesh(s, new THREE.SphereGeometry(.028, 12, 10), M.black, .26, .028, 0);
  }
  cyl(g, .024, .024, .34, M.black, 0, .07);
  soft(g, .50, .10, .48, M.forest, 0, .40, .02, .32, .55);
  const bk = sub(g, 0, .50, -.20); bk.rotation.x = -.12;
  soft(bk, .48, .36, .09, M.forest, 0, 0, -.01, .45, .52);
  box(g, .045, .16, .028, M.black, 0, .38, -.20);
  for (const s of [-1, 1]) {
    box(g, .03, .18, .035, M.black, s * .25, .43, .01);
    box(g, .055, .026, .24, M.walnut, s * .25, .60, .01, .01);
  }
  return g;
}

// 1.40 x 0.56 x 1.95 architectural pale-oak sliding-door closet.
export function wardrobe() {
  const g = G(), w = 1.40, d = .56, h = 1.95;
  box(g, w, .08, d - .04, M.walnutDark, 0, 0, 0, .004);
  box(g, w, h - .08, d - .02, M.oak, 0, .08, -.01, .006);
  for (const s of [-1, 1]) {
    const z = s < 0 ? d / 2 - .016 : d / 2 - .036;
    box(g, w / 2 - .006, h - .12, .022, s < 0 ? M.oak : M.birch, s * (w / 4 - .002), .095, z, .004);
    box(g, .018, .48, .02, M.charcoal, s * .06, .88, z + .015, .003);
  }
  return g;
}

// 0.80 x 0.56 x 1.90 matte sage-cream tall double-door panel wardrobe.
export function white() {
  const g = G(), w = .80, d = .56, h = 1.90;
  box(g, w, h, d - .02, M.sageCream, 0, 0, -.01, .005);
  for (const s of [-1, 1]) {
    box(g, w / 2 - .012, h - .10, .02, M.sageCream, s * (w / 4), .06, d / 2 - .01, .004);
    cyl(g, .01, .01, .16, M.brass, s * .045, .92, d / 2 + .016, 12);
  }
  return g;
}

// 0.56 x 0.58 x 1.38 retro cream rounded mini-fridge.
export function fridge() {
  const g = G();
  box(g, .56, 1.36, .52, M.cream, 0, .02, -.03, .04);
  box(g, .54, .88, .06, M.cream, 0, .05, .25, .03);
  box(g, .54, .38, .06, M.cream, 0, .96, .25, .03);
  for (const y of [1.05, .64]) cyl(g, .012, .012, .16, M.chrome, -.20, y, .295, 12);
  return g;
}

// 3 neat woven linen & birch storage crates stacked on top of the tall wardrobe.
export function suitcases() {
  const g = G(), cols = [M.linen, M.sage, M.birch];
  const sizes = [[.68, .22, .44], [.62, .20, .40], [.54, .18, .36]];
  let y = 0;
  const cases = sizes.map(([w, h, d], i) => {
    const c = sub(g, 0, y, 0);
    box(c, w, h - .025, d, cols[i], 0, 0, 0, .012);
    box(c, w + .01, .025, d + .01, M.walnut, 0, h - .025, 0, .006);
    box(c, .12, .03, .014, M.charcoal, 0, h / 2 - .015, d / 2 + .004, .004);
    y += h;
    return c;
  });
  cases[1].rotation.y = .04; cases[2].rotation.y = -.05;
  g.userData.cases = cases;
  return g;
}

// 0.96 x 0.44 x 1.56 matte-black A-frame coat rack with oak lower shelf.
export function rail() {
  const g = G(), w = .46;
  for (const s of [-1, 1]) {
    const fl = cyl(g, .011, .011, 1.52, M.charcoal, s * w, .02, .12); fl.rotation.x = -.12;
    const bl = cyl(g, .011, .011, 1.52, M.charcoal, s * w, .02, -.12); bl.rotation.x = .12;
  }
  box(g, .92, .024, .34, M.oak, 0, .14, 0, .004);
  const bar = cyl(g, .012, .012, .94, M.charcoal); bar.rotation.z = Math.PI / 2; bar.position.y = 1.52;
  ['#e9e2d4', '#bd6648', '#506458', '#d4a346', '#2e3538'].forEach((c, i) => {
    const s = sub(g, -.26 + i * .13, .82, 0), m = mat(c, { roughness: .95 }); s.rotation.y = .2 + rnd() * .2;
    soft(s, .09, .62, .38, m, 0, 0, 0, .7, .4, .008);
    mesh(s, new THREE.TorusGeometry(.02, .003, 6, 14, 4.2), M.brass, 0, .67, 0);
  });
  return g;
}

// 0.40 x 0.40 x 0.62 cylindrical woven seagrass / rattan basket.
export function hamper() {
  const g = G();
  cyl(g, .20, .17, .60, M.rattan, 0, 0, 0, 28);
  mesh(g, new THREE.TorusGeometry(.195, .015, 10, 28), M.walnut, 0, .60, 0).rotation.x = Math.PI / 2;
  cyl(g, .18, .18, .02, mat('#8f7553', { roughness: .95 }), 0, .55, 0, 24);
  return g;
}

// 0.50 x 0.50 x 0.48 round oak accent table on 3 splayed tapered legs.
export function corner() {
  const g = G();
  cyl(g, .25, .25, .032, M.oak, 0, .448, 0, 32);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3, p = sub(g, Math.cos(a) * .16, 0, Math.sin(a) * .16);
    p.rotation.y = -a;
    cyl(p, .02, .014, .46, M.walnut, 0, 0, 0, 14).rotation.z = -.12;
  }
  return g;
}

export function lamp(shade) {
  const g = G();
  soft(g, .14, .18, .14, M.cream, 0, 0, 0, .9, .75);
  cyl(g, .01, .01, .09, M.brass, 0, .16, 0, 12);
  const s = mesh(g, new THREE.CylinderGeometry(.07, .12, .14, 28, 1, true), shade, 0, .30, 0);
  s.castShadow = false;
  return g;
}

// 1.60 x 2.20 Bauhaus geometric woven rug.
export function rug() {
  const g = G(), m = mat('#fff', { map: T.rugTex(), roughness: 1 });
  const r = mesh(g, new THREE.BoxGeometry(1.60, .01, 2.20), [m, m, m, m, m, m].map((k, i) => i === 2 ? m : mat('#5f766a')), 0, .005, 0);
  r.castShadow = false;
  return g;
}

// 0.72 x l warm braided natural jute runner mat.
export function matFlat(l) {
  const g = G(), trim = mat('#8f7047', { roughness: 1 });
  box(g, .72, .009, l, M.rattan, 0, .012, 0, .003);
  for (const s of [-1, 1]) box(g, .72, .0095, .04, trim, 0, .012, s * (l / 2 - .02), .002);
  g.traverse(o => { o.castShadow = false; });
  return g;
}

// 0.90 x 0.03 x 0.68 oak-framed mid-century botanical & sun print.
export function picture() {
  const g = G();
  for (const [w, h, x, y] of [[.90, .025, 0, .3275], [.90, .025, 0, -.3275], [.025, .68, .4375, 0], [.025, .68, -.4375, 0]]) box(g, w, h, .03, M.oak, x, y - h / 2, 0, .003);
  box(g, .86, .64, .008, M.white, 0, -.32, -.006, 0);
  const print = sub(g, 0, 0, .002);
  box(print, .85, .63, .004, M.linen, 0, -.315, 0, 0);
  const p = mesh(print, new THREE.PlaneGeometry(.72, .52), mat('#fff', { map: T.artTex(), roughness: .65 }), 0, 0, .0035);
  p.castShadow = false;
  g.userData.print = print;
  return g;
}

// 1.66 x 0.84 x 0.80 ochre mid-century 2-seat loveseat with track arms and sage bolster.
export function sofa() {
  const g = G(), w = 1.66, d = .84;
  taperedLegs(g, w - .12, d - .12, .16, M.walnutDark, .022);
  box(g, w - .04, .12, d - .04, M.walnut, 0, .15, 0, .012);
  for (const s of [-1, 1]) {
    box(g, .14, .40, d - .02, M.ochre, s * (w / 2 - .07), .25, 0, .03);
    soft(g, .68, .16, .70, M.ochre, s * .345, .26, .04, .28, .55);
    const bk = sub(g, s * .345, .44, -.26); bk.rotation.x = -.16;
    soft(bk, .68, .38, .20, M.ochre, 0, 0, 0, .32, .55, .008);
  }
  box(g, w - .26, .52, .14, M.ochre, 0, .25, -.34, .03);
  const bolster = cyl(g, .08, .08, .44, M.sage, -.56, .28, .12, 20);
  bolster.rotation.x = Math.PI / 2;
  return g;
}
