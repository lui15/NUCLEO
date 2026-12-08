// Construye www/ (lo que va dentro de la APK) a partir de ../movil, con supabase-js incluido (sin depender de esm.sh).
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { cpSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
const src = '../movil', out = 'www';
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
await build({
  entryPoints: [`${src}/app.js`], bundle: true, format: 'esm', minify: true, target: 'es2020', outfile: `${out}/app.js`,
  plugins: [{ name: 'esm-sh', setup(b) {
    b.onResolve({ filter: /^https:\/\/esm\.sh\/@supabase\/supabase-js/ }, () => ({ path: fileURLToPath(import.meta.resolve('@supabase/supabase-js')) }));
    b.onResolve({ filter: /^https:\/\/esm\.sh\/@google\/genai/ }, () => ({ path: fileURLToPath(new URL('./node_modules/@google/genai/dist/web/index.mjs', import.meta.url)) }));
  } }],
  platform: 'browser', mainFields: ['browser', 'module', 'main'], conditions: ['browser'],
});
for (const f of ['estilo.css', 'nucleo.css', 'icono.svg', 'icono-192.png', 'icono-512.png']) cpSync(`${src}/${f}`, `${out}/${f}`);
cpSync('../voz-worklet.js', `${out}/voz-worklet.js`);
let html = readFileSync(`${src}/index.html`, 'utf8')
  .replace(/<link rel="manifest"[^>]*>\n?/, '').replace(/<link rel="apple-touch-icon"[^>]*>\n?/, '')
  .replace(/app\.js\?v=\d+/, 'app.js').replace(/(estilo|nucleo)\.css\?v=\d+/g, '$1.css');
writeFileSync(`${out}/index.html`, html);
console.log('www listo');
