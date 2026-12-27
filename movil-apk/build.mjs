// Construye www/ (lo que va dentro de la APK TRAMO), con supabase-js incluido (sin depender de esm.sh):
//   www/         entrada y pantallas del equipo (../equipo; antes: npm run build:equipo)
//   www/nucleo/  panel de Luis (../movil y el panel completo)
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
const src = '../movil', raiz = 'www', out = 'www/nucleo', equipo = '../equipo/www/browser';
if (!existsSync(`${equipo}/index.html`)) throw new Error('Faltan las pantallas del equipo: npm run build:equipo');
const MARCA = 'window.TRAMO_UNIDA=true;';
rmSync(raiz, { recursive: true, force: true }); cpSync(equipo, raiz, { recursive: true }); mkdirSync(out);
// Si Luis ya tiene la sesión abierta, la entrada salta directa a su panel
writeFileSync(`${raiz}/index.html`, readFileSync(`${equipo}/index.html`, 'utf8')
  .replace('<head>', `<head><script>${MARCA}if(localStorage.getItem('nucleo-movil'))location.replace('/nucleo/index.html'+location.hash)</script>`)
  .replace(/<link rel="manifest"[^>]*>\n?/, ''));
const comun = {
  bundle: true, format: 'esm', minify: true, target: 'es2020',
  plugins: [{ name: 'esm-sh', setup(b) {
    b.onResolve({ filter: /^https:\/\/esm\.sh\/@supabase\/supabase-js/ }, () => ({ path: fileURLToPath(import.meta.resolve('@supabase/supabase-js')) }));
    b.onResolve({ filter: /^https:\/\/esm\.sh\/@google\/genai/ }, () => ({ path: fileURLToPath(new URL('./node_modules/@google/genai/dist/web/index.mjs', import.meta.url)) }));
  } }],
  platform: 'browser', mainFields: ['browser', 'module', 'main'], conditions: ['browser'],
};
await build({ ...comun, entryPoints: [`${src}/app.js`], outfile: `${out}/app.js` });
// Los apartados completos (calendario, webs, anuncios, empresa…) son el panel del ordenador: va entero en www/panel
mkdirSync(`${out}/panel`);
await build({ ...comun, entryPoints: ['../app.js'], outfile: `${out}/panel/app.js` });
for (const f of ['estilo.css', 'moderno.css', 'midnight-app.css', 'logo.svg']) cpSync(`../${f}`, `${out}/panel/${f}`);
writeFileSync(`${out}/panel/index.html`, readFileSync('../index.html', 'utf8').replace(/\?v=\d+/g, ''));
for (const f of ['estilo.css', 'nucleo.css', 'midnight.css', 'icono.svg', 'icono-192.png', 'icono-512.png']) cpSync(`${src}/${f}`, `${out}/${f}`);
cpSync('../voz-worklet.js', `${out}/voz-worklet.js`);
let html = readFileSync(`${src}/index.html`, 'utf8')
  .replace('<head>', `<head><script>${MARCA}</script>`).replace('<title>Núcleo</title>', '<title>TRAMO</title>').replace('<h1>Núcleo</h1>', '<h1>TRAMO</h1>')
  .replace(/<link rel="manifest"[^>]*>\n?/, '').replace(/<link rel="apple-touch-icon"[^>]*>\n?/, '')
  .replace(/app\.js\?v=\d+/, 'app.js').replace(/(estilo|nucleo|midnight)\.css\?v=\d+/g, '$1.css');
writeFileSync(`${out}/index.html`, html);
console.log('www listo');
