// What an item you add is made of, and which data is allowed. No browser code here, so node can test it.
// size is always [across the front, front to back, height] in metres.
// A type has: name, places it can go, usual size in cm, and what its number counts (with the highest number).
export const TYPES = {
  sofa: ['Sofa', ['floor'], [180, 90, 85], 'Seats', 4], armchair: ['Armchair', ['floor'], [85, 85, 85]], chair: ['Chair', ['floor'], [45, 50, 85]],
  table: ['Table or desk', ['floor'], [120, 70, 74]], cabinet: ['Cabinet with doors', ['floor', 'top', 'wall'], [80, 40, 90], 'Doors', 6], drawers: ['Chest of drawers', ['floor', 'top'], [80, 45, 80], 'Drawers', 8],
  shelf: ['Shelf', ['floor', 'top', 'wall'], [80, 30, 180], 'Shelves', 8], bed: ['Bed', ['floor'], [90, 200, 50]], lamp: ['Lamp', ['floor', 'top'], [35, 35, 150]], plant: ['Plant', ['floor', 'top'], [40, 40, 90]],
  rug: ['Rug', ['flat'], [120, 180, 2]], picture: ['Picture or mirror', ['wall'], [60, 3, 80]], box: ['Other, box shape', ['floor', 'top', 'wall'], [50, 40, 50]], cutout: ['Other, flat cut-out of the photo', ['floor', 'top', 'wall'], [40, 10, 40]],
};
export const PLACES = { floor: 'On the floor', top: 'On other furniture', wall: 'On a wall', flat: 'Flat on the floor' };
export const SIDES = { ref: 'Only to show the item', front: 'Front', left: 'Left side', right: 'Right side', back: 'Back', top: 'Top' };
export const BOXY = ['cabinet', 'drawers', 'shelf', 'box']; // straight photos can be put on the sides of these
// L is the long side of things you walk along (bed, rug, mat). For the rest it is the front.
export const lengthwise = type => ['bed', 'rug', 'mat'].includes(type);
export const lwh = ([w, d, h], type) => lengthwise(type) ? [d, w, h] : [w, d, h];

const WORDS = [['armchair', /arm ?chair|sessel/i], ['table', /table|desk|tisch/i], ['drawers', /drawer|dresser|kommode/i], ['sofa', /sofa|couch|settee|loveseat|كنب/i], ['bed', /\bbed\b|bett\b/i], ['chair', /chair|stool|stuhl|hocker/i], ['shelf', /shel[fv]|regal/i], ['cabinet', /cabinet|wardrobe|cupboard|schrank/i], ['lamp', /lamp|leuchte/i], ['plant', /plant|pflanze/i], ['rug', /\brug\b|carpet|teppich/i], ['picture', /picture|poster|mirror|bild\b|spiegel/i]];
export const guess = name => WORDS.find(([, r]) => r.test(name))?.[0] || null;

// Items saved before the building kit existed: { kind, img }. They were one photo pushed backwards.
export function upgrade(r) {
  if (!r || r.type || !Array.isArray(r.size)) return r;
  const { img, ...rest } = r, [w, d, h] = r.size, named = guess(String(r.name)), sofaLike = w >= 1.1 && d >= .6 && h >= .6 && h <= 1.15;
  const type = r.kind === 'flat' ? 'rug' : r.kind === 'wall' ? 'picture' : named && TYPES[named][1].includes(r.kind === 'seat' ? 'floor' : r.kind) ? named : r.kind === 'seat' ? (w >= 1.1 ? 'sofa' : 'armchair') : img ? (sofaLike && r.kind === 'floor' ? 'sofa' : 'cutout') : 'box';
  return { ...rest, kind: r.kind === 'seat' ? 'floor' : r.kind, type, color: img ? null : r.color, color2: null, n: null, parts: null, photos: img ? [{ img, side: 'ref' }] : [] };
}

const num = (v, a, b) => Number.isFinite(v) && v >= a && v <= b, hex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c), three = (v, a, b) => Array.isArray(v) && v.length === 3 && v.every(n => num(n, a, b));
export const SHAPES = ['box', 'cushion', 'cylinder', 'ball'], AXES = ['up', 'length', 'width'];
// Checks a list of 3D parts (centimetres) and fills in what may be left out. Throws a message a person can act on.
export function checkParts(list) {
  if (!Array.isArray(list) || !list.length) throw Error('There are no parts in this answer. Ask Gemini to answer with the code block only.');
  if (list.length > 150) throw Error('These are more than 150 parts. Ask Gemini to use fewer.');
  return list.map((p, i) => {
    const bad = !p || !SHAPES.includes(p.shape) ? 'shape' : !three(p.size, .1, 500) ? 'size' : !three(p.at, -500, 500) ? 'place' : !hex(p.color) ? 'colour' : '';
    if (bad) throw Error(`Part ${i + 1} has a ${bad} I cannot use. Ask Gemini to correct part ${i + 1}.`);
    return { shape: p.shape, size: p.size, at: p.at, color: p.color, round: num(p.round, 0, 100) ? p.round : 1, turn: num(p.turn, -360, 360) ? p.turn : 0, lean: num(p.lean, -180, 180) ? p.lean : 0, axis: AXES.includes(p.axis) ? p.axis : 'up' };
  });
}
export function readParts(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}'); let all;
  try { all = JSON.parse(text.slice(a, b + 1)); } catch { throw Error('This answer is not complete. Copy the whole code block from Gemini.'); }
  return checkParts(all.parts);
}
export function question({ name, type, size }) {
  const [l, w, h] = size.map(v => +(v * 100).toFixed(1));
  return `The attached photos all show the same item: ${name || TYPES[type][0]}. Rebuild it as a 3D model made of simple parts, as close to the photos as you can. Look at every photo first, so that you know the front, the sides and the back.

Total size: ${l} cm across the front, ${w} cm from front to back, ${h} cm high.

Answer with one JSON code block and nothing else:
{"parts":[{"shape":"box","size":[60,55,18],"at":[-32,4,36],"color":"#3f4044","round":5,"turn":0,"lean":0,"axis":"up"}]}

Rules:
- All numbers are centimetres or degrees.
- size is [across the front, front to back, height] of the part.
- at is the middle of the part: [right of the centre as seen from the front, toward the front from the centre, height above the floor]. The centre of the item is 0, 0 and the floor is height 0.
- shape is "box" (hard edges, "round" is the edge radius), "cushion" (soft and bulging), "cylinder" or "ball".
- axis is the direction a cylinder points: "up", "length" (across the front) or "width" (front to back). size stays the outside size of the part in the room.
- turn rotates the part around its vertical line. lean tilts its top backward.
- color is the real colour of that part in even daylight, as #rrggbb.
- Use 10 to 80 parts. Include legs, arms, separate cushions, pillows, seams, handles and doors where the photos show them. Parts may touch or overlap a little, so there are no gaps.`;
}
export const MAX_PHOTO_CHARS = 350_000, MAX_PHOTOS_CHARS = 1_500_000;
export const DATA_IMG_RE = /^data:image\/(png|webp|jpeg);base64,[\w+/=]+$/;
export function httpUrl(s) {
  if (!s) return true;
  if (typeof s !== 'string' || s.length > 2048 || /\s/.test(s)) return false;
  try { const u = new URL(s); return (u.protocol === 'http:' || u.protocol === 'https:') && u.hostname.includes('.'); } catch { return false; }
}
// Saved items can come from a file somebody sent, so check everything before use.
export function valid(r) {
  if (!r || !/^x[a-z0-9]{1,20}$/.test(r.id) || typeof r.name !== 'string' || !r.name.trim() || r.name.length > 40 || !Object.hasOwn(TYPES, r.type) || !TYPES[r.type][1].includes(r.kind)) return false;
  if (!three(r.size, .01, 4) || r.size[2] > 2.6 || ![r.color, r.color2].every(c => c == null || hex(c)) || !(r.n == null || (Number.isInteger(r.n) && num(r.n, 1, 8)))) return false;
  if (!Array.isArray(r.photos) || r.photos.length > 6 || !r.photos.every(p => p && typeof p.img === 'string' && p.img.length <= MAX_PHOTO_CHARS && DATA_IMG_RE.test(p.img) && Object.hasOwn(SIDES, p.side))) return false;
  if (r.photos.reduce((n, p) => n + p.img.length, 0) > MAX_PHOTOS_CHARS) return false;
  if (r.parts != null) try { checkParts(r.parts); } catch { return false; }
  return (r.price == null || num(r.price, 0, 99999)) && httpUrl(r.link);
}
