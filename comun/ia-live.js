// Núcleo · motor de Nova con Gemini Live (lo comparten el panel del ordenador y la APK).
// Una sola sesión sirve para todo:
//   - modo texto: escribes (o dictas) y la respuesta llega escrita, en directo (transcripción, sin sonido);
//   - modo voz: conversación fluida con micrófono abierto, voz de Gemini y se le puede cortar.
// El token es efímero (función nucleo-gemini); la clave de Google nunca llega aquí.
// Las herramientas las ejecuta quien crea la directora (panel: datos ya cargados; APK: función nucleo-datos).

const b64aBytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
function bytesAb64(buf) {
  const u = new Uint8Array(buf); let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}

export function crearDirectora({ cargarGenAI, obtenerToken, declaraciones, ejecutar, sistema, alEvento, worklet = 'voz-worklet.js', voz = () => 'Kore', inactividadMs = 4 * 60 * 1000 }) {
  const S = {
    sesion: null, abriendo: null, gen: 0, handle: null, cerrando: false,
    modoVoz: false, muted: false, ctxIn: null, ctxOut: null, stream: null, nodo: null, analizador: null,
    fuentes: new Set(), siguiente: 0, volIn: 0, estado: 'cerrado', turnoAbierto: { yo: false, ella: false },
    temporizador: 0, esperando: false,
  };
  const emitir = (e) => { try { alEvento(e); } catch (err) { console.error(err); } };
  const ponerEstado = (estado) => { if (S.estado !== estado) { S.estado = estado; emitir({ tipo: 'estado', estado }); } };
  const tocar = () => { clearTimeout(S.temporizador); if (!S.modoVoz) S.temporizador = setTimeout(() => cerrarSesion(), inactividadMs); };

  // ---------- audio de salida ----------
  function cortarAudio() { for (const f of S.fuentes) { try { f.stop(); } catch { /* */ } } S.fuentes.clear(); S.siguiente = 0; }
  function reproducir(b64) {
    if (!S.modoVoz || !S.ctxOut) return; // en modo texto no suena
    const ctx = S.ctxOut, by = b64aBytes(b64), n = by.length >> 1, dv = new DataView(by.buffer), f = new Float32Array(n);
    for (let i = 0; i < n; i++) f[i] = dv.getInt16(i * 2, true) / 32768;
    const buf = ctx.createBuffer(1, n, 24000); buf.copyToChannel(f, 0);
    const src = ctx.createBufferSource(); src.buffer = buf; src.connect(S.analizador);
    const t = Math.max(ctx.currentTime + 0.02, S.siguiente); src.start(t); S.siguiente = t + buf.duration;
    S.fuentes.add(src);
    src.onended = () => { S.fuentes.delete(src); if (!S.fuentes.size && S.modoVoz) ponerEstado('escuchando'); };
    ponerEstado('hablando');
  }

  // ---------- mensajes de Gemini ----------
  function texto(rol, trozo) {
    if (!trozo) return;
    const nuevo = !S.turnoAbierto[rol]; S.turnoAbierto[rol] = true;
    if (rol === 'ella') S.turnoAbierto.yo = false;
    emitir({ tipo: 'texto', rol, trozo, nuevo });
  }
  async function herramientas(calls) {
    const functionResponses = await Promise.all((calls || []).map(async (fc) => {
      emitir({ tipo: 'herramienta', nombre: fc.name });
      let out;
      try { out = await ejecutar(fc.name, fc.args || {}); } catch (e) { out = { error: e?.message || String(e) }; }
      let txt = ''; try { txt = JSON.stringify(out); } catch { out = { error: 'Resultado no válido' }; }
      if (txt.length > 12000) out = { resumen_recortado: txt.slice(0, 12000) };
      return { id: fc.id, name: fc.name, response: { result: out } };
    }));
    try { S.sesion?.sendToolResponse({ functionResponses }); } catch { /* sesión cerrada */ }
  }
  function alMensaje(m) {
    const sc = m.serverContent;
    if (sc) {
      if (sc.interrupted) { cortarAudio(); S.turnoAbierto.ella = false; emitir({ tipo: 'cortada' }); }
      for (const p of sc.modelTurn?.parts || []) if (p.inlineData?.data) reproducir(p.inlineData.data);
      if (sc.inputTranscription?.text) texto('yo', sc.inputTranscription.text);
      if (sc.outputTranscription?.text) { if (S.estado === 'pensando') ponerEstado(S.modoVoz ? 'hablando' : 'escribiendo'); texto('ella', sc.outputTranscription.text); }
      if (sc.turnComplete) {
        S.turnoAbierto = { yo: false, ella: false }; S.esperando = false;
        emitir({ tipo: 'fin-turno' });
        if (!S.modoVoz) ponerEstado('listo'); else if (!S.fuentes.size) ponerEstado('escuchando');
      }
    }
    if (m.toolCall?.functionCalls?.length) herramientas(m.toolCall.functionCalls);
    if (m.sessionResumptionUpdate?.newHandle) S.handle = m.sessionResumptionUpdate.newHandle;
    if (m.goAway) reconectar();
    tocar();
  }

  // ---------- sesión ----------
  async function abrir(handle) {
    const gen = ++S.gen; let viva = false, motivo = '';
    const [{ GoogleGenAI }, { token, modelo }] = await Promise.all([cargarGenAI(), obtenerToken()]);
    const ai = new GoogleGenAI({ apiKey: token, httpOptions: { apiVersion: 'v1beta' } });
    const s = await ai.live.connect({
      model: modelo,
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voz() } } },
        systemInstruction: { parts: [{ text: sistema() }] },
        tools: [{ functionDeclarations: declaraciones }],
        inputAudioTranscription: {}, outputAudioTranscription: {},
        realtimeInputConfig: { automaticActivityDetection: { silenceDurationMs: 500, prefixPaddingMs: 200 } },
        contextWindowCompression: { slidingWindow: {} },
        sessionResumption: handle ? { handle } : {},
      },
      callbacks: {
        onmessage: alMensaje,
        onerror: (e) => emitir({ tipo: 'error', mensaje: 'La conexión con Gemini ha fallado: ' + (e?.message || 'error de red') }),
        onclose: (e) => {
          if (!viva) { motivo = e?.reason || ''; return; } // no llegó a abrirse: lo cuenta quien la pidió
          if (gen !== S.gen) return; // es una conexión vieja que se cerró al reconectar
          S.sesion = null;
          if (!S.cerrando && e?.code && e.code !== 1000) {
            const m = /quota|exceed|429|RESOURCE_EXHAUSTED/i.test(e.reason || '') ? 'Se ha acabado el límite gratuito de Gemini por ahora. Activa la facturación en Google AI Studio para quitar el límite.' : `Gemini cerró la conexión (${e.code}${e.reason ? ': ' + e.reason : ''}).`;
            emitir({ tipo: 'error', mensaje: m });
          }
          if (S.modoVoz) pararVoz();
          ponerEstado('cerrado');
        },
      },
    }).catch((e) => { throw new Error(motivo || e?.message || String(e)); });
    viva = true;
    return s;
  }
  async function asegurarSesion() {
    if (S.sesion) return S.sesion;
    if (!S.abriendo) {
      S.cerrando = false; ponerEstado('conectando');
      S.abriendo = abrir(S.handle).then((s) => { S.sesion = s; return s; }).catch(async (e) => {
        if (S.handle) { S.handle = null; const s = await abrir(null); S.sesion = s; return s; } // la reanudación caducó: sesión nueva
        throw e;
      }).finally(() => { S.abriendo = null; });
    }
    return S.abriendo;
  }
  async function reconectar() {
    if (!S.handle || S.cerrando) return;
    try { const vieja = S.sesion; const nueva = await abrir(S.handle); S.sesion = nueva; try { vieja?.close(); } catch { /* */ } } catch (e) { emitir({ tipo: 'error', mensaje: 'No he podido mantener la conversación: ' + (e?.message || e) }); }
  }
  function cerrarSesion() {
    S.cerrando = true; clearTimeout(S.temporizador);
    try { S.sesion?.close(); } catch { /* */ }
    S.sesion = null; ponerEstado('cerrado');
  }

  // ---------- micrófono (modo voz) ----------
  async function empezarVoz(saludo = 'Luis acaba de abrir la conversación por voz. Salúdale en una frase muy corta y espera.') {
    if (S.modoVoz) return;
    S.modoVoz = true; S.muted = false; ponerEstado('conectando');
    try {
      S.ctxOut = S.ctxOut || new AudioContext({ sampleRate: 24000 });
      if (S.ctxOut.state === 'suspended') await Promise.race([S.ctxOut.resume(), new Promise((r) => setTimeout(r, 800))]);
      if (!S.analizador) { S.analizador = S.ctxOut.createAnalyser(); S.analizador.fftSize = 512; S.analizador.connect(S.ctxOut.destination); }
      S.stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (!S.modoVoz) return S.stream.getTracks().forEach((t) => t.stop()); // colgó mientras se abría el micrófono
      emitir({ tipo: 'micro', abierto: true });
      S.ctxIn = new AudioContext({ sampleRate: 16000 });
      await S.ctxIn.audioWorklet.addModule(worklet);
      await asegurarSesion();
      if (!S.modoVoz) return;
      const fuente = S.ctxIn.createMediaStreamSource(S.stream);
      S.nodo = new AudioWorkletNode(S.ctxIn, 'captura-pcm');
      S.nodo.port.onmessage = ({ data }) => {
        S.volIn = data.rms;
        if (S.muted || !S.sesion) return;
        try { S.sesion.sendRealtimeInput({ audio: { data: bytesAb64(data.pcm), mimeType: 'audio/pcm;rate=16000' } }); } catch { /* reconectando */ }
      };
      fuente.connect(S.nodo);
      clearTimeout(S.temporizador);
      ponerEstado('escuchando');
      S.sesion.sendClientContent({ turns: [{ role: 'user', parts: [{ text: `(${saludo})` }] }], turnComplete: true });
    } catch (e) {
      pararVoz();
      const m = /permission|NotAllowed/i.test(String(e?.name || e?.message)) ? 'Permite el micrófono para hablar con Nova.' : 'No he podido empezar la conversación: ' + (e?.message || e);
      emitir({ tipo: 'error', mensaje: m });
      ponerEstado(S.sesion ? 'listo' : 'cerrado');
    }
  }
  function pararVoz() {
    if (!S.modoVoz) return;
    S.modoVoz = false; cortarAudio(); emitir({ tipo: 'micro', abierto: false });
    try { S.nodo?.disconnect(); } catch { /* */ }
    S.stream?.getTracks().forEach((t) => t.stop());
    S.ctxIn?.close().catch(() => {}); S.ctxIn = null; S.nodo = null; S.stream = null; S.volIn = 0;
    try { S.sesion?.sendRealtimeInput({ audioStreamEnd: true }); } catch { /* */ }
    ponerEstado(S.sesion ? 'listo' : 'cerrado'); tocar();
  }

  // ---------- texto ----------
  async function enviarTexto(t) {
    t = String(t || '').trim(); if (!t) return;
    // preparar el audio con el gesto del usuario por si luego pasa a voz
    try { S.ctxOut = S.ctxOut || new AudioContext({ sampleRate: 24000 }); } catch { /* */ }
    S.esperando = true;
    try {
      await asegurarSesion();
      S.turnoAbierto = { yo: false, ella: false };
      ponerEstado('pensando');
      S.sesion.sendClientContent({ turns: [{ role: 'user', parts: [{ text: t }] }], turnComplete: true });
      tocar();
    } catch (e) {
      S.esperando = false; ponerEstado('cerrado');
      emitir({ tipo: 'error', mensaje: 'No he podido hablar con Gemini: ' + (e?.message || e) });
    }
  }

  function volumen() {
    if (!S.modoVoz) return 0;
    if (S.fuentes.size && S.analizador) { const a = new Float32Array(S.analizador.fftSize); S.analizador.getFloatTimeDomainData(a); let s = 0; for (const v of a) s += v * v; return Math.min(1, Math.sqrt(s / a.length) * 5); }
    return Math.min(1, S.volIn * 6);
  }

  return {
    enviarTexto, empezarVoz, pararVoz, volumen,
    silenciar(b) { S.muted = b; },
    contextoNuevo(t) { try { S.sesion?.sendClientContent({ turns: [{ role: 'user', parts: [{ text: t }] }], turnComplete: false }); } catch { /* */ } },
    olvidar() { S.handle = null; cerrarSesion(); },
    cerrar() { pararVoz(); cerrarSesion(); },
    get estado() { return S.estado; },
    get enVoz() { return S.modoVoz; },
    get silenciado() { return S.muted; },
  };
}
