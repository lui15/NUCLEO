// Rangos del mes (27-12-2026): cada mes se empieza en Bronce 1 y cada rango tiene tres escalones: 1, 2 y 3.
// El primer importe de Plata, Oro y Diamante es de Luis; los escalones 2 y 3 son un reparto propuesto entre esas cifras.
// Empresa sube con lo facturado del mes; Uber, con lo ganado en sus jornadas. Nunca se suman.
const COLOR = { Bronce: ['#f0b98a', '#8a5a35'], Plata: ['#dfe6f3', '#66738c'], Oro: ['#ffd166', '#8f6a10'], Diamante: ['#a9c8ff', '#33558f'] };
const escala = (L) => L.flatMap(([g, nota, ...pasos]) => pasos.map((desde, i) => ({ g, d: i + 1, n: g + ' ' + (i + 1), desde, nota, c: COLOR[g][0], o: COLOR[g][1] })));
export const RANGOS = {
  empresa: escala([['Bronce', 'Así empieza cada mes', 0, 2000, 3500], ['Plata', 'La primera meta', 5000, 5700, 6400], ['Oro', 'El ideal', 7000, 7300, 7600], ['Diamante', 'Un mes súper bueno', 8000, 8500, 9000]]),
  uber: escala([['Bronce', 'Así empieza cada mes', 0, 2000, 3500], ['Plata', 'La primera meta', 5000, 5300, 5600], ['Oro', 'Muy buen mes', 6000, 6150, 6300], ['Diamante', 'Lo más alto', 6500, 6750, 7000]]),
};
// Porcentaje del escalón; nunca enseña 100 % sin haber llegado
export function rangoDe(valor, escala) {
  const v = Math.max(0, Number(valor) || 0);
  let i = 0;
  while (i + 1 < escala.length && v >= escala[i + 1].desde) i++;
  const r = escala[i], sig = escala[i + 1] || null;
  const p = sig ? Math.min(99, Math.round(((v - r.desde) / (sig.desde - r.desde)) * 100)) : 100;
  return { i, r, sig, p, falta: sig ? Math.round((sig.desde - v) * 100) / 100 : 0 };
}

// d = 0: insignia del rango entero; 1 a 3: con sus puntos debajo
export const insignia = (r, d = r.d) => `<span class="ins" style="--rc:${r.c};--ro:${r.o}" aria-hidden="true"><svg viewBox="0 0 48 ${d ? 54 : 48}"><path class="ala" d="M4 13l8 4v13zM44 13l-8 4v13z"/><path class="esc" d="M24 5l13 6v15L24 43 11 26V11z"/><path class="uve" d="M16 15l8 10 8-10M24 25v10"/>${d ? [1, 2, 3].map((x) => `<circle cx="${12 + x * 6 + (x - 2) * 3}" cy="50" r="2.700" class="pto${x <= d ? ' si' : ''}"/>`).join('') : ''}</svg></span>`;
