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
        if (Build.VERSION.SDK_INT >= 33
                && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(this, new String[]{ Manifest.permission.POST_NOTIFICATIONS }, 4123);
        }
        NucleoWidget.programarAlarma(this);
        irA(getIntent(), 1500);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        irA(intent, 200);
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
        new android.os.Handler(getMainLooper()).postDelayed(() -> {
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().evaluateJavascript(
                        "location.hash='" + ruta + "';window.dispatchEvent(new HashChangeEvent('hashchange'));",
                        null
                );
            }
        }, espera);
    }
}
