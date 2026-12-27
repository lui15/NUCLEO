// Cuentas de tiempo de Personal (27-12-2026): gimnasio, guitarra y sueño. Sin pantalla ni datos, para poder probarlas solas.
// Todo se mide por minutos enteros, a partir de la hora guardada: el cronómetro no depende de que la app siga abierta.
const pad = (x) => String(x).padStart(2, '0');
export const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const diaDe = (t) => ymd(new Date(t));
export const hhmm = (t) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const minuto = (t) => Math.floor(+new Date(t) / 60000);
export const minutos = (a, b) => Math.max(0, minuto(b) - minuto(a));
export const durTxt = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
export const crono = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(pad).join(':'); };
export const sumaDias = (f, k) => { const d = new Date(f + 'T12:00'); d.setDate(d.getDate() + k); return ymd(d); };

// Día de entrada + dos horas. Si la salida es anterior a la entrada, es del día siguiente (se avisa).
export function rango(fecha, h1, h2, ahora = Date.now()) {
  if (!/^\d{4}-\d\d-\d\d$/.test(fecha || '') || !/^\d\d:\d\d/.test(h1 || '') || !/^\d\d:\d\d/.test(h2 || '')) return { error: 'Pon el día y las dos horas.' };
  if (h1.slice(0, 5) === h2.slice(0, 5)) return { error: 'Las dos horas son iguales. Corrige una.' };
  const ini = new Date(`${fecha}T${h1.slice(0, 5)}:00`), fin = new Date(`${fecha}T${h2.slice(0, 5)}:00`), nocturno = fin < ini;
  if (nocturno) fin.setDate(fin.getDate() + 1);
  if (+ini > ahora) return { error: 'Esa hora de entrada todavía no ha llegado.' };
  if (+fin > ahora) return { error: 'Esa hora de salida todavía no ha llegado. Revisa las horas.' };
  return { inicio: ini.toISOString(), fin: fin.toISOString(), nocturno, min: minutos(ini, fin) };
}
// Dos registros del mismo tipo no pueden pisarse
export const solapa = (L, id, a, b, k1 = 'inicio', k2 = 'fin') => L.find((x) => x.id !== id && x[k2] && +new Date(a) < +new Date(x[k2]) && +new Date(b) > +new Date(x[k1])) || null;

// Semana (de lunes a domingo), mes o año que contiene un día: [desde, hasta] incluidos
export function periodo(tipo, f) {
  if (tipo === 'mes') return [f.slice(0, 8) + '01', ymd(new Date(+f.slice(0, 4), +f.slice(5, 7), 0, 12))];
  if (tipo === 'anio') return [f.slice(0, 4) + '-01-01', f.slice(0, 4) + '-12-31'];
  const l = sumaDias(f, -((new Date(f + 'T12:00').getDay() + 6) % 7)); return [l, sumaDias(l, 6)];
}
export const mueve = (tipo, f, k) => { const [a, b] = periodo(tipo, f); return k < 0 ? sumaDias(a, -1) : sumaDias(b, 1); };

// L: sesiones terminadas { inicio, fin }. Varias prácticas del mismo día suman tiempo, no días.
export function resumen(L, desde, hasta) {
  const S = L.filter((x) => x.fin).map((x) => ({ ...x, dia: diaDe(x.inicio), min: minutos(x.inicio, x.fin) })).filter((x) => x.dia >= desde && x.dia <= hasta);
  const porDia = {}; for (const x of S) porDia[x.dia] = (porDia[x.dia] || 0) + x.min;
  return { S, n: S.length, min: S.reduce((a, x) => a + x.min, 0), dias: Object.keys(porDia).length, porDia };
}
// Barras del informe: 7 días, semanas del mes o 12 meses
export function barras(tipo, R, desde, hasta) {
  if (tipo === 'semana') return ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((t, i) => ({ t, min: R.porDia[sumaDias(desde, i)] || 0 }));
  if (tipo === 'anio') return ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'].map((t, i) => { const m = desde.slice(0, 5) + pad(i + 1); return { t, min: Object.entries(R.porDia).filter(([d]) => d.startsWith(m)).reduce((a, [, v]) => a + v, 0) }; });
  const B = []; for (let a = desde; a <= hasta;) { const f = periodo('semana', a)[1], b = f < hasta ? f : hasta; B.push({ t: `${+a.slice(8)}-${+b.slice(8)}`, min: Object.entries(R.porDia).filter(([d]) => d >= a && d <= b).reduce((s, [, v]) => s + v, 0) }); a = sumaDias(b, 1); } return B;
}
// Días seguidos hasta hoy (si hoy aún no, cuenta hasta ayer)
export function racha(L, hoy) { const D = new Set(L.filter((x) => x.fin).map((x) => diaDe(x.inicio))); let f = D.has(hoy) ? hoy : sumaDias(hoy, -1), k = 0; while (D.has(f)) { k++; f = sumaDias(f, -1); } return k; }
// Sueño: cuenta el día en que te levantas. Los días sin dato no entran en la media.
export function sueno(L, hoy, dias = 7) {
  const D = Array.from({ length: dias }, (_, i) => sumaDias(hoy, i - dias + 1)).map((f) => { const S = L.filter((x) => x.levantado && diaDe(x.levantado) === f); return { f, min: S.length ? S.reduce((a, x) => a + minutos(x.acostado, x.levantado), 0) : null }; });
  const con = D.filter((x) => x.min !== null); return { D, con: con.length, media: con.length ? Math.round(con.reduce((a, x) => a + x.min, 0) / con.length) : null };
}
