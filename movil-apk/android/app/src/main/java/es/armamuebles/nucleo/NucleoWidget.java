package es.armamuebles.nucleo;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

/**
 * Widgets de Núcleo (grande, mediano y pequeño).
 * Leen el resumen con la clave propia del widget (cos_widget_resumen); nunca usan la sesión de Luis.
 * Se actualizan cada 30 minutos, al tocar ↻ y cuando se abre la app.
 */
public abstract class NucleoWidget extends AppWidgetProvider {
    static final String PREFS = "nucleo_widget";
    static final String ACCION_ACTUALIZAR = "es.armamuebles.nucleo.WIDGET_ACTUALIZAR";
    static final String PANEL = "https://nucleopro.netlify.app/";
    static final Class<?>[] TODOS = { WidgetGrande.class, WidgetMediano.class, WidgetPequeno.class };

    protected abstract int layout();

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        pintarTodos(ctx); // lo último que había, al momento
        descargar(ctx, goAsync());
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        if (ACCION_ACTUALIZAR.equals(intent.getAction())) descargar(ctx, goAsync());
    }

    /** Pide a todos los widgets que se actualicen (lo usa la app). */
    static void pedirActualizar(Context ctx) {
        Intent i = new Intent(ctx, WidgetGrande.class).setAction(ACCION_ACTUALIZAR);
        ctx.sendBroadcast(i);
    }

    private static void descargar(Context ctx, PendingResult pr) {
        final Context app = ctx.getApplicationContext();
        new Thread(() -> {
            try {
                SharedPreferences p = app.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
                String clave = p.getString("clave", null), url = p.getString("url", null), anon = p.getString("anon", null);
                if (clave == null || url == null || anon == null) return;
                HttpURLConnection c = (HttpURLConnection) new URL(url + "/rest/v1/rpc/cos_widget_resumen").openConnection();
                c.setConnectTimeout(10000); c.setReadTimeout(15000);
                c.setRequestMethod("POST"); c.setDoOutput(true);
                c.setRequestProperty("apikey", anon);
                c.setRequestProperty("Content-Type", "application/json");
                try (OutputStream o = c.getOutputStream()) { o.write(new JSONObject().put("p_clave", clave).toString().getBytes("UTF-8")); }
                if (c.getResponseCode() != 200) return;
                String txt;
                try (InputStream in = c.getInputStream(); ByteArrayOutputStream b = new ByteArrayOutputStream()) {
                    byte[] buf = new byte[4096]; int n; while ((n = in.read(buf)) > 0) b.write(buf, 0, n); txt = b.toString("UTF-8");
                }
                JSONObject j = new JSONObject(txt);
                if (j.has("error")) { p.edit().putString("error", j.optString("error")).apply(); }
                else p.edit().putString("datos", txt).remove("error").putLong("at", System.currentTimeMillis()).apply();
                pintarTodos(app);
            } catch (Exception ignored) {
                // sin conexión: se queda lo último que había
            } finally {
                if (pr != null) pr.finish();
            }
        }).start();
    }

    static void pintarTodos(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        JSONObject d;
        try { d = new JSONObject(p.getString("datos", "{}")); } catch (Exception e) { d = new JSONObject(); }
        boolean sinClave = p.getString("clave", null) == null || "clave".equals(p.getString("error", ""));
        for (Class<?> k : TODOS) {
            int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, k));
            if (ids.length == 0) continue;
            int lay = k == WidgetGrande.class ? R.layout.widget_grande : k == WidgetMediano.class ? R.layout.widget_mediano : R.layout.widget_pequeno;
            RemoteViews v = vista(ctx, lay, d, sinClave, p.getLong("at", 0));
            mgr.updateAppWidget(ids, v);
        }
    }

    // ---------- formato ----------
    private static String eur(JSONObject o, String k) {
        if (o == null || o.isNull(k)) return "—";
        DecimalFormatSymbols s = new DecimalFormatSymbols(new Locale("es", "ES"));
        s.setGroupingSeparator('.'); s.setDecimalSeparator(',');
        DecimalFormat f = new DecimalFormat("#,##0", s);
        return f.format(Math.round(o.optDouble(k))) + " €";
    }
    private static String num(JSONObject d, String k) { return d.isNull(k) || !d.has(k) ? "—" : String.valueOf(d.optInt(k)); }
    private static String hora(long ms) {
        if (ms == 0) return "";
        SimpleDateFormat f = new SimpleDateFormat("HH:mm", new Locale("es", "ES"));
        f.setTimeZone(TimeZone.getTimeZone("Europe/Madrid"));
        return f.format(new Date(ms));
    }

    private static RemoteViews vista(Context ctx, int lay, JSONObject d, boolean sinClave, long at) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), lay);
        JSONObject din = d.optJSONObject("dinero");
        int avisos = d.optInt("avisos", 0), sol = d.isNull("solicitudes") ? 0 : d.optInt("solicitudes", 0);
        String sig = d.isNull("siguiente") ? "" : d.optString("siguiente", "");

        // Toques
        PendingIntent app = abrirApp(ctx, "#avisos", 1), abrir = abrirApp(ctx, "", 2);
        v.setOnClickPendingIntent(R.id.w_raiz, abrir);
        if (lay == R.layout.widget_grande) {
            v.setTextViewText(R.id.c_avisos_n, num(d, "avisos"));
            v.setTextViewText(R.id.c_avisos_s, avisos > 0 ? "Toca para verlos" : "Nada nuevo");
            v.setViewVisibility(R.id.c_avisos_punto, avisos > 0 ? View.VISIBLE : View.GONE);
            v.setTextViewText(R.id.c_sol_n, num(d, "solicitudes"));
            v.setTextViewText(R.id.c_sol_s, sol > 0 ? "Sin revisar" : "Ninguna pendiente");
            v.setViewVisibility(R.id.c_sol_punto, sol > 0 ? View.VISIBLE : View.GONE);
            v.setTextViewText(R.id.c_hoy_n, num(d, "trabajos_hoy"));
            v.setTextViewText(R.id.c_hoy_s, sig.isEmpty() ? (d.optInt("pendientes", 0) > 0 ? d.optInt("pendientes") + " pendientes en total" : "Libre") : sig);
            v.setTextViewText(R.id.c_cerrar_n, num(d, "por_cerrar"));
            v.setTextColor(R.id.c_cerrar_n, d.optInt("por_cerrar", 0) > 0 ? 0xFFB45309 : 0xFF16171C);
            v.setTextViewText(R.id.c_cerrar_s, d.optInt("por_cerrar", 0) > 0 ? "Toca para cerrarlos" : "Todo al día");
            v.setTextViewText(R.id.w_total, eur(din, "total"));
            v.setTextViewText(R.id.w_falta, eur(din, "falta"));
            v.setTextViewText(R.id.w_hora, sinClave ? "Abre Núcleo" : at > 0 ? hora(at) : "");
            v.setOnClickPendingIntent(R.id.c_avisos, app);
            v.setOnClickPendingIntent(R.id.c_sol, panel(ctx, "#solicitudes", 3));
            v.setOnClickPendingIntent(R.id.c_hoy, panel(ctx, "#calendario", 4));
            v.setOnClickPendingIntent(R.id.c_cerrar, panel(ctx, "#trabajos", 5));
            v.setOnClickPendingIntent(R.id.c_dinero, panel(ctx, "#finanzas", 6));
            v.setOnClickPendingIntent(R.id.w_act, refrescar(ctx));
        } else {
            v.setTextViewText(R.id.ch_avisos, "🔔 " + num(d, "avisos"));
            v.setTextViewText(R.id.ch_sol, "📨 " + num(d, "solicitudes"));
            int pend = d.optInt("pendientes", 0);
            v.setTextViewText(R.id.ch_pend, lay == R.layout.widget_mediano && d.has("pendientes") ? "🚚 " + pend + (pend == 1 ? " pendiente" : " pendientes") : "🚚 " + num(d, "pendientes"));
            v.setTextViewText(R.id.w_total, eur(din, "total"));
            v.setOnClickPendingIntent(R.id.ch_avisos, app);
            v.setOnClickPendingIntent(R.id.ch_sol, panel(ctx, "#solicitudes", 3));
            v.setOnClickPendingIntent(R.id.ch_pend, panel(ctx, "#trabajos", 5));
            if (lay == R.layout.widget_mediano) {
                v.setTextViewText(R.id.w_ing, din == null ? "—" : "+" + eur(din, "ingresos"));
                v.setTextViewText(R.id.w_gas, din == null ? "—" : "−" + eur(din, "gastos"));
                v.setTextViewText(R.id.w_falta, sinClave ? "Abre Núcleo para activarlo" : "Falta por pagar " + eur(din, "falta"));
                v.setTextViewText(R.id.w_sig, sig.isEmpty() ? (at > 0 ? "Actualizado " + hora(at) : "") : "Hoy · " + sig);
                v.setOnClickPendingIntent(R.id.w_ing_box, panel(ctx, "#finanzas", 6));
                v.setOnClickPendingIntent(R.id.w_gas_box, panel(ctx, "#finanzas", 6));
                v.setOnClickPendingIntent(R.id.w_total_box, panel(ctx, "#finanzas", 6));
            } else {
                v.setTextViewText(R.id.w_falta, sinClave ? "Abre Núcleo para activarlo" : "Falta por pagar " + eur(din, "falta"));
                v.setOnClickPendingIntent(R.id.w_total_box, panel(ctx, "#finanzas", 6));
            }
        }
        return v;
    }

    private static int flags() { return PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE; }
    private static PendingIntent abrirApp(Context ctx, String ruta, int rc) {
        Intent i = new Intent(ctx, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (!ruta.isEmpty()) i.putExtra("ruta", ruta);
        return PendingIntent.getActivity(ctx, rc, i, flags());
    }
    private static PendingIntent panel(Context ctx, String ruta, int rc) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(PANEL + ruta)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(ctx, 100 + rc, i, flags());
    }
    private static PendingIntent refrescar(Context ctx) {
        Intent i = new Intent(ctx, WidgetGrande.class).setAction(ACCION_ACTUALIZAR);
        return PendingIntent.getBroadcast(ctx, 50, i, flags());
    }
}
