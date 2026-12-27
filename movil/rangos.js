// Rangos del mes (cifras de Luis, 27-12-2026): cada mes se empieza en Bronce y cada cifra es una subida.
// Empresa sube con lo facturado del mes; Uber, con lo ganado en sus jornadas. Nunca se suman.
const COLOR = { Bronce: ['#f0b98a', '#8a5a35'], Plata: ['#dfe6f3', '#66738c'], Oro: ['#ffd166', '#8f6a10'], Diamante: ['#a9c8ff', '#33558f'] };
const rango = (n, desde, nota) => ({ n, desde, nota, c: COLOR[n][0], o: COLOR[n][1] });
export const RANGOS = {
  empresa: [rango('Bronce', 0, 'Así empieza cada mes'), rango('Plata', 5000, 'La primera meta'), rango('Oro', 7000, 'El ideal'), rango('Diamante', 8000, 'Un mes súper bueno')],
  uber: [rango('Bronce', 0, 'Así empieza cada mes'), rango('Plata', 5000, 'La primera meta'), rango('Oro', 6000, 'Muy buen mes'), rango('Diamante', 6500, 'Lo más alto')],
};
// Porcentaje del tramo; nunca enseña 100 % sin haber llegado
export function rangoDe(valor, escala) {
  const v = Math.max(0, Number(valor) || 0);
  let i = 0;
  while (i + 1 < escala.length && v >= escala[i + 1].desde) i++;
  const r = escala[i], sig = escala[i + 1] || null;
  const p = sig ? Math.min(99, Math.round(((v - r.desde) / (sig.desde - r.desde)) * 100)) : 100;
  return { i, r, sig, p, falta: sig ? Math.round((sig.desde - v) * 100) / 100 : 0 };
}

export const insignia = (r) => `<span class="ins" style="--rc:${r.c};--ro:${r.o}" aria-hidden="true"><svg viewBox="0 0 48 48"><path class="ala" d="M4 13l8 4v13zM44 13l-8 4v13z"/><path class="esc" d="M24 5l13 6v15L24 43 11 26V11z"/><path class="uve" d="M16 15l8 10 8-10M24 25v10"/></svg></span>`;
