// Makes public/, the website that Vercel serves, and dist/run-di-fare.html, the whole game in one offline file.
import { readFile, writeFile, mkdir, cp, rm } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (f, enc = 'utf8') => readFile(new URL(f, root), enc);
let css = await read('styles.css');
for (const [whole, file] of css.matchAll(/url\(["']?(assets\/[^"')]+)["']?\)/g))
  css = css.replaceAll(whole, `url(data:font/woff2;base64,${await read(file, 'base64')})`);

let js = '';
for (const f of [
  'config',
  'match',
  'questions',
  'cloud',
  'stats',
  'rules',
  'daily',
  'share',
  'audio',
  'fruit',
  'passport',
  'art',
  'game',
])
  js += (await read(`src/${f}.js`)).replace(/^import[\s\S]*?;$/gm, '').replace(/^export /gm, '') + '\n';

// The single file can't reach the Sheet from where it's hosted, so it saves suggestions to send by WhatsApp.
js = js.replace(/API:\s*'https:[^']*'/, "API: ''");

const html = (await read('index.html'))
  .replace(
    /^\s*<(?:link rel="(?:icon|apple-touch-icon|manifest)"|meta\s+(?:property="og:(?:image|url)[^"]*"|name="twitter:card"))[\s\S]*?>\n/gm,
    '',
  )
  .replace(/^\s*<!-- analytics -->[\s\S]*?<!-- \/analytics -->\n/m, '')
  .replace(/<link rel="stylesheet" href="styles.css"\s*\/?>/, () => `<style>\n${css}</style>`)
  .replace(/<script type="module" src="src\/game.js"><\/script>/, () => `<script type="module">\n${js}</script>`);
if (/src="src\/|href="styles|_vercel/.test(html)) throw new Error('something was not inlined');
await mkdir(new URL('dist/', root), { recursive: true });
await writeFile(new URL('dist/run-di-fare.html', root), html);
console.log(`dist/run-di-fare.html, ${Math.round(html.length / 1024)} KB`);

const site = new URL('public/', root);
await rm(site, { recursive: true, force: true });
for (const f of ['index.html', 'privacy.html', 'styles.css', 'favicon.ico', 'manifest.webmanifest', 'src', 'assets'])
  await cp(new URL(f, root), new URL(f, site), { recursive: true });
console.log('public/, ready to host');
