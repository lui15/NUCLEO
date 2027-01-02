package es.armamuebles.nucleo;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(WidgetPlugin.class);
        super.onCreate(savedInstanceState);
        NucleoNotifHelper.ensureChannel(this);
        String r0 = getIntent() == null ? null : getIntent().getStringExtra("ruta");
        // si viene a hablar, primero el permiso del micrófono (Android no admite dos preguntas a la vez)
        if (Build.VERSION.SDK_INT >= 33 && (r0 == null || !r0.contains("voz=1"))
                && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(this, new String[]{ Manifest.permission.POST_NOTIFICATIONS }, 4123);
        }
        NucleoWidget.programarAlarma(this);
        irA(getIntent(), 300);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        irA(intent, 200);
    }

    @Override
    public void onResume() {
        super.onResume();
        WidgetIcono.pintar(this, 800);
    }

    @Override
    public void onPause() {
        super.onPause();
        if (NovaVozService.activa && getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().onResume();
            getBridge().getWebView().resumeTimers();
        }
    }

    // El widget abre la app en una sección (p. ej. #avisos o #hablar?voz=1)
    private void irA(Intent intent, long espera) {
        String ruta = intent == null ? null : intent.getStringExtra("ruta");
        if (ruta == null || !ruta.matches("#[a-z]+(\\?[a-z0-9_=&-]+)?")) return;
        intent.removeExtra("ruta");
        ir(ruta, espera, 60);
    }

    // Espera a que la app esté lista (sesión abierta) antes de abrir la sección
    private void ir(String ruta, long espera, int quedan) {
        new android.os.Handler(getMainLooper()).postDelayed(() -> {
            if (getBridge() == null || getBridge().getWebView() == null) return;
            getBridge().getWebView().evaluateJavascript(
                    "window.nucleoListo?(location.hash='" + ruta + "',window.dispatchEvent(new HashChangeEvent('hashchange')),1):0",
                    v -> { if (!"1".equals(v) && quedan > 0) ir(ruta, 300, quedan - 1); }
            );
        }, espera);
    }
}
