// Turns an item you added into 3D: from the building kit, from Gemini's parts, or (rug, picture, cut-out) from the photo itself.
import * as THREE from 'three';
import { rim, tones, cut, plainColour } from './cutout.js';
import { BOXY } from './item.js';
import { make } from './kit.js';
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const paint = async img => { const i = await load(img), c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d', { willReadFrequently: true }).drawImage(i, 0, 0); return c; };
const solid = c => { const { width: w, height: h } = c, px = c.getContext('2d').getImageData(0, 0, w, h).data; return { px, keep: Uint8Array.from({ length: w * h }, (_, i) => +(px[i * 4 + 3] > 127)), w, h }; };
const skin = c => { const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; return new THREE.MeshStandardMaterial({ map, alphaTest: .5, roughness: .8 }); };
export const WOOD = '#b98a5a';
export async function build(group, r) {
  const { type, kind, size: [w, d, h], photos } = r, main = photos.find(p => p.side === 'front') || photos[0], low = kind === 'wall' ? -h / 2 : 0; // things on a wall hang from their middle
  const cover = main && await paint(main.img), found = cover && !r.color ? (q => tones(q.px, plainColour(q.px, q.w, q.h) ? cut(q.px, q.w, q.h) : q.keep, q.w, q.h))(solid(cover)) : [], color = r.color || found[0] || WOOD, color2 = r.color2 || found[1] || WOOD;
  if (type === 'rug') { const m = cover ? skin(cover) : new THREE.MeshStandardMaterial({ color, roughness: 1 }), k = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); k.rotation.x = -Math.PI / 2; k.position.y = .016; k.receiveShadow = true; group.add(k); }
  else if (!r.parts && cover && (type === 'cutout' || type === 'picture')) standee(group, cover, w, d, h, low);
  else {
    make(group, { ...r, type: ['cutout', 'picture'].includes(type) ? 'box' : type, color, color2 }).position.y += low;
    if (BOXY.includes(type) && !r.parts) for (const p of photos) { // straight photos go on the sides they show
      const side = p.side === 'ref' && type === 'box' && photos.every(o => o.side === 'ref') && p === photos[0] ? 'front' : p.side, e = .012, at = { front: [w, h, 0, 0, d / 2 + e, 0, 0], back: [w, h, 0, 0, -d / 2 - e, 0, Math.PI], left: [d, h, -w / 2 - e, 0, 0, 0, -Math.PI / 2], right: [d, h, w / 2 + e, 0, 0, 0, Math.PI / 2], top: [w, d, 0, h / 2 + e, 0, -Math.PI / 2, 0] }[side];
      if (!at) continue; const k = new THREE.Mesh(new THREE.PlaneGeometry(at[0], at[1]), skin(await paint(p.img))); k.position.set(at[2], low + h / 2 + at[3], at[4]); k.rotation.set(at[5], at[6], 0); k.receiveShadow = true; group.add(k);
    }
  }
  const mats = new Set(); group.traverse(o => { if (o.isMesh) mats.add(o.material); }); return [...mats];
}
// The outline of the item, as thick as the width you typed. Only good for thin things seen straight from the front.
function standee(group, c, w, d, h, low) {
  const q = solid(c), { gw, gh, steps } = rim(q.keep, q.w, q.h), P = [], N = [], U = [], m = skin(c), side = m.clone(); side.alphaTest = 0;
  const add = geo => { const k = new THREE.Mesh(geo, geo.isBufferGeometry && geo.type === 'PlaneGeometry' ? m : side); k.castShadow = k.receiveShadow = true; group.add(k); return k; };
  for (const s of [1, -1]) { const k = add(new THREE.PlaneGeometry(w, h)); k.position.set(0, low + h / 2, s * d / 2); if (s < 0) { k.rotation.y = Math.PI; const uv = k.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); } }
  for (const [i, j, s] of steps) {
    const x1 = (i / gw - .5) * w, x2 = ((i + 1) / gw - .5) * w, y2 = low + (1 - j / gh) * h, y1 = low + (1 - (j + 1) / gh) * h, z = d / 2;
    const [n, a, b] = { L: [[-1, 0, 0], [x1, y2], [x1, y1]], R: [[1, 0, 0], [x2, y1], [x2, y2]], T: [[0, 1, 0], [x2, y2], [x1, y2]], B: [[0, -1, 0], [x1, y1], [x2, y1]] }[s];
    for (const [p, zz] of [[a, z], [a, -z], [b, -z], [a, z], [b, -z], [b, z]]) { P.push(p[0], p[1], zz); N.push(...n); U.push((i + .5) / gw, 1 - (j + .5) / gh); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); add(geo);
}
