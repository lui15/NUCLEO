// Tramo · motor de NOCA con Claude Haiku (lo comparten el panel del ordenador y la app).
// Escribir y hablar van por la misma conversación. Al hablar: se escucha, se piensa, se contesta en alto y se vuelve a escuchar.
// La clave está en Supabase (función nucleo-haiku). Las herramientas las ejecuta quien crea la directora.
const HORA = () => new Date().toLocaleString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const VIEJA_MS = 30 * 60 * 1000, LARGA = 90, PASOS = 10;

// pedir({ system, tools, messages }) → { content, stop_reason }
// alOir(texto) → true si la app ya se encarga de lo que ha dicho Luis · esperando() → true si aún falta una respuesta de la laptop
export function crearDirectora({ pedir, preparar = async () => {}, declaraciones, ejecutar, sistema, alEvento, voz, alOir = () => false, esperando = () => false }) {
  const tools = declaraciones.map((d) => ({ name: d.name, description: d.description, input_schema: d.parametersJsonSchema }));
  const S = { msgs: [], system: '', ultima: 0, charla: [], notas: [], vida: 0, cola: Promise.resolve(), enCola: 0, estado: 'cerrado', modoVoz: false, llamada: 0, muted: false, despierta: null };
  const emitir = (e) => { try { alEvento(e); } catch (err) { console.error(err); } };
  const ponerEstado = (estado) => { if (S.estado !== estado) { S.estado = estado; emitir({ tipo: 'estado', estado }); } };
  const reposo = () => ponerEstado(S.modoVoz ? 'escuchando' : S.msgs.length ? 'listo' : 'cerrado');
  const recuerda = (quien, t) => { S.charla.push(`${quien}: ${t.slice(0, 600)}`); if (S.charla.length > 12) S.charla.shift(); };

  // Todo pasa de uno en uno: una pregunta, su respuesta y, si toca, leerla en alto.
  function encola(hacer) {
    S.enCola++; voz?.noEscuchar();
    const vida = S.vida, p = S.cola.then(() => (vida === S.vida ? hacer(vida) : null)).catch((e) => console.error(e)).finally(() => { S.enCola--; });
    S.cola = p; return p;
  }
  async function habla(t) {
    if (!S.modoVoz || !t) return;
    const ll = S.llamada; ponerEstado('hablando');
    await voz.decir(t); if (ll === S.llamada && S.modoVoz && S.estado === 'hablando') ponerEstado('escuchando');
  }
  // Lo ya enviado nunca se toca; si la conversación es vieja o muy larga se empieza otra, contándole lo último que hablasteis.
  async function abrir() {
    if (S.msgs.length && Date.now() - S.ultima < VIEJA_MS && S.msgs.length < LARGA) return;
    ponerEstado('conectando'); await preparar();
    if (S.charla.length) S.notas.unshift('Lo último que hablasteis:\n' + S.charla.join('\n'));
    S.msgs = []; S.system = sistema();
  }
  async function turno(t, vida) {
    const sigue = () => vida === S.vida; let ok = false;
    try {
      await abrir(); if (!sigue()) return;
      const notas = S.notas.splice(0);
      S.msgs.push({ role: 'user', content: [{ type: 'text', text: `(Ahora: ${HORA()})${notas.length ? '\n' + notas.join('\n') : ''}` }, { type: 'text', text: t }] });
      recuerda('Luis', t);
      for (let i = 0; ; i++) {
        ponerEstado('pensando');
        const r = await pedir({ system: S.system, tools, messages: S.msgs }); if (!sigue()) return;
        S.ultima = Date.now();
        if (!['end_turn', 'tool_use', 'stop_sequence'].includes(r?.stop_reason) || !r.content?.length) throw new Error(r?.stop_reason === 'refusal' ? 'NOCA no ha querido contestar a eso.' : 'La respuesta se ha quedado a medias. Pídemelo otra vez.');
        S.msgs.push({ role: 'assistant', content: r.content });
        const dice = r.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim(), usa = r.stop_reason === 'tool_use' ? r.content.filter((b) => b.type === 'tool_use') : [];
        if (dice) { emitir({ tipo: 'texto', rol: 'ella', trozo: dice, nuevo: true }); recuerda('NOCA', dice); }
        if (!usa.length) { ok = true; ponerEstado(S.modoVoz ? 'hablando' : 'listo'); emitir({ tipo: 'fin-turno' }); await habla(dice); return; }
        const [res] = await Promise.all([Promise.all(usa.map((b) => usar(b, i >= PASOS))), habla(dice)]);
        S.msgs.push({ role: 'user', content: res }); if (!sigue()) return;
        if (i > PASOS) throw new Error('Le he dado demasiadas vueltas. Pídemelo de otra forma.');
      }
    } catch (e) {
      if (!sigue()) return;
      // Si Haiku no acepta la conversación, la siguiente pregunta empieza una limpia.
      if (/no ha aceptado|no válida|demasiado larga|a medias|no ha querido|demasiadas vueltas/.test(e?.message)) S.msgs = [];
      emitir({ tipo: 'error', mensaje: 'No he podido contestarte: ' + (e?.message || e) });
      await habla('No he podido. Mira la pantalla.');
    } finally { if (sigue() && !ok) reposo(); }
  }
  async function usar(b, basta) {
    let out;
    if (basta) out = { error: 'Demasiados pasos seguidos. Contesta con lo que ya tienes.' };
    else { emitir({ tipo: 'herramienta', nombre: b.name }); try { out = await ejecutar(b.name, b.input || {}); } catch (e) { out = { error: e?.message || String(e) }; } }
    let txt; try { txt = JSON.stringify(out ?? { ok: true }); } catch { txt = '{"error":"Resultado no válido"}'; }
    return { type: 'tool_result', tool_use_id: b.id, content: txt.length > 12000 ? txt.slice(0, 12000) + ' (recortado)' : txt, ...(out?.error ? { is_error: true } : {}) };
  }

  // ---------- hablando ----------
  async function empezarVoz({ saludo = 'Dime, Luis.', nota = '' } = {}) {
    if (S.modoVoz) return;
    S.modoVoz = true; S.muted = false; const ll = ++S.llamada; ponerEstado('conectando');
    try {
      await voz.permiso(); if (!S.modoVoz || ll !== S.llamada) return;
      emitir({ tipo: 'micro', abierto: true });
      if (nota) S.notas.push(nota);
      emitir({ tipo: 'texto', rol: 'ella', trozo: saludo, nuevo: true });
      encola(() => habla(saludo)); await bucle(ll);
    } catch (e) {
      if (ll !== S.llamada) return;
      pararVoz(); emitir({ tipo: 'error', mensaje: /permission|NotAllowed/i.test(String(e?.name || '') + (e?.message || '')) ? 'Permite el micrófono para hablar con NOCA.' : e?.message || String(e) });
    }
  }
  async function bucle(ll) {
    const viva = () => S.modoVoz && ll === S.llamada; let vacias = 0;
    while (viva()) {
      if (S.enCola) { await S.cola; continue; }
      if (S.muted) { await new Promise((r) => { S.despierta = r; }); continue; }
      ponerEstado('escuchando');
      const t = await voz.escuchar(); if (!viva()) return;
      if (t === null) { await new Promise((r) => setTimeout(r, 60)); continue; } // se ha dejado de escuchar para contestar
      if (!t) { if (++vacias >= 5 && !esperando()) return pararVoz(); await new Promise((r) => setTimeout(r, 250)); continue; } // nadie habla: se cuelga sola
      vacias = 0; emitir({ tipo: 'texto', rol: 'yo', trozo: t, nuevo: true });
      if (alOir(t)) recuerda('Luis', t); else await enviarTexto(t);
    }
  }
  function pararVoz() {
    if (!S.modoVoz) return;
    S.modoVoz = false; S.llamada++; voz.noEscuchar(); voz.callar(); S.despierta?.(); S.despierta = null;
    emitir({ tipo: 'micro', abierto: false }); if (!S.enCola) reposo(); else ponerEstado('pensando');
  }
  function enviarTexto(t) { t = String(t || '').trim(); return t ? encola((vida) => turno(t, vida)) : Promise.resolve(); }
  function olvidar() { S.vida++; S.msgs = []; S.charla = []; S.notas = []; S.ultima = 0; voz?.callar(); ponerEstado(S.modoVoz ? 'escuchando' : 'cerrado'); }

  return {
    enviarTexto, empezarVoz, pararVoz, olvidar,
    // Una frase de la app, sin preguntar a Haiku
    decir(t) { if (S.modoVoz) encola(() => habla(t)); },
    // Tocar el círculo mientras habla: se calla y escucha
    cortar() { if (S.modoVoz && S.estado === 'hablando') voz.callar(); },
    silenciar(b) { S.muted = b; if (b) voz.noEscuchar(); else { S.despierta?.(); S.despierta = null; } },
    contextoNuevo(t) { S.notas.push(String(t)); while (S.notas.length > 6) S.notas.shift(); },
    cerrar() { pararVoz(); olvidar(); },
    volumen() { return !S.modoVoz ? 0 : S.estado === 'hablando' ? 0.35 + 0.25 * Math.sin(Date.now() / 130) * Math.sin(Date.now() / 310) : S.estado === 'escuchando' && !S.muted ? voz.volumen() || 0.06 : 0; },
    get estado() { return S.estado; },
    get enVoz() { return S.modoVoz; },
    get silenciado() { return S.muted; },
  };
}
