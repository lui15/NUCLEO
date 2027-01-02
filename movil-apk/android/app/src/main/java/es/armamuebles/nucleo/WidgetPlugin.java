package es.armamuebles.nucleo;

import android.Manifest;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Puente entre la app (JS) y los widgets / servicio de voz en segundo plano. */
@CapacitorPlugin(name = "NucleoWidget")
public class WidgetPlugin extends Plugin {
    private VozNativa voz;
    private VozNativa voz() {
        if (voz == null) voz = new VozNativa(getContext(), js -> { if (getBridge() != null && getBridge().getWebView() != null) getBridge().getWebView().evaluateJavascript(js, null); });
        return voz;
    }

    // Hablar con Compay: oído y voz del propio móvil
    @PluginMethod public void vozEscuchar(PluginCall call) { voz().escuchar(); call.resolve(); }
    @PluginMethod public void vozPararEscuchar(PluginCall call) { voz().pararEscuchar(); call.resolve(); }
    @PluginMethod public void vozDecir(PluginCall call) { voz().decir(call.getString("texto", ""), call.getDouble("ritmo", 1.0)); call.resolve(); }
    @PluginMethod public void vozCallar(PluginCall call) { voz().callar(); call.resolve(); }
    @Override protected void handleOnDestroy() { if (voz != null) voz.cerrar(); super.handleOnDestroy(); }

    private SharedPreferences prefs() { return getContext().getSharedPreferences(NucleoWidget.PREFS, Context.MODE_PRIVATE); }

    @PluginMethod
    public void estado(PluginCall call) {
        SharedPreferences p = prefs();
        JSObject r = new JSObject();
        r.put("tiene", p.getString("clave", null) != null && !"clave".equals(p.getString("error", "")));
        call.resolve(r);
    }

    @PluginMethod
    public void guardar(PluginCall call) {
        String clave = call.getString("clave"), url = call.getString("url"), anon = call.getString("anon");
        if (clave == null || url == null || anon == null) { call.reject("Faltan datos"); return; }
        SharedPreferences.Editor ed = prefs().edit().putString("clave", clave).putString("url", url).putString("anon", anon).remove("error");
        String token = call.getString("token");
        if (token != null && !token.isEmpty()) ed.putString("token", token);
        ed.apply();
        NucleoWidget.programarAlarma(getContext());
        NucleoWidget.pedirActualizar(getContext());
        call.resolve();
    }

    // (9-12) Token de Firebase para los avisos push de Núcleo
    @PluginMethod
    public void pushToken(PluginCall call) {
        try {
            if (com.google.firebase.FirebaseApp.getApps(getContext()).isEmpty()) { call.reject("sin firebase"); return; }
            com.google.firebase.messaging.FirebaseMessaging.getInstance().getToken().addOnCompleteListener(t -> {
                if (!t.isSuccessful() || t.getResult() == null) { call.reject("sin token"); return; }
                JSObject r = new JSObject(); r.put("token", t.getResult()); call.resolve(r);
            });
        } catch (Exception e) { call.reject("sin firebase"); }
    }

    @PluginMethod
    public void guardarToken(PluginCall call) {
        String token = call.getString("token");
        SharedPreferences.Editor ed = prefs().edit();
        if (token == null || token.isEmpty()) ed.remove("token");
        else ed.putString("token", token);
        ed.apply();
        call.resolve();
    }

    /** Lo que Luis ya ha leído dentro de la app deja de estar arriba y de contar en el icono. */
    @PluginMethod
    public void avisosLeidos(PluginCall call) {
        com.getcapacitor.JSArray ids = call.getArray("ids");
        androidx.core.app.NotificationManagerCompat nm = androidx.core.app.NotificationManagerCompat.from(getContext());
        if (ids != null) for (int i = 0; i < ids.length(); i++) {
            String id = ids.optString(i, "");
            if (id.isEmpty()) continue;
            nm.cancel(id.hashCode()); nm.cancel(("aviso:" + id).hashCode());
        }
        WidgetIcono.pintar(getContext(), 500);
        call.resolve();
    }

    @PluginMethod
    public void actualizar(PluginCall call) {
        NucleoWidget.pedirActualizar(getContext());
        call.resolve();
    }

    @PluginMethod
    public void iniciarVozFondo(PluginCall call) {
        // Sin el permiso de micrófono Android cierra la app al arrancar el servicio
        if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) { call.reject("Sin micrófono"); return; }
        Intent svc = new Intent(getContext(), NovaVozService.class);
        try { ContextCompat.startForegroundService(getContext(), svc); call.resolve(); } catch (Exception e) { call.reject("No se pudo"); }
    }

    /** Pide a Android poner el widget del micrófono en la pantalla de inicio. */
    @PluginMethod
    public void ponerMicro(PluginCall call) {
        JSObject r = new JSObject();
        AppWidgetManager m = AppWidgetManager.getInstance(getContext());
        r.put("ok", Build.VERSION.SDK_INT >= 26 && m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new ComponentName(getContext(), WidgetMicro.class), null, null));
        call.resolve(r);
    }

    @PluginMethod
    public void pararVozFondo(PluginCall call) {
        NovaVozService.activa = false;
        getContext().stopService(new Intent(getContext(), NovaVozService.class));
        call.resolve();
    }
}
