package es.armamuebles.nucleo;

import android.content.Context;
import android.content.SharedPreferences;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Puente entre la app (JS) y los widgets: guarda la clave del widget y pide actualizarlos. */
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
        prefs().edit().putString("clave", clave).putString("url", url).putString("anon", anon).remove("error").apply();
        NucleoWidget.pedirActualizar(getContext());
        call.resolve();
    }

    @PluginMethod
    public void actualizar(PluginCall call) {
        NucleoWidget.pedirActualizar(getContext());
        call.resolve();
    }
}
