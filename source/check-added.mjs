import assert from 'node:assert';
import { cut, plainColour, bounds, rim, tones } from './src/cutout.js';
import { LAYOUT } from './src/layout.js';
import * as A from './src/arrange.js';
import { restore } from './src/sizes.js';
import { TYPES, guess, lwh, upgrade, valid, checkParts, readParts, question, httpUrl } from './src/item.js';
// a dark ring with a white hole on an almost white background
const w = 40, h = 30, px = new Uint8ClampedArray(w * h * 4), put = (x, y, c, a = 255) => px.set([...c, a], (y * w + x) * 4);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(x, y, x >= 10 && x < 30 && y >= 5 && y < 25 && !(x >= 15 && x < 25 && y >= 10 && y < 20) ? [40, 30, 30] : [250 - (x % 3), 250, 250]);
assert(plainColour(px, w, h)); let keep = cut(px, w, h); assert.deepEqual(bounds(keep, w, h), [10, 5, 30, 25]); assert.equal(keep[15 * w + 20], 1, 'white inside the item stays'); assert.equal(keep[0], 0);
assert.deepEqual(tones(px, keep, w, h), ['#281e1e', null]); { const p = px.slice(); for (let y = 22; y < 25; y++) for (const x of [10, 11, 28, 29]) p.set([200, 150, 90, 255], (y * w + x) * 4); assert.deepEqual(tones(p, keep, w, h), ['#281e1e', '#c8965a'], 'legs get their own colour'); }
// see-through pictures work too, a busy background is left alone, an empty picture has no bounds
{ const p = px.slice(); for (let i = 0; i < w * h; i++) if (!keep[i]) p.set([i % 255, 0, 200, 0], i * 4); assert.deepEqual(bounds(cut(p, w, h), w, h), [10, 5, 30, 25]); }
{ const p = px.map((v, i) => i % 4 === 3 ? 255 : (i * 7919) % 256); assert.equal(plainColour(p, w, h), null); assert(cut(p, w, h).every(Boolean)); }
assert.equal(bounds(new Uint8Array(12), 4, 3), null);
{ const r = rim(new Uint8Array(12).fill(1), 4, 3); assert.equal(r.steps.length, 14, 'a full block has only its outside'); assert(rim(keep, w, h).steps.length > 14); const big = rim(new Uint8Array(500 * 200).fill(1), 500, 200); assert.deepEqual([big.gw, big.gh], [110, 44]); }
// your own items obey the room, and make way for the furniture
const base = () => Object.fromEntries(Object.keys(LAYOUT).map(k => [k, LAYOUT[k].home]));
A.enlist('x1', { size: [.8, .8], home: [...LAYOUT.bed.home] }); A.enlist('x2', { size: [.2, .2], home: [3, .6, 0], flat: true });
let r = restore({}); assert(r.mine.x1 && !r.mine.bed, 'the item moves, the bed stays'); assert(A.isFree('x1', r.mine.x1, { ...base(), ...r.mine })); assert.deepEqual(r.stuck, []);
// put the bed away and its place is free; unknown names are dropped
r = restore({ away: ['bed', 'bed', 'zz', 5, 'toString'], x1: [...LAYOUT.bed.home] }); assert.deepEqual(r.mine.away, ['bed']); assert.deepEqual(r.mine.x1.slice(0, 2), LAYOUT.bed.home.slice(0, 2));
assert.deepEqual(restore({ x9: ['E', 2, 1], picture: ['E', 1, 1] }, ['picture', 'x9']).mine, { x9: ['E', 2, 1], picture: ['E', 1, 1], ...restore({}).mine });
assert(A.under('desk', LAYOUT.desk.home, base())); assert(!A.under('desk', [1.7, 3], base())); assert(A.spotFor('x1', LAYOUT.bed.home, base())); 
A.enlist('x3', { size: [2.9, 2.9], home: [1.7, 2, 0] }); assert.equal(A.spotFor('x3', [1.7, 2, 0], base()), null, 'a full room says so');
A.dismiss('x1'); A.dismiss('x2'); A.dismiss('x3'); assert.deepEqual(restore({}).mine, {}); assert(!A.SOLID.includes('x1')); 
A.dismiss('sofa');
// items saved by an earlier schema become kit pieces with their photo kept
const img = 'data:image/webp;base64,AAAA', old = { id: 'xa1', name: 'Black one', kind: 'seat', size: [1.8, .85, .8], img, color: '#b98a5a', price: 299, link: '', at: [1.7, 3, 0] }, now = upgrade(old);
assert(valid(now)); assert.equal(now.type, 'sofa'); assert.equal(now.kind, 'floor'); assert.deepEqual(now.photos, [{ img, side: 'ref' }]); assert.equal(now.color, null, 'colour comes from the photo'); assert.deepEqual(now.size, old.size); assert.equal(upgrade(now), now);
for (const [k, type] of [['flat', 'rug'], ['wall', 'picture'], ['top', 'cutout'], ['floor', 'cutout']]) { const r = upgrade({ ...old, name: 'Thing', kind: k, size: [.5, .4, .5] }); assert.equal(r.type, type); assert(valid(r), k); }
assert.equal(upgrade({ ...old, img: null, kind: 'floor', name: 'Thing', size: [.5, .4, .5] }).type, 'box'); assert.equal(upgrade(null), null);
assert.equal(guess('Schwarzes Sofa'), 'sofa'); assert.equal(guess('Sessel'), 'armchair'); assert.equal(guess('zzz'), null); assert.equal(guess('Schreibtisch'), 'table');
assert.deepEqual(lwh([1.2, 1.8, .02], 'rug'), [1.8, 1.2, .02]); assert.deepEqual(lwh([1.8, .9, .85], 'sofa'), [1.8, .9, .85]);
// nothing strange gets in from a file somebody sent
for (const bad of [{ id: 'bed' }, { name: '' }, { name: '   ' }, { name: 'A'.repeat(41) }, { type: 'toString' }, { kind: 'flat' }, { size: [1, 1, 9] }, { photos: [{ img: 'https://x.y/a.png', side: 'ref' }] }, { photos: [{ img, side: 'zz' }] }, { photos: Array(7).fill({ img, side: 'ref' }) }, { photos: [{ img: 'data:image/webp;base64,' + 'A'.repeat(350_000), side: 'ref' }] }, { photos: Array(5).fill({ img: 'data:image/webp;base64,' + 'A'.repeat(320_000), side: 'ref' }) }, { color: 'red' }, { link: 'javascript:1' }, { link: 'https://a.com foo' }, { link: 'https://evil' }, { link: 'https://shop.example.com/' + 'a'.repeat(2050) }, { n: 99 }, { parts: [{}] }]) assert(!valid({ ...now, ...bad }), JSON.stringify(bad));
assert(valid({ ...now, link: 'https://shop.example.com/item?id=1' }));
assert(httpUrl('') && httpUrl('https://shop.example.com/item?id=1') && httpUrl('http://example.com'));
for (const badUrl of ['javascript:alert(1)', 'https://a.com foo', 'https://evil', 'ftp://example.com', 'https://shop.example.com/' + 'a'.repeat(2050)]) assert(!httpUrl(badUrl), badUrl);
// Gemini's answer
const part = { shape: 'box', size: [60, 55, 18], at: [-32, 4, 36], color: '#3f4044' }, asked = question({ name: 'Sofa', type: 'sofa', size: [1.8, .85, .8] }); assert(asked.includes('180 cm across the front, 85 cm from front to back, 80 cm high')); assert.equal(readParts(asked).length, 1, 'the example in the question is itself a good answer');
assert.deepEqual(readParts('Here:\n```json\n' + JSON.stringify({ parts: [part] }) + '\n```'), [{ ...part, round: 1, turn: 0, lean: 0, axis: 'up' }]); assert(valid({ ...now, parts: checkParts([part]) }));
for (const t of ['no', '{"parts":[]}', '{"parts":[{"shape":"cone"}]}', JSON.stringify({ parts: Array(151).fill(part) }), JSON.stringify({ parts: [{ ...part, size: [1, 1, 9999] }] }), JSON.stringify({ parts: [{ ...part, color: 'red' }] })]) assert.throws(() => readParts(t), /Gemini/);
assert(Object.values(TYPES).every(([, places, size]) => places.length && size.length === 3)); console.log('added ok');
