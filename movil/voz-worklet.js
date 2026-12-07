// Núcleo · captura del micrófono para Gemini Live: PCM 16 bits, mono, a la frecuencia del AudioContext (16 kHz).
// Envía trozos de ~32 ms al hilo principal junto con el volumen (para animar el círculo).
class CapturaPCM extends AudioWorkletProcessor {
  constructor() { super(); this.buf = new Int16Array(512); this.n = 0; this.suma = 0; }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch) return true;
    for (let i = 0; i < ch.length; i++) {
      const v = Math.max(-1, Math.min(1, ch[i]));
      this.buf[this.n++] = v < 0 ? v * 0x8000 : v * 0x7fff;
      this.suma += v * v;
      if (this.n === this.buf.length) {
        const rms = Math.sqrt(this.suma / this.n);
        this.port.postMessage({ pcm: this.buf.buffer, rms }, [this.buf.buffer]);
        this.buf = new Int16Array(512); this.n = 0; this.suma = 0;
      }
    }
    return true;
  }
}
registerProcessor('captura-pcm', CapturaPCM);
