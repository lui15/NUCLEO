package es.armamuebles.nucleo;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.core.content.ContextCompat;

import java.io.ByteArrayInputStream;
import java.util.HashMap;

/**
 * Ventanita de Nova encima de la pantalla de inicio (la abre el widget del micrófono).
 * Carga la misma app (https://localhost, misma sesión) en modo ?mini=1, sin abrir Núcleo.
 */
public class NovaMini extends Activity {
    private WebView w;
    private VozNativa voz;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        NovaVozService.mini = true;
        w = new WebView(this);
        w.setBackgroundColor(Color.TRANSPARENT);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        voz = new VozNativa(this, js -> { if (w != null) w.evaluateJavascript(js, null); });
        w.addJavascriptInterface(new Puente(), "NovaMini");
        w.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!"localhost".equals(u.getHost())) return null; // internet (Supabase) va normal
                String p = u.getPath();
                if (p == null || p.equals("/")) p = "/index.html";
                try {
                    return new WebResourceResponse(tipo(p), "UTF-8", getAssets().open("public" + p));
                } catch (Exception e) {
                    return new WebResourceResponse("text/plain", "UTF-8", 404, "No encontrado", new HashMap<>(), new ByteArrayInputStream(new byte[0]));
                }
            }
        });
        w.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest r) { runOnUiThread(() -> r.grant(r.getResources())); }
        });
        setContentView(w);
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) cargar();
        else requestPermissions(new String[]{ Manifest.permission.RECORD_AUDIO }, 7);
    }

    @Override
    public void onRequestPermissionsResult(int rc, String[] p, int[] g) {
        super.onRequestPermissionsResult(rc, p, g);
        if (g.length > 0 && g[0] == PackageManager.PERMISSION_GRANTED) cargar();
        else { Toast.makeText(this, "Permite el micrófono para hablar con Nova", Toast.LENGTH_LONG).show(); finish(); }
    }

    private void cargar() { w.loadUrl("https://localhost/nucleo/index.html?mini=1"); }

    private static String tipo(String p) {
        if (p.endsWith(".js") || p.endsWith(".mjs")) return "application/javascript";
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".svg")) return "image/svg+xml";
        String t = MimeTypeMap.getSingleton().getMimeTypeFromExtension(MimeTypeMap.getFileExtensionFromUrl(p));
        return t == null ? "application/octet-stream" : t;
    }

    private void servicio(boolean on) {
        Intent i = new Intent(this, NovaVozService.class);
        try {
            if (on && ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) ContextCompat.startForegroundService(this, i);
            else if (!on) stopService(i);
        } catch (Exception ignored) { }
    }

    @Override
    protected void onDestroy() {
        servicio(false);
        NovaVozService.mini = false;
        if (voz != null) voz.cerrar();
        if (w != null) { w.loadUrl("about:blank"); w.destroy(); w = null; }
        super.onDestroy();
    }

    private class Puente {
        @JavascriptInterface public void cerrar() { runOnUiThread(NovaMini.this::finish); }
        @JavascriptInterface public void micro(boolean on) { runOnUiThread(() -> servicio(on)); }
        @JavascriptInterface public void escuchar() { voz.escuchar(); }
        @JavascriptInterface public void pararEscuchar() { voz.pararEscuchar(); }
        @JavascriptInterface public void decir(String texto, double ritmo) { voz.decir(texto, ritmo); }
        @JavascriptInterface public void callar() { voz.callar(); }
        @JavascriptInterface public void abrirApp() {
            runOnUiThread(() -> {
                startActivity(new Intent(NovaMini.this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("ruta", "#notas"));
                finish();
            });
        }
    }
}
