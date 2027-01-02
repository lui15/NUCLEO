package es.armamuebles.nucleo;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Locale;

/**
 * Oído y voz de Compay con lo que trae Android: pasa a texto lo que dice Luis y lee en alto la respuesta de Haiku.
 * La usan la app (WidgetPlugin) y la ventanita del micrófono (NovaMini). Avisa a la página con window.nocaVoz({ e: … }).
 */
class VozNativa implements RecognitionListener {
    interface Pagina { void ejecuta(String js); }

    private final Context ctx;
    private final Pagina pagina;
    private final Handler h = new Handler(Looper.getMainLooper());
    private SpeechRecognizer oido;
    private boolean oyendo = false;
    private long ultimoVol = 0;
    private TextToSpeech tts;
    private boolean lista = false;
    private Runnable pendiente;
    private int n = 0;

    VozNativa(Context ctx, Pagina pagina) { this.ctx = ctx.getApplicationContext(); this.pagina = pagina; }

    private void di(String e, String k, Object v) {
        try {
            JSONObject o = new JSONObject().put("e", e);
            if (k != null) o.put(k, v);
            String js = "window.nocaVoz&&window.nocaVoz(" + o.toString().replace("\u2028", " ").replace("\u2029", " ") + ")";
            h.post(() -> pagina.ejecuta(js));
        } catch (Exception ignored) { }
    }

    // ---------- escuchar ----------
    void escuchar() { h.post(() -> {
        try {
            if (!SpeechRecognizer.isRecognitionAvailable(ctx)) { di("error", "m", "Este móvil no tiene activado el reconocimiento de voz."); return; }
            suelta();
            oido = SpeechRecognizer.createSpeechRecognizer(ctx);
            oido.setRecognitionListener(this);
            oyendo = true;
            oido.startListening(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
                    .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                    .putExtra(RecognizerIntent.EXTRA_LANGUAGE, "es-ES")
                    .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
                    .putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, ctx.getPackageName())
                    .putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1500L)
                    .putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 1500L));
        } catch (Exception e) { oyendo = false; di("error", "m", "No he podido abrir el micrófono."); }
    }); }

    void pararEscuchar() { h.post(this::suelta); }

    private void suelta() {
        oyendo = false;
        if (oido != null) { try { oido.cancel(); oido.destroy(); } catch (Exception ignored) { } oido = null; }
    }

    @Override public void onResults(Bundle b) {
        if (!oyendo) return;
        ArrayList<String> l = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        suelta();
        di("final", "t", l == null || l.isEmpty() ? "" : l.get(0));
    }

    @Override public void onError(int c) {
        if (!oyendo) return;
        suelta();
        if (c == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) di("error", "m", "Permite el micrófono para hablar con Compay.");
        else if (c == SpeechRecognizer.ERROR_NETWORK || c == SpeechRecognizer.ERROR_NETWORK_TIMEOUT) di("error", "m", "No puedo escucharte: falla internet.");
        else if (c == 12 || c == 13) di("error", "m", "Falta el español en el reconocimiento de voz del móvil.");
        else di("nada", null, null); // nadie ha hablado o no se ha entendido: la página vuelve a escuchar
    }

    @Override public void onRmsChanged(float db) {
        long t = System.currentTimeMillis();
        if (!oyendo || t - ultimoVol < 90) return;
        ultimoVol = t;
        di("vol", "v", Math.round(Math.max(0, Math.min(1, (db + 2) / 12)) * 100) / 100.0);
    }

    @Override public void onReadyForSpeech(Bundle b) { }
    @Override public void onBeginningOfSpeech() { }
    @Override public void onBufferReceived(byte[] b) { }
    @Override public void onEndOfSpeech() { }
    @Override public void onPartialResults(Bundle b) { }
    @Override public void onEvent(int t, Bundle b) { }

    // ---------- hablar ----------
    void decir(String texto, double ritmo) { h.post(() -> {
        Runnable r = () -> {
            tts.setSpeechRate((float) ritmo);
            if (tts.speak(texto, TextToSpeech.QUEUE_FLUSH, null, "noca" + (++n)) != TextToSpeech.SUCCESS) di("dicho", null, null);
        };
        if (tts != null && lista) { r.run(); return; }
        pendiente = r;
        if (tts == null) tts = new TextToSpeech(ctx, s -> h.post(() -> {
            if (s != TextToSpeech.SUCCESS || tts == null) { apagaVoz(); di("dicho", null, null); return; }
            tts.setLanguage(new Locale("es", "ES"));
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { }
                @Override public void onDone(String id) { fin(id); }
                @Override public void onError(String id) { fin(id); }
            });
            lista = true;
            if (pendiente != null) { pendiente.run(); pendiente = null; }
        }));
    }); }

    private void fin(String id) { h.post(() -> { if (id.equals("noca" + n)) di("dicho", null, null); }); }

    void callar() { h.post(() -> { pendiente = null; n++; if (tts != null && lista) tts.stop(); }); }

    private void apagaVoz() { if (tts != null) { try { tts.shutdown(); } catch (Exception ignored) { } } tts = null; lista = false; pendiente = null; }

    void cerrar() { h.post(() -> { suelta(); apagaVoz(); }); }
}
