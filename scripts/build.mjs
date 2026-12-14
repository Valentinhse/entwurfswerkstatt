import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));

const read = (file) => readFile(file, 'utf8');
const { outputFiles, metafile } = await build({
  entryPoints: ['src/app.js', 'src/styles.css'],
  outdir: 'dist',
  bundle: true,
  format: 'iife',
  target: ['chrome110', 'firefox115', 'safari16.4'],
  minify: true,
  charset: 'utf8',
  write: false,
  metafile: true,
  loader: { '.woff2': 'dataurl', '.webp': 'dataurl' },
  legalComments: 'inline',
});
const script = outputFiles.find((file) => file.path.endsWith('.js')).text;
const style = outputFiles.find((file) => file.path.endsWith('.css')).text;
const notices = ['assets/fonts/OFL-Lora.txt', 'assets/fonts/OFL-Figtree.txt'];
const included = new Set(
  Object.keys(metafile.inputs)
    .map((name) => name.match(/^node_modules\/((?:@[^/]+\/)?[^/]+)/)?.[1])
    .filter(Boolean),
);
for (const name of [...included].sort()) {
  for (const file of ['LICENSE', 'LICENSE-MIT', 'LICENSE.md', 'LICENSE.txt', 'LICENSE.markdown']) {
    const path = `node_modules/${name}/${file}`;
    if (await read(path).catch(() => null)) notices.push(path);
  }
}
const licenses = (
  await Promise.all(
    notices.map(async (path) => path + '\n' + (await read(path)).trim().replace(/[ \t]+$/gm, '')),
  )
).join('\n\n');
const html = (await read('src/index.html'))
  .replace(
    /^<!doctype html>/i,
    '<!DOCTYPE html>\n<!-- Erzeugt mit npm run build. Änderungen unter src/ vornehmen. -->',
  )
  .replace('<!-- style -->', () => `<style>${style}</style>`)
  .replace(
    '<!-- app -->',
    () => `<script>${script}</script>\n<!-- Lizenzen\n${licenses.replaceAll('-->', '-- >')}\n-->`,
  );
if (!html.includes(script) || !html.includes(style)) throw new Error('Vorlage unvollständig');
await writeFile('index.html', html.replace(/\r\n/g, '\n'));
console.log(
  'index.html erstellt · ' + (Buffer.byteLength(html) / 1024).toFixed(0) + ' KiB · offline nutzbar',
);
