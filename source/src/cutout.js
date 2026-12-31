// Picture work on raw pixels (RGBA). No browser code here, so node can test it.
const far = (px, i, c) => Math.hypot(px[i] - c[0], px[i + 1] - c[1], px[i + 2] - c[2]);
function* edge(w, h) { for (let x = 0; x < w; x++) { yield x; yield (h - 1) * w + x; } for (let y = 1; y < h - 1; y++) { yield y * w; yield y * w + w - 1; } }
// The colour around the item, or null when the picture has a busy background.
export function plainColour(px, w, h) {
  const at = [...edge(w, h)], mid = k => at.map(i => px[i * 4 + k]).sort((a, b) => a - b)[at.length >> 1], c = [mid(0), mid(1), mid(2)];
  return at.filter(i => px[i * 4 + 3] < 20 || far(px, i * 4, c) < 30).length > at.length * .7 ? c : null;
}
// 1 = part of the item. Only background that touches the edge goes, so white parts inside the item stay.
export function cut(px, w, h, tol = 32) {
  const keep = new Uint8Array(w * h).fill(1), c = plainColour(px, w, h), todo = [], out = i => px[i * 4 + 3] < 20 || (c && far(px, i * 4, c) < tol), visit = i => { if (keep[i] && out(i)) { keep[i] = 0; todo.push(i); } };
  for (const i of edge(w, h)) visit(i);
  while (todo.length) { const i = todo.pop(), x = i % w; if (x) visit(i - 1); if (x < w - 1) visit(i + 1); if (i >= w) visit(i - w); if (i < w * (h - 1)) visit(i + w); }
  return keep;
}
export function bounds(keep, w, h) {
  let x1 = w, y1 = h, x2 = 0, y2 = 0; for (let i = 0; i < keep.length; i++) if (keep[i]) { const x = i % w, y = (i - x) / w; x1 = Math.min(x1, x); x2 = Math.max(x2, x + 1); y1 = Math.min(y1, y); y2 = Math.max(y2, y + 1); }
  return x2 > x1 ? [x1, y1, x2, y2] : null;
}
// The outline as small steps on a grid, so a flat picture can get thickness: [column, row, side], side = L R T B.
export function rim(keep, w, h, n = 110) {
  const k = Math.min(1, n / Math.max(w, h)), gw = Math.max(1, Math.round(w * k)), gh = Math.max(1, Math.round(h * k)), steps = [];
  const on = (i, j) => i >= 0 && j >= 0 && i < gw && j < gh && !!keep[Math.floor((j + .5) * h / gh) * w + Math.floor((i + .5) * w / gw)];
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) if (on(i, j)) for (const [s, a, b] of [['L', -1, 0], ['R', 1, 0], ['T', 0, -1], ['B', 0, 1]]) if (!on(i + a, j + b)) steps.push([i, j, s]);
  return { gw, gh, steps };
}
// The main colour of the item, and a clearly different one from its lowest part (legs, pot, lamp foot).
export function tones(px, keep, w, h) {
  const b = bounds(keep, w, h), top = (from, ok) => {
    const bins = new Map(); for (let i = Math.floor(from) * w; i < keep.length; i++) if (keep[i]) { const c = [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]; if (!ok(c)) continue; const k = c.map(v => v >> 5).join(), q = bins.get(k) || [0, 0, 0, 0]; q[0]++; c.forEach((v, j) => { q[j + 1] += v; }); bins.set(k, q); }
    const best = [...bins.values()].sort((x, y) => y[0] - x[0])[0]; return best && { n: best[0], c: best.slice(1).map(v => Math.round(v / best[0])) };
  }, hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  if (!b) return [null, null];
  const main = top(b[1], () => true).c, low = b[3] - (b[3] - b[1]) * .22, second = top(low, c => Math.hypot(...c.map((v, i) => v - main[i])) > 70);
  return [hex(main), second && second.n > (b[2] - b[0]) * (b[3] - b[1]) * .002 ? hex(second.c) : null];
}
