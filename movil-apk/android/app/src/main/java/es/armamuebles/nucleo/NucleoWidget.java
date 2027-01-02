package es.armamuebles.nucleo;

import android.app.AlarmManager;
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
import android.os.SystemClock;
import android.util.DisplayMetrics;
import android.net.Uri;
import android.widget.RemoteViews;

import org.json.JSONArray;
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
    static final Class<?>[] TODOS = { WidgetGrande.class, WidgetMediano.class, WidgetPequeno.class };

    protected abstract int layout();

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        programarAlarma(ctx); // al reiniciar el móvil se pierde: se vuelve a poner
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

    /** Alarma ligera cada 15 min para refrescar datos y avisos nativos aunque la app esté cerrada. */
    static void programarAlarma(Context ctx) {
        try {
            AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            Intent i = new Intent(ctx, WidgetGrande.class).setAction(ACCION_ACTUALIZAR);
            PendingIntent pi = PendingIntent.getBroadcast(ctx, 51, i, flags());
            am.setInexactRepeating(
                    AlarmManager.ELAPSED_REALTIME_WAKEUP,
                    SystemClock.elapsedRealtime() + AlarmManager.INTERVAL_FIFTEEN_MINUTES,
                    AlarmManager.INTERVAL_FIFTEEN_MINUTES,
                    pi
            );
        } catch (Exception ignored) { }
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
                if (j.has("error")) {
                    p.edit().putString("error", j.optString("error")).apply();
                } else {
                    enriquecerConSesion(j, url, anon, p.getString("token", null));
                    p.edit().putString("datos", j.toString()).remove("error").putLong("at", System.currentTimeMillis()).apply();
                    NucleoNotifHelper.procesar(app, j, p);
                }
                pintarTodos(app);
            } catch (Exception ignored) {
                // sin conexión: se queda lo último que había
            } finally {
                if (pr != null) pr.finish();
            }
        }).start();
    }

    /** Completa los 5 datos nuevos si la RPC aún no los devuelve y hay sesión guardada. */
    private static void enriquecerConSesion(JSONObject j, String url, String anon, String token) {
        if (token == null || token.isEmpty()) return;

        // 1) Próximo trabajo (EXCLUSIVAMENTE tabla jobs: confirmado/en_curso desde hoy)
        try {
            TimeZone tz = TimeZone.getTimeZone("Europe/Madrid");
            SimpleDateFormat fIso = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
            fIso.setTimeZone(tz);
            java.util.Calendar calHoy = java.util.Calendar.getInstance(tz);
            String hoy = fIso.format(calHoy.getTime());
            java.util.Calendar calManana = (java.util.Calendar) calHoy.clone();
            calManana.add(java.util.Calendar.DAY_OF_YEAR, 1);
            String manana = fIso.format(calManana.getTime());

            JSONArray arr = NucleoNotifHelper.getJsonArray(
                    url + "/rest/v1/jobs?status=in.(confirmado,en_curso)&job_date=gte." + hoy
                            + "&select=job_date,start_time,job_type,work_point,pickup_point,dropoff_point"
                            + "&order=job_date.asc,start_time.asc&limit=1",
                    anon, token);
            if (arr != null && arr.length() > 0) {
                JSONObject jb = arr.optJSONObject(0);
                if (jb != null) {
                    String jd = jb.optString("job_date", "").trim();
                    String dia;
                    if (hoy.equals(jd)) {
                        dia = "Hoy";
                    } else if (manana.equals(jd)) {
                        dia = "Mañana";
                    } else if (jd.length() >= 10) {
                        Date d = fIso.parse(jd.substring(0, 10));
                        SimpleDateFormat fDia = new SimpleDateFormat("EEE d MMM", new Locale("es", "ES"));
                        fDia.setTimeZone(tz);
                        String raw = d != null ? fDia.format(d).replace(".", "") : jd;
                        dia = raw.isEmpty() ? jd : Character.toUpperCase(raw.charAt(0)) + raw.substring(1);
                    } else {
                        dia = jd;
                    }
                    String st = jb.optString("start_time", "");
                    String h = st.length() >= 5 ? st.substring(0, 5) : "";
                    String tp = jb.optString("job_type", "").trim();
                    if (!tp.isEmpty()) tp = Character.toUpperCase(tp.charAt(0)) + tp.substring(1);
                    String campo = "mudanza".equalsIgnoreCase(tp) ? "pickup_point" : "work_point";
                    String zn = jb.isNull(campo) ? "" : jb.optString(campo, "");
                    if (zn.trim().isEmpty()) zn = jb.isNull("dropoff_point") ? "" : jb.optString("dropoff_point", "");
                    zn = zn.trim().replaceAll("\s+", " ").replace(" ,", ","); // el widget recorta lo que no quepa
                    StringBuilder sb = new StringBuilder();
                    if (!dia.isEmpty()) sb.append(dia);
                    if (!h.isEmpty()) { if (sb.length() > 0) sb.append(" · "); sb.append(h); }
                    if (!tp.isEmpty()) { if (sb.length() > 0) sb.append(" · "); sb.append(tp); }
                    if (!zn.isEmpty()) { if (sb.length() > 0) sb.append(" · "); sb.append(zn); }
                    if (sb.length() > 0) j.put("proximo_trabajo", sb.toString());
                }
            } else if (arr != null) {
                j.put("proximo_trabajo", "Sin trabajos próximos");
            }
        } catch (Exception ignored) { }

        // 3) Propuestas de Agentes esperando tu «sí»
        if (!j.has("propuestas") && !j.has("propuestas_pendientes")) {
            try {
                JSONArray arr = NucleoNotifHelper.getJsonArray(
                        url + "/rest/v1/cos_oportunidades?estado=in.(nueva,para_subir)&select=id&limit=100",
                        anon, token);
                if (arr != null) j.put("propuestas", arr.length());
            } catch (Exception ignored) { }
        }

        // 4) Trabajos terminados este mes
        if (!j.has("realizados")) {
            try {
                TimeZone tz = TimeZone.getTimeZone("Europe/Madrid");
                SimpleDateFormat fMes = new SimpleDateFormat("yyyy-MM", Locale.US);
                fMes.setTimeZone(tz);
                java.util.Calendar sig = java.util.Calendar.getInstance(tz);
                String ini = fMes.format(sig.getTime());
                sig.set(java.util.Calendar.DAY_OF_MONTH, 1);
                sig.add(java.util.Calendar.MONTH, 1);
                JSONArray arr = NucleoNotifHelper.getJsonArray(
                        url + "/rest/v1/jobs?status=eq.finalizado&job_date=gte." + ini + "-01&job_date=lt." + fMes.format(sig.getTime()) + "-01&select=id&limit=500",
                        anon, token);
                if (arr != null) j.put("realizados", arr.length());
            } catch (Exception ignored) { }
        }

        // 5) Pulso rápido de Webs (Webby — clics de ayer / último día disponible en webby.metrics_daily)
        if (!j.has("webby_clics") && !j.has("clics_ayer")) {
            try {
                JSONArray arr = NucleoNotifHelper.getJsonArray(
                        url + "/rest/v1/metrics_daily?select=fecha,clics&order=fecha.desc&limit=30",
                        anon, token, "webby");
                if (arr != null && arr.length() > 0) {
                    String targetFecha = null;
                    int totalClics = 0;
                    for (int i = 0; i < arr.length(); i++) {
                        JSONObject row = arr.optJSONObject(i);
                        if (row == null) continue;
                        String f = row.optString("fecha", "").trim();
                        if (f.length() > 10) f = f.substring(0, 10);
                        if (f.isEmpty()) continue;
                        if (targetFecha == null) targetFecha = f;
                        if (targetFecha.equals(f)) {
                            totalClics += row.optInt("clics", 0);
                        } else {
                            break;
                        }
                    }
                    if (targetFecha != null) {
                        j.put("webby_clics", totalClics);
                    }
                }
            } catch (Exception ignored) { }
        }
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
        v.setOnClickPendingIntent(R.id.z_nova, abrirApp(ctx, "#control", 7));
        // Todo abre la app por su apartado (Luis, 9-12): nada va a la web
        PendingIntent trab = abrirApp(ctx, "#negocio?ir=caja", 5), din = abrirApp(ctx, "#dinero?ir=tarjetas", 6), lista = abrirApp(ctx, "#negocio", 4);
        v.setOnClickPendingIntent(R.id.z_din, din);
        v.setOnClickPendingIntent(R.id.z_mov, trab);
        v.setOnClickPendingIntent(R.id.z_aho, abrirApp(ctx, "#dinero?ir=ahorro", 8));
        v.setOnClickPendingIntent(R.id.z_trab, lista);
        v.setOnClickPendingIntent(R.id.z_cerrar, lista);
        v.setOnClickPendingIntent(R.id.z_sol, lista);
        v.setOnClickPendingIntent(R.id.z_webby, abrirApp(ctx, "#avisos", 1));
        v.setOnClickPendingIntent(R.id.z_hoy, lista);
        // Mediano (27-12-2026): si Compay espera algo, arriba lleva a decidirlo
        if (lay == R.layout.widget_mediano) {
            JSONObject nc = d.optJSONObject("noca");
            v.setOnClickPendingIntent(R.id.z_cab, nc != null && nc.optInt("n") > 0 ? abrirApp(ctx, "#control", 11) : lista);
            // Botón de Compay: comenzar o parar. Si espera algo de Luis o la laptop está apagada, solo abre su pantalla.
            boolean espera = nc != null && nc.optInt("n") > 0, viva = nc != null && nc.optBoolean("activa"), con = nc != null && nc.optBoolean("conectada");
            v.setOnClickPendingIntent(R.id.z_noca, abrirApp(ctx, espera || !con ? "#control" : viva ? "#control?noca=parar" : "#control?noca=comenzar", 17));
            v.setContentDescription(R.id.z_noca, espera || !con ? "Abrir Compay" : viva ? "Compay trabajando. Toca para parar" : "Compay parado. Toca para comenzar");
            v.setOnClickPendingIntent(R.id.z_din, abrirApp(ctx, "#dinero?t=general", 12));
            v.setOnClickPendingIntent(R.id.z_trab, abrirApp(ctx, "#actividad?t=empresa", 16));
            v.setOnClickPendingIntent(R.id.z_uber, abrirApp(ctx, "#actividad?t=uber", 13));
            v.setOnClickPendingIntent(R.id.z_pagar, abrirApp(ctx, "#dinero?ir=pagas", 14));
            v.setOnClickPendingIntent(R.id.z_cobrar, abrirApp(ctx, "#dinero?ir=cobras", 15));
        }
        return v;
    }

    private static int flags() { return PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE; }
    private static PendingIntent abrirApp(Context ctx, String ruta, int rc) {
        Intent i = new Intent(ctx, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (!ruta.isEmpty()) i.putExtra("ruta", ruta);
        return PendingIntent.getActivity(ctx, rc, i, flags());
    }
    private static PendingIntent refrescar(Context ctx) {
        Intent i = new Intent(ctx, WidgetGrande.class).setAction(ACCION_ACTUALIZAR);
        return PendingIntent.getBroadcast(ctx, 50, i, flags());
    }
}
