import { build } from 'esbuild';
import fs from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2022', legalComments: 'inline' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const font = fs.readFileSync('node_modules/@fontsource-variable/familjen-grotesk/files/familjen-grotesk-latin-wght-normal.woff2').toString('base64');
// my-room.json is the layout a browser starts with when it has nothing saved yet.
const saved = JSON.stringify({ data: JSON.parse(fs.readFileSync('my-room.json', 'utf8')) }).replace(/</g, '\\u003c');
const html = fs.readFileSync('src/index.html', 'utf8').replace('__FONT__', () => font).replace('__SAVED__', () => saved).replace('__SCRIPT__', () => js);
const out = process.argv[2];
if (!out) { console.error('Usage: node build.mjs <out.html>'); process.exit(1); }
const extRefs = (html.match(/(?:(?:src|href)\s*=\s*["']https?:|url\(\s*["']?https?:)/gi) || []).length;
if (extRefs > 0) { console.error(`Build failed: ${extRefs} external http(s) reference(s) found`); process.exit(1); }
fs.writeFileSync(out, html);
console.log(out, (html.length / 1024).toFixed(0) + ' KB', 'external refs:', extRefs);
