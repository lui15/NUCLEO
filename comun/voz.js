// Tramo · oído y voz de NOCA. Haiku solo entiende texto: aquí se pasa lo que dice Luis a texto y se lee en alto lo que contesta.
// En la app lo hace el propio Android (VozNativa.java); en el ordenador, el navegador.
const RITMO = { Despacio: 0.88, Normal: 1.04, Rápida: 1.22 };
export const RITMOS = Object.keys(RITMO);

// Lo que se ve bien escrito no siempre se lee bien en alto.
export function paraLeer(t) {
  return String(t || '').replace(/```[\s\S]*?```/g, ' ').replace(/https?:\/\/\S+/g, 'el enlace').replace(/[*_#`>|]/g, '').replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '')
    .replace(/(\d)\.(\d{3})(?!\d)/g, '$1$2').replace(/(\d+),(\d{2})\s*€/g, (_, a, b) => (+b ? `${a} euros con ${+b}` : `${a} euros`)).replace(/(\d)\s*€/g, '$1 euros').replace(/\s*\n+\s*/g, '. ').replace(/([.!?:;,])\s*\.(?=\s|$)/g, '$1').replace(/\s{2,}/g, ' ').trim();
}
// En trozos cortos: así ningún motor de voz se corta a la mitad.
export function trozos(t, max = 220) {
  const L = []; let a = '';
  for (const f of paraLeer(t).match(/[^.!?…]+[.!?…]*\s*/g) || []) for (const p of f.length > max ? f.match(new RegExp(`.{1,${max}}(?:\\s|$)|\\S{${max}}`, 'g')) || [f] : [f]) { if ((a + p).length > max && a) { L.push(a.trim()); a = ''; } a += p; }
  if (a.trim()) L.push(a.trim());
  return L;
}
async function permiso() { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); s.getTracks().forEach((t) => t.stop()); }

// puente = { escuchar(), pararEscuchar(), decir(texto, ritmo), callar() } de Android. Contesta llamando a window.nocaVoz({ e, … }).
function nativa(puente, ritmo) {
  let oido = null, boca = null, vol = 0, turno = 0;
  const finOido = (v, err) => { const o = oido; oido = null; vol = 0; if (o) err ? o.mal(err) : o.ok(v); }, finBoca = () => { const b = boca; boca = null; b?.(); };
  window.nocaVoz = (ev) => {
    if (ev.e === 'vol') vol = ev.v; else if (ev.e === 'final') finOido(ev.t || ''); else if (ev.e === 'nada') finOido('');
    else if (ev.e === 'error') finOido(null, new Error(ev.m)); else if (ev.e === 'dicho') finBoca();
  };
  return {
    permiso,
    escuchar: () => new Promise((ok, mal) => { finOido(null); oido = { ok, mal }; puente.escuchar(); }),
    noEscuchar() { if (oido) { puente.pararEscuchar(); finOido(null); } },
    async decir(t) { const mio = ++turno; for (const x of trozos(t, 3000)) if (mio === turno) await new Promise((ok) => { boca = ok; puente.decir(x, RITMO[ritmo()] || RITMO.Normal); }); },
    callar() { turno++; puente.callar(); finBoca(); },
    volumen: () => vol,
  };
}
function navegador(ritmo) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition, sin = window.speechSynthesis; let rec = null, corta = null, turno = 0;
  const vozEs = () => { const V = sin.getVoices().filter((v) => /^es/i.test(v.lang)); return V.find((v) => /es.ES/i.test(v.lang) && /natural|google/i.test(v.name)) || V.find((v) => /es.ES/i.test(v.lang)) || V[0] || null; };
  sin?.getVoices();
  return {
    async permiso() { if (!SR) throw new Error('Este navegador no deja hablar. Usa Chrome o Edge, o escríbeme.'); await permiso(); },
    escuchar: () => new Promise((ok, mal) => {
      const r = new SR(); let t = '', hecho = false; rec = r; r.lang = 'es-ES'; r.interimResults = false; r.continuous = false;
      const fin = (v, err) => { if (hecho) return; hecho = true; if (rec === r) rec = corta = null; err ? mal(err) : ok(v); };
      corta = () => { fin(null); try { r.abort(); } catch { /* */ } };
      r.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) t += e.results[i][0].transcript + ' '; };
      r.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') fin(null, Object.assign(new Error('Permite el micrófono para hablar con NOCA.'), { name: 'NotAllowedError' })); else if (e.error === 'network') fin(null, new Error('No puedo escucharte: falla internet.')); };
      r.onend = () => fin(t.trim());
      try { r.start(); } catch (e) { fin(null, e); }
    }),
    noEscuchar() { corta?.(); },
    async decir(t) {
      if (!sin) return; const mio = ++turno;
      for (const x of trozos(t)) {
        if (mio !== turno) return;
        await new Promise((ok) => { const u = new SpeechSynthesisUtterance(x), v = vozEs(); if (v) u.voice = v; u.lang = 'es-ES'; u.rate = RITMO[ritmo()] || RITMO.Normal; const reloj = setTimeout(ok, 4000 + x.length * 160); u.onend = u.onerror = () => { clearTimeout(reloj); ok(); }; sin.speak(u); });
      }
    },
    callar() { turno++; sin?.cancel(); },
    volumen: () => 0,
  };
}
export const crearVoz = ({ puente = null, ritmo = () => 'Normal' } = {}) => (puente ? nativa(puente, ritmo) : navegador(ritmo));
