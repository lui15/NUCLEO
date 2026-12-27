// Tamaño de letra del móvil (27-12-2026). Android agranda los textos de la app según sus ajustes, pero no los cuadros.
// Se mide cuánto los agranda y se deja en --tz (1 = normal) para que las cifras y los nombres cortos quepan siempre.
export function medirLetra(raiz = document.documentElement) {
  const s = document.createElement('span');
  s.textContent = '0000000000';
  s.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre;font:400 100px/1 monospace;letter-spacing:0';
  document.body.append(s);
  const real = s.getBoundingClientRect().width; s.remove();
  const c = document.createElement('canvas').getContext('2d'); c.font = '400 100px monospace';
  const z = Math.round((real / c.measureText('0000000000').width) * 100) / 100;
  if (!(z > 0.5 && z < 4)) return 1;
  raiz.style.setProperty('--tz', z);
  raiz.classList.toggle('letra-g', z >= 1.15);
  return z;
}
export function vigilarLetra() {
  medirLetra();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) medirLetra(); });
}
