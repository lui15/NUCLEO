package es.armamuebles.nucleo;

import android.content.Intent;
import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(WidgetPlugin.class);
        super.onCreate(savedInstanceState);
        irA(getIntent(), 1500);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        irA(intent, 200);
    }

    // El widget abre la app en una sección (p. ej. #avisos)
    private void irA(Intent intent, long espera) {
        String ruta = intent == null ? null : intent.getStringExtra("ruta");
        if (ruta == null || !ruta.matches("#[a-z]+")) return;
        intent.removeExtra("ruta");
        new android.os.Handler(getMainLooper()).postDelayed(() -> {
            if (getBridge() != null) getBridge().getWebView().evaluateJavascript("location.hash='" + ruta + "'", null);
        }, espera);
    }
}
