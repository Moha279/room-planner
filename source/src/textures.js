import * as THREE from 'three';
let seed = 13;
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
  for (let i = 0; i < n; i++) { g.strokeStyle = `rgba(88,52,22,${rr(a * .3, a)})`; g.lineWidth = rr(.5, 1.5); g.beginPath();
    if (horiz) { const yy = y + rnd() * h; g.moveTo(x, yy); g.bezierCurveTo(x + w * .3, yy + rr(-2, 2), x + w * .6, yy + rr(-2, 2), x + w, yy + rr(-2, 2)); }
    else { const xx = x + rnd() * w; g.moveTo(xx, y); g.bezierCurveTo(xx + rr(-2, 2), y + h * .3, xx + rr(-2, 2), y + h * .6, xx + rr(-2, 2), y + h); }
    g.stroke(); }
};
// Warm herringbone oak parquet flooring.
export const floorTex = () => tex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#d8be98'; g.fillRect(0, 0, w, h);
  const bw = 96, bh = 28, cols = Math.ceil(w / bw) + 2, rows = Math.ceil(h / bh) + 2;
  for (let r = -2; r < rows; r++) for (let c = -2; c < cols; c++) {
    const flip = (c + r) & 1;
    g.save();
    g.translate(c * (bw * .72), r * bh + (c & 1 ? bh * .5 : 0));
    g.rotate(flip ? Math.PI / 4 : -Math.PI / 4);
    g.fillStyle = `hsl(${rr(30, 36)},${rr(36, 46)}%,${rr(62, 74)}%)`;
    g.fillRect(-bw / 2, -bh / 2, bw - 1, bh - 1);
    grain(g, -bw / 2, -bh / 2, bw - 1, bh - 1, 4, .09, true);
    g.strokeStyle = 'rgba(92,64,36,.16)'; g.lineWidth = 1; g.strokeRect(-bw / 2, -bh / 2, bw - 1, bh - 1);
    g.restore();
  }
});
export const ceilTex = () => tex(512, 512, (g, w, h) => {
  g.fillStyle = '#f6f3ee'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1600; i++) { const v = rnd() > .5 ? 255 : 230; g.fillStyle = `rgba(${v},${v},${v},.07)`; g.fillRect(rnd() * w, rnd() * h, rr(2, 6), rr(2, 6)); }
});
export const plasterBump = () => tex(512, 512, (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4800; i++) { const v = rnd() > .5 ? 255 : 0; g.strokeStyle = `rgba(${v},${v},${v},${rr(.05, .2)})`; g.lineWidth = rr(1, 2.2);
    const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-2, 2), y + rr(4, 20)); g.stroke(); }
}, { srgb: false, repeat: [3, 2.4] });
export const woodTex = (hue, sat, lig) => tex(256, 512, (g, w, h) => {
  g.fillStyle = `hsl(${hue},${sat}%,${lig}%)`; g.fillRect(0, 0, w, h); grain(g, 0, 0, w, h, 90, .18, false);
});
// Bauhaus geometric woven rug in cream, terracotta, ochre, and sage-slate.
export const rugTex = () => tex(768, 1056, (g, w, h) => {
  g.fillStyle = '#eee6d6'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#5f766a'; g.fillRect(36, 36, w * .44, h * .34);
  g.fillStyle = '#c86f4c'; g.beginPath(); g.arc(w * .74, h * .28, w * .22, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#d4a346'; g.fillRect(w * .38, h * .44, w * .56, h * .22);
  g.fillStyle = '#334c54'; g.beginPath(); g.moveTo(36, h * .56); g.arc(36 + w * .26, h * .76, w * .26, Math.PI, 0); g.lineTo(36 + w * .52, h - 36); g.lineTo(36, h - 36); g.closePath(); g.fill();
  g.strokeStyle = '#d8cdba'; g.lineWidth = 10; g.strokeRect(20, 20, w - 40, h - 40);
  const im = g.getImageData(0, 0, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, n = (rnd() - .5) * 14 + (x % 4 === 0 ? -5 : 4);
    im.data[i] += n; im.data[i + 1] += n; im.data[i + 2] += n;
  }
  g.putImageData(im, 0, 0);
});
// Natural cross-woven seagrass / rattan texture for storage basket.
export const rattanTex = () => tex(256, 256, (g, w, h) => {
  g.fillStyle = '#c9a672'; g.fillRect(0, 0, w, h);
  const s = 16;
  for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
    const even = ((x / s) + (y / s)) & 1;
    g.fillStyle = even ? '#d5b583' : '#b28e5c';
    g.fillRect(x + 1, y + 1, s - 2, s - 2);
    g.fillStyle = even ? 'rgba(255,245,220,.25)' : 'rgba(65,40,16,.2)';
    g.fillRect(even ? x + 1 : x + 4, even ? y + 4 : y + 1, even ? s - 2 : 3, even ? 3 : s - 2);
  }
});
// Mid-century geometric sun and botanical arch print.
export const artTex = () => tex(720, 540, (g, w, h) => {
  g.fillStyle = '#f2eadc'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#d4a346'; g.beginPath(); g.arc(w * .68, h * .34, 88, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#c86f4c'; g.beginPath(); g.arc(w * .34, h * .82, 210, Math.PI, 0); g.lineTo(w * .34 + 210, h); g.lineTo(w * .34 - 210, h); g.closePath(); g.fill();
  g.fillStyle = '#4e6c5c'; g.beginPath(); g.ellipse(w * .6, h * .64, 52, 130, -.25, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#2f4950'; g.beginPath(); g.ellipse(w * .45, h * .72, 42, 105, .35, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#f2eadc'; g.lineWidth = 4; g.beginPath(); g.moveTo(w * .6, h * .42); g.lineTo(w * .57, h * .9); g.stroke();
});
export const blobTex = () => tex(128, 128, (g, w, h) => { g.filter = 'blur(12px)'; g.fillStyle = '#000'; g.fillRect(24, 24, w - 48, h - 48); });
export const skyTex = (mode) => tex(512, 512, (g, w, h) => {
  const s = { day: ['#7fb7d4', '#ebf3ef', '#7f9c88', '#5c7865'], evening: ['#5a628d', '#f4b07e', '#4c4654', '#332f3a'], night: ['#091224', '#1d2d4a', '#0c1522', '#080e18'] }[mode];
  const sky = g.createLinearGradient(0, 0, 0, h * .82); sky.addColorStop(0, s[0]); sky.addColorStop(1, s[1]); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  if (mode === 'night') {
    seed = 42; g.fillStyle = 'rgba(255,250,230,.85)';
    for (let i = 0; i < 45; i++) { const r = rr(.8, 2.1); g.beginPath(); g.arc(rnd() * w, rnd() * h * .55, r, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#f4edd2'; g.beginPath(); g.arc(w * .74, h * .24, 22, 0, Math.PI * 2); g.fill();
  }
  // Soft rolling park hills and distant flat-roof studio skyline.
  g.fillStyle = s[2]; g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w * .24, h * .54, w * .54, h * .68); g.quadraticCurveTo(w * .8, h * .52, w, h * .66); g.lineTo(w, h); g.closePath(); g.fill();
  seed = 77; g.fillStyle = s[3];
  for (let x = -10; x < w;) {
    const bw = rr(36, 74), top = h * .76 - rr(8, 48);
    g.fillRect(x, top, bw - 3, h - top);
    if (mode !== 'day') { g.fillStyle = '#ffd588'; for (let wy = top + 12; wy < h - 18; wy += 18) for (let wx = x + 8; wx < x + bw - 14; wx += 14) if (rnd() > .55) g.fillRect(wx, wy, 6, 8); g.fillStyle = s[3]; }
    x += bw;
  }
});
