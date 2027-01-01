import { build } from 'esbuild';
import fs from 'node:fs';

// Replace Three.js generateUUID()'s Math.random() calls with CSPRNG crypto.getRandomValues(),
// which works offline on file:// origins and avoids insecure-randomness alerts in the bundle.
const cryptoUuidPlugin = {
  name: 'crypto-uuid',
  setup(b) {
    b.onLoad({ filter: /[\\/]three[\\/]build[\\/]three\.core\.js$/ }, args => {
      const src = fs.readFileSync(args.path, 'utf8');
      const pattern = /const d0 = Math\.random\(\) \* 0xffffffff \| 0;\s*const d1 = Math\.random\(\) \* 0xffffffff \| 0;\s*const d2 = Math\.random\(\) \* 0xffffffff \| 0;\s*const d3 = Math\.random\(\) \* 0xffffffff \| 0;/;
      if (!pattern.test(src)) {
        if (/function generateUUID\s*\(\)[^}]*Math\.random/.test(src)) {
          throw new Error('crypto-uuid plugin failed to match Math.random() inside Three.js generateUUID()');
        }
        return { contents: src, loader: 'js' };
      }
      const patched = src.replace(pattern, 'const [ d0, d1, d2, d3 ] = crypto.getRandomValues( new Uint32Array( 4 ) );');
      return { contents: patched, loader: 'js' };
    });
  },
};

const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2022', legalComments: 'inline', plugins: [cryptoUuidPlugin] });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const font = fs.readFileSync('node_modules/@fontsource-variable/familjen-grotesk/files/familjen-grotesk-latin-wght-normal.woff2').toString('base64');
// my-room.json is the layout a browser starts with when it has nothing saved yet.
const saved = JSON.stringify({ id: 'studio', data: JSON.parse(fs.readFileSync('my-room.json', 'utf8')) }).replace(/</g, '\\u003c');
const html = fs.readFileSync('src/index.html', 'utf8').replace('__FONT__', () => font).replace('__SAVED__', () => saved).replace('__SCRIPT__', () => js);
const out = process.argv[2];
if (!out) { console.error('Usage: node build.mjs <out.html>'); process.exit(1); }
const extRefs = (html.match(/(?:(?:src|href)\s*=\s*["']https?:|url\(\s*["']?https?:)/gi) || []).length;
if (extRefs > 0) { console.error(`Build failed: ${extRefs} external http(s) reference(s) found`); process.exit(1); }
fs.writeFileSync(out, html);
console.log(out, (html.length / 1024).toFixed(0) + ' KB', 'external refs:', extRefs);
