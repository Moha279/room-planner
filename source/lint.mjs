import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const errors = [];
const fail = (where, msg) => errors.push(`${where}: ${msg}`);
const EXT_REF_RE = /(?:(?:src|href)\s*=\s*["']https?:|url\(\s*["']?https?:)/gi;

function stripComments(code) {
  let out = '', i = 0, n = code.length, q = '';
  while (i < n) {
    const c = code[i], next = code[i + 1];
    if (q) {
      out += c;
      if (c === '\\') { if (i + 1 < n) { out += next; i += 2; continue; } }
      else if (c === q) q = '';
      i++; continue;
    }
    if (c === '"' || c === "'" || c === '`') { q = c; out += c; i++; continue; }
    if (c === '/' && next === '/') { while (i < n && code[i] !== '\n') i++; continue; }
    if (c === '/' && next === '*') { i += 2; while (i < n && !(code[i] === '*' && code[i + 1] === '/')) { if (code[i] === '\n') out += '\n'; i++; } i += 2; continue; }
    out += c; i++;
  }
  return out;
}

const rootFiles = fs.readdirSync('.').filter(f => f.endsWith('.mjs')).sort();
const srcFiles = fs.readdirSync('src').filter(f => f.endsWith('.js')).map(f => path.join('src', f)).sort();
const allJs = [...rootFiles, ...srcFiles];

// 1. Syntax check every module with node --check
for (const file of allJs) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    fail(file, `syntax check failed\n${String(err.stderr || err.message).trim()}`);
  }
}

// 2. Pure-Node core isolation (no Three.js or DOM/browser globals)
const CORE = ['layout.js', 'arrange.js', 'sizes.js', 'ideas.js', 'item.js', 'cutout.js'];
const CORE_FORBIDDEN = [
  ['three', /['"]three(?:\/|['"])/],
  ['document', /\bdocument\b/],
  ['window', /\bwindow\b/],
  ['localStorage', /\blocalStorage\b/],
  ['navigator', /\bnavigator\b/],
  ['HTMLElement', /\bHTMLElement\b/],
];
for (const name of CORE) {
  const file = path.join('src', name);
  const code = stripComments(fs.readFileSync(file, 'utf8'));
  for (const [label, re] of CORE_FORBIDDEN) {
    if (re.test(code)) fail(file, `pure-Node core module references forbidden "${label}"`);
  }
}

// 3. DOM-XSS and unsafe API checks across source/src/*.js
const SRC_FORBIDDEN = [
  ['innerHTML', /\.innerHTML\b/],
  ['insertAdjacentHTML', /\.insertAdjacentHTML\b/],
  ['document.write', /\bdocument\.write\b/],
  ['eval()', /\beval\s*\(/],
  ['new Function()', /\bnew\s+Function\s*\(/],
  ['outerHTML assignment', /\.outerHTML\s*=/],
];
for (const file of srcFiles) {
  const lines = stripComments(fs.readFileSync(file, 'utf8')).split(/\r?\n/);
  lines.forEach((line, i) => {
    for (const [label, re] of SRC_FORBIDDEN) {
      if (re.test(line)) fail(`${file}:${i + 1}`, `forbidden pattern "${label}"`);
    }
  });
}

// 4. Privacy check: no raw data/ paths in source, template HTML, or starter JSON
for (const file of [...srcFiles, 'src/index.html', 'my-room.json']) {
  const text = fs.readFileSync(file, 'utf8');
  if (/(["'`])data\/[^"'`]+\1/.test(text)) fail(file, 'references local data/ file path');
}
{
  const tpl = fs.readFileSync('src/index.html', 'utf8');
  for (const [label, re] of SRC_FORBIDDEN) {
    if (re.test(tpl)) fail('src/index.html', `forbidden pattern "${label}"`);
  }
  const csp = tpl.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i)?.[1] || '';
  if (!csp.includes("base-uri 'none'") || !csp.includes("object-src 'none'")) fail('src/index.html', 'CSP missing base-uri/object-src none');
}

// 5. Built offline HTML verification
const bundles = ['../room-redesign.html', '../docs/index.html'];
const contents = [];
for (const b of bundles) {
  if (!fs.existsSync(b)) { fail(b, 'missing built HTML bundle'); continue; }
  const buf = fs.readFileSync(b);
  const html = buf.toString('utf8');
  contents.push({ file: b, buf });
  const extRefs = (html.match(EXT_REF_RE) || []).length;
  if (extRefs > 0) fail(b, `contains ${extRefs} external http(s) src/href ref(s)`);
  if (!html.includes('http-equiv="Content-Security-Policy"')) fail(b, 'missing Content-Security-Policy meta tag');
  if (!html.includes('OFL-1.1')) fail(b, 'missing Familjen Grotesk OFL-1.1 license notice');
  if (/Math\.random\(\)\*4294967295|Math\.random\(\)\s*\*\s*0xffffffff/i.test(html)) fail(b, 'contains Math.random() UUID generation');
  if (!html.includes('crypto.getRandomValues')) fail(b, 'missing crypto.getRandomValues in bundled Three.js UUID generator');
  // Only allow the inline SVG favicon and runtime regex validators mentioning data:image
  const dataImgMatches = html.match(/data:image\/[^\s"')>]+/gi) || [];
  for (const m of dataImgMatches) {
    if (!m.startsWith('data:image/svg+xml,')) fail(b, `unexpected embedded data:image URI: ${m.slice(0, 48)}`);
  }
}
if (contents.length === 2 && Buffer.compare(contents[0].buf, contents[1].buf) !== 0) {
  fail('bundles', `${contents[0].file} and ${contents[1].file} are not byte-identical`);
}

if (errors.length) {
  console.error(`lint failed (${errors.length} issue${errors.length === 1 ? '' : 's'}):`);
  for (const e of errors) console.error('  -', e);
  process.exit(1);
}
console.log(`lint ok (${allJs.length} JS modules, ${CORE.length} pure-Node core, ${bundles.length} synced offline bundles)`);
