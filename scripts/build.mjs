// Packs the game into dist/run-di-fare.html: one file that runs offline.
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (f, enc = 'utf8') => readFile(new URL(f, root), enc);
let css = await read('styles.css');
for (const [whole, file] of css.matchAll(/url\(["']?(assets\/[^"')]+)["']?\)/g))
  css = css.replaceAll(whole, `url(data:font/woff2;base64,${await read(file, 'base64')})`);

let js = '';
for (const f of ['config', 'match', 'questions', 'cloud', 'rules', 'daily', 'audio', 'art', 'game'])
  js += (await read(`src/${f}.js`)).replace(/^import[\s\S]*?;$/gm, '').replace(/^export /gm, '') + '\n';

const html = (await read('index.html'))
  .replace(/^\s*<(?:link rel="(?:icon|apple-touch-icon|manifest)"|meta\s+property="og:image")[\s\S]*?>\n/gm, '')
  .replace(/<link rel="stylesheet" href="styles.css"\s*\/?>/, () => `<style>\n${css}</style>`)
  .replace(/<script type="module" src="src\/game.js"><\/script>/, () => `<script type="module">\n${js}</script>`);
if (/src="src\/|href="styles/.test(html)) throw new Error('something was not inlined');
await mkdir(new URL('dist/', root), { recursive: true });
await writeFile(new URL('dist/run-di-fare.html', root), html);
console.log(`dist/run-di-fare.html, ${Math.round(html.length / 1024)} KB`);
