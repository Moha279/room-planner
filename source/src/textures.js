import * as THREE from 'three';
let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const rr = (a, b) => a + rnd() * (b - a);
function tex(w, h, draw, { srgb = true, repeat } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const grain = (g, x, y, w, h, n, a, horiz = true) => {
  for (let i = 0; i < n; i++) { g.strokeStyle = `rgba(80,42,12,${rr(a * .3, a)})`; g.lineWidth = rr(.5, 1.6); g.beginPath();
    if (horiz) { const yy = y + rnd() * h; g.moveTo(x, yy); g.bezierCurveTo(x + w * .3, yy + rr(-3, 3), x + w * .6, yy + rr(-3, 3), x + w, yy + rr(-2, 2)); }
    else { const xx = x + rnd() * w; g.moveTo(xx, y); g.bezierCurveTo(xx + rr(-3, 3), y + h * .3, xx + rr(-3, 3), y + h * .6, xx + rr(-2, 2), y + h); }
    g.stroke(); }
};
export const floorTex = () => tex(1360, 1880, (g, w, h) => {
  const s = 27; for (let y = 0; y < h; y += s) for (let x = -rr(0, 200); x < w;) { const l = rr(120, 230);
    g.fillStyle = `hsl(${rr(33, 37)},${rr(30, 38)}%,${rr(68, 77)}%)`; g.fillRect(x, y, l, s); grain(g, x, y, l, s, 5, .08);
    g.fillStyle = 'rgba(110,92,68,.12)'; g.fillRect(x, y, 1.2, s); x += l; }
  g.fillStyle = 'rgba(100,82,60,.18)'; for (let y = 0; y < h; y += s * 3) g.fillRect(0, y, w, 1.1);
});
export const ceilTex = () => tex(512, 512, (g, w, h) => {
  g.fillStyle = '#f3f1eb'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2000; i++) { const v = rnd() > .5 ? 255 : 225; g.fillStyle = `rgba(${v},${v},${v},.08)`; g.fillRect(rnd() * w, rnd() * h, rr(2, 6), rr(2, 6)); }
});
export const plasterBump = () => tex(512, 512, (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5200; i++) { const v = rnd() > .5 ? 255 : 0; g.strokeStyle = `rgba(${v},${v},${v},${rr(.05, .22)})`; g.lineWidth = rr(1, 2.5);
    const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-2, 2), y + rr(4, 22)); g.stroke(); }
}, { srgb: false, repeat: [3, 2.4] });
export const woodTex = (hue, sat, lig) => tex(256, 512, (g, w, h) => {
  g.fillStyle = `hsl(${hue},${sat}%,${lig}%)`; g.fillRect(0, 0, w, h); grain(g, 0, 0, w, h, 90, .16, false);
});
export const rugTex = () => tex(768, 1152, (g, w, h) => {
  const im = g.createImageData(w, h), band = h / 12;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const bx = Math.min(x, w - x), by = Math.min(y, h - y), row = Math.floor(y / band);
    const stripe = (y % band) < 16 && row > 0 && row < 11, frame = bx < 22 || by < 26;
    const n = (rnd() - .5) * 14, i = (y * w + x) * 4;
    const rgb = frame ? [134, 150, 140] : stripe ? [102, 126, 122] : [229, 223, 210];
    im.data[i] = rgb[0] + n; im.data[i + 1] = rgb[1] + n; im.data[i + 2] = rgb[2] + n; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0);
});
export const quatrefoilTex = () => tex(256, 256, (g, w, h) => {
  g.fillStyle = '#4b4e50'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e9e5dc'; g.lineWidth = 4; const s = 64;
  for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) { const x = i * s + (j % 2 ? s / 2 : 0) + s / 2, y = j * s * .8 + s / 2, r = 15;
    g.beginPath(); g.arc(x, y - r, r, Math.PI, 0); g.arc(x + r, y, r, -Math.PI / 2, Math.PI / 2); g.arc(x, y + r, r, 0, Math.PI); g.arc(x - r, y, r, Math.PI / 2, Math.PI * 1.5); g.closePath(); g.stroke(); }
});
export const harbourTex = () => tex(800, 520, (g, w, h) => {
  const sky = g.createLinearGradient(0, 0, 0, h * .68); sky.addColorStop(0, '#c8d6d8'); sky.addColorStop(1, '#f0ebe0'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#d9b58b'; g.beginPath(); g.arc(w * .72, h * .28, 52, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#6f8b8e'; g.beginPath(); g.moveTo(0, h * .68); g.quadraticCurveTo(w * .28, h * .34, w * .58, h * .68); g.closePath(); g.fill();
  g.fillStyle = '#4f6d72'; g.beginPath(); g.moveTo(w * .3, h * .68); g.quadraticCurveTo(w * .68, h * .4, w, h * .68); g.closePath(); g.fill();
  g.fillStyle = '#9db1b0'; g.fillRect(0, h * .68, w, h * .32);
  g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 18; i++) g.fillRect(rnd() * w, h * .7 + rnd() * h * .26, rr(40, 120), rr(2, 4));
});
const LAND = [ // rough lon,lat outlines, enough to read as a globe
  [[-17, 15], [-10, 30], [0, 36], [11, 37], [20, 32], [33, 31], [43, 12], [51, 12], [40, -4], [40, -16], [33, -27], [20, -35], [12, -17], [9, 4], [-8, 5]],
  [[-10, 37], [-9, 43], [0, 47], [5, 53], [10, 58], [6, 62], [20, 70], [40, 67], [70, 72], [105, 77], [140, 73], [178, 68], [160, 60], [142, 54], [128, 40], [121, 30], [108, 20], [105, 9], [98, 16], [90, 22], [80, 9], [73, 20], [60, 25], [51, 25], [57, 18], [44, 13], [35, 30], [36, 36], [27, 37], [22, 38], [13, 45], [3, 43]],
  [[-165, 65], [-125, 70], [-95, 72], [-80, 68], [-60, 53], [-66, 45], [-80, 32], [-81, 25], [-97, 26], [-96, 17], [-83, 10], [-105, 21], [-122, 36], [-125, 48], [-150, 60]],
  [[-80, 8], [-62, 10], [-50, 0], [-35, -7], [-40, -22], [-56, -35], [-66, -45], [-70, -54], [-74, -45], [-71, -20], [-81, -5]],
  [[114, -22], [130, -12], [142, -11], [153, -27], [146, -39], [131, -32], [116, -34]], [[-45, 60], [-22, 70], [-30, 82], [-60, 80], [-52, 66]],
  [[95, 5], [105, -6], [118, -8], [118, 5], [109, 2]], [[131, -2], [150, -9], [140, -8]], [[44, -14], [50, -16], [46, -25]], [[132, 34], [141, 41], [140, 36]], [[-5, 50], [1, 52], [-4, 58]],
  [[-180, -72], [180, -72], [180, -90], [-180, -90]] ];
export const globeTex = () => tex(1024, 512, (g, w, h) => {
  g.fillStyle = '#2c7fb0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.16)'; for (let i = 0; i < 24; i++) { g.beginPath(); g.moveTo(i * w / 24, 0); g.lineTo(i * w / 24, h); g.moveTo(0, i * h / 12); g.lineTo(w, i * h / 12); g.stroke(); }
  g.lineJoin = 'round'; for (const p of LAND) { g.beginPath(); p.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo']((a + 180) / 360 * w, (90 - b) / 180 * h)); g.closePath(); g.fillStyle = '#cdbd93'; g.strokeStyle = '#8d7f5b'; g.lineWidth = 3; g.fill(); g.stroke(); }
});
export const blobTex = () => tex(128, 128, (g, w, h) => { g.filter = 'blur(12px)'; g.fillStyle = '#000'; g.fillRect(24, 24, w - 48, h - 48); });
export const skyTex = (mode) => tex(512, 512, (g, w, h) => {
  const s = { day: ['#8fc0dd', '#e8f2f4', '#8d9a96', '#74817c'], evening: ['#5d6f93', '#f2b27a', '#4b4a56', '#3a3a46'], night: ['#0a1420', '#1c2f42', '#0a1119', '#0a1119'] }[mode];
  const sky = g.createLinearGradient(0, 0, 0, h * .8); sky.addColorStop(0, s[0]); sky.addColorStop(1, s[1]); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  seed = 99; for (const [y, c] of [[.66, s[2]], [.76, s[3]]]) { g.fillStyle = c; for (let x = -20; x < w;) { const bw = rr(50, 110), top = y * h - rr(0, 34); g.beginPath(); g.moveTo(x, h); g.lineTo(x, top); g.lineTo(x + bw / 2, top - rr(12, 34)); g.lineTo(x + bw, top); g.lineTo(x + bw, h); g.fill();
    if (mode !== 'day') { const f = g.fillStyle; g.fillStyle = '#ffcf7d'; for (let k = 0; k < 4; k++) if (rnd() > .45) g.fillRect(x + rr(8, bw - 14), top + rr(8, 90), 6, 9); g.fillStyle = f; } x += bw; } }
});
