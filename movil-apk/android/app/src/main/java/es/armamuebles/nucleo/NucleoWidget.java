package es.armamuebles.nucleo;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.os.Bundle;
import android.util.DisplayMetrics;
import android.net.Uri;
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
    public void onAppWidgetOptionsChanged(Context ctx, AppWidgetManager mgr, int id, Bundle o) {
        pintarTodos(ctx); // cambió de tamaño: se vuelve a dibujar a su medida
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
            for (int id : ids) {
                try { mgr.updateAppWidget(id, vista(ctx, mgr, id, lay, d, sinClave, p.getLong("at", 0))); }
                catch (Exception ignored) { /* si falla el dibujo se queda lo anterior */ }
            }
        }
    }

    // ---------- formato ----------
    static String eur(JSONObject o, String k) {
        if (o == null || o.isNull(k) || !o.has(k)) return "—";
        return euros(o.optDouble(k));
    }
    static String euros(double v) {
        DecimalFormatSymbols s = new DecimalFormatSymbols(new Locale("es", "ES"));
        s.setGroupingSeparator('.'); s.setDecimalSeparator(',');
        DecimalFormat f = new DecimalFormat("#,##0", s);
        return f.format(Math.round(v)) + " €";
    }
    static String hora(long ms) {
        if (ms == 0) return "";
        SimpleDateFormat f = new SimpleDateFormat("HH:mm", new Locale("es", "ES"));
        f.setTimeZone(TimeZone.getTimeZone("Europe/Madrid"));
        return f.format(new Date(ms));
    }

    /** Dibuja el widget (dirección Aurora) a la medida real de ese widget y pone las zonas táctiles. */
    private static RemoteViews vista(Context ctx, AppWidgetManager mgr, int id, int lay, JSONObject d, boolean sinClave, long at) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), lay);
        // Medida del widget en dp
        Bundle o = mgr.getAppWidgetOptions(id);
        boolean apaisado = ctx.getResources().getConfiguration().orientation == Configuration.ORIENTATION_LANDSCAPE;
        int wDp = o.getInt(apaisado ? AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH : AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH);
        int hDp = o.getInt(apaisado ? AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT : AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT);
        if (wDp <= 0) wDp = lay == R.layout.widget_pequeno ? 170 : 330;
        if (hDp <= 0) hDp = lay == R.layout.widget_grande ? 300 : lay == R.layout.widget_mediano ? 190 : 180;
        DisplayMetrics m = ctx.getResources().getDisplayMetrics();
        // nitidez: densidad real, con tope de memoria (~1,3 Mpx por widget)
        float k = (float) Math.min(m.density, Math.sqrt(1_300_000.0 / (wDp * (double) hDp)));
        AuroraPintor pintor = new AuroraPintor(Math.round(wDp * k), Math.round(hDp * k), k, d, sinClave, at);
        Bitmap img = lay == R.layout.widget_grande ? pintor.grande() : lay == R.layout.widget_mediano ? pintor.mediano() : pintor.pequeno();
        v.setImageViewBitmap(R.id.w_img, img);

        // Toques
        v.setOnClickPendingIntent(R.id.w_raiz, abrirApp(ctx, "", 2));
        v.setOnClickPendingIntent(R.id.z_cab, abrirApp(ctx, "#avisos", 1));
        PendingIntent fin = panel(ctx, "#finanzas", 6);
        if (lay == R.layout.widget_grande) {
            v.setOnClickPendingIntent(R.id.z_act, refrescar(ctx));
            v.setOnClickPendingIntent(R.id.z_hero, fin);
            v.setOnClickPendingIntent(R.id.z_mov, fin);
            v.setOnClickPendingIntent(R.id.z_avisos, abrirApp(ctx, "#avisos", 1));
            v.setOnClickPendingIntent(R.id.z_sol, panel(ctx, "#solicitudes", 3));
            v.setOnClickPendingIntent(R.id.z_hoy, panel(ctx, "#calendario", 4));
            v.setOnClickPendingIntent(R.id.z_cerrar, panel(ctx, "#trabajos", 5));
        } else {
            v.setOnClickPendingIntent(R.id.z_din, fin);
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
