package es.armamuebles.nucleo;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Puente entre la app (JS) y los widgets / servicio de voz en segundo plano. */
@CapacitorPlugin(name = "NucleoWidget")
public class WidgetPlugin extends Plugin {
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

    @PluginMethod
    public void guardarToken(PluginCall call) {
        String token = call.getString("token");
        SharedPreferences.Editor ed = prefs().edit();
        if (token == null || token.isEmpty()) ed.remove("token");
        else ed.putString("token", token);
        ed.apply();
        call.resolve();
    }

    @PluginMethod
    public void actualizar(PluginCall call) {
        NucleoWidget.pedirActualizar(getContext());
        call.resolve();
    }

    @PluginMethod
    public void iniciarVozFondo(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getActivity() != null
                && ContextCompat.checkSelfPermission(getContext(), Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(getActivity(), new String[]{ Manifest.permission.POST_NOTIFICATIONS }, 4122);
        }
        Intent svc = new Intent(getContext(), NovaVozService.class);
        ContextCompat.startForegroundService(getContext(), svc);
        call.resolve();
    }

    @PluginMethod
    public void pararVozFondo(PluginCall call) {
        NovaVozService.activa = false;
        getContext().stopService(new Intent(getContext(), NovaVozService.class));
        call.resolve();
    }
}
