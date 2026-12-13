package es.armamuebles.nucleo;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.TimeZone;

/**
 * Notificaciones nativas de Android para Núcleo.
 * Usa el canal `nucleo_avisos` (IMPORTANCE_HIGH) y deduplica por ID en SharedPreferences
 * para no repetir avisos ya mostrados. Al pulsar abre Núcleo en `#avisos` o `#negocio`.
 */
final class NucleoNotifHelper {
    static final String CANAL_ID = "nucleo_avisos";
    private static final String PREFS_DEDUPE = "nucleo_notif_dedupe";
    private static final String KEY_VISTOS = "vistos";
    private static final int MAX_VISTOS = 200;

    private NucleoNotifHelper() {}

    static void ensureChannel(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null) return;
        NotificationChannel ch = new NotificationChannel(
                CANAL_ID,
                "Avisos de Núcleo",
                NotificationManager.IMPORTANCE_HIGH
        );
        ch.setDescription("Avisos de agentes, solicitudes web y trabajos");
        ch.enableVibration(true);
        nm.createNotificationChannel(ch);
    }

    static boolean tienePermiso(Context ctx) {
        if (Build.VERSION.SDK_INT < 33) return true;
        return ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS)
                == PackageManager.PERMISSION_GRANTED;
    }

    static void procesar(Context ctx, JSONObject resumen, SharedPreferences widgetPrefs) {
        if (!tienePermiso(ctx)) return;
        ensureChannel(ctx);

        SharedPreferences dp = ctx.getSharedPreferences(PREFS_DEDUPE, Context.MODE_PRIVATE);
        Set<String> vistos = cargarVistos(dp);
        boolean cambio = false;

        String url = widgetPrefs.getString("url", null);
        String anon = widgetPrefs.getString("anon", null);
        String token = widgetPrefs.getString("token", null);

        // 1) Tabla `notifications` (avisos en tiempo real de Tramo/Núcleo)
        if (url != null && anon != null && token != null && !token.isEmpty()) {
            JSONArray notifs = getJsonArray(
                    url + "/rest/v1/notifications?read_at=is.null&select=id,type,title,body,data,created_at&order=created_at.desc&limit=10",
                    anon, token
            );
            if (notifs != null) {
                for (int i = 0; i < notifs.length(); i++) {
                    JSONObject n = notifs.optJSONObject(i);
                    if (n == null) continue;
                    String id = n.optString("id", "").trim();
                    if (id.isEmpty()) continue;
                    String key = "notif:" + id;
                    if (vistos.contains(key)) continue;

                    String title = n.optString("title", "Núcleo").trim();
                    if (title.isEmpty()) title = "Núcleo";
                    String body = n.optString("body", "").trim();
                    String type = n.optString("type", "").toLowerCase(Locale.ROOT);
                    JSONObject data = n.optJSONObject("data");
                    String rawRoute = data != null ? data.optString("route", "") : "";
                    String ruta = (rawRoute.contains("trabaj") || type.contains("job") || type.contains("trabaj"))
                            ? "#negocio" : "#avisos";

                    java.util.Map<String, String> m = new java.util.HashMap<>();
                    m.put("type", type);
                    if (data != null) for (java.util.Iterator<String> it = data.keys(); it.hasNext(); ) { String k = it.next(); m.put(k, data.optString(k, "")); }
                    if (!m.containsKey("ruta") || m.get("ruta").isEmpty()) m.put("ruta", ruta);
                    NucleoFcm.mostrar(ctx, id, title, body, m);
                    vistos.add(key);
                    cambio = true;
                }
            }

            // 2) Tabla `cos_avisos` (avisos de agentes sin leer)
            JSONArray avisos = getJsonArray(
                    url + "/rest/v1/cos_avisos?leido=eq.false&archivado=eq.false&select=id,agente,titulo,texto,nivel,created_at&order=created_at.desc&limit=10",
                    anon, token
            );
            if (avisos != null) {
                for (int i = 0; i < avisos.length(); i++) {
                    JSONObject a = avisos.optJSONObject(i);
                    if (a == null) continue;
                    String id = a.optString("id", "").trim();
                    if (id.isEmpty()) continue;
                    String key = "aviso:" + id;
                    if (vistos.contains(key)) continue;

                    String agente = a.optString("agente", "").trim();
                    String titulo = a.optString("titulo", "Aviso de agente").trim();
                    String title = (!agente.isEmpty() ? agente + " · " : "") + titulo;
                    String body = a.optString("texto", "").trim();
                    String ruta = (titulo.toLowerCase(Locale.ROOT).contains("trabajo")) ? "#negocio" : "#avisos";

                    mostrar(ctx, key.hashCode(), title, body, ruta);
                    vistos.add(key);
                    cambio = true;
                }
            }
        }

        // 3) Avisos incluidos en el resumen del widget (si la RPC los devuelve)
        if (resumen != null) {
            for (String campo : new String[]{"avisos_lista", "ultimos_avisos", "notificaciones"}) {
                JSONArray arr = resumen.optJSONArray(campo);
                if (arr == null) continue;
                // la primera vez solo se enseña el más nuevo, para no soltar de golpe los atrasados
                boolean primera = !dp.getBoolean("iniciado", false);
                if (primera) dp.edit().putBoolean("iniciado", true).apply();
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject it = arr.optJSONObject(i);
                    if (it == null) continue;
                    String id = it.optString("id", "").trim();
                    if (id.isEmpty()) continue;
                    String key = "notif:" + id;
                    if (vistos.contains(key)) continue;
                    if (primera && i > 0) { vistos.add(key); cambio = true; continue; }

                    String title = it.optString("title", it.optString("titulo", "Núcleo")).trim();
                    String body = it.optString("body", it.optString("texto", "")).trim();
                    String ruta = it.optString("ruta", "#avisos");
                    if (!ruta.matches("#(negocio|inicio|dinero|avisos)")) ruta = "#avisos";

                    mostrar(ctx, key.hashCode(), title, body, ruta);
                    vistos.add(key);
                    cambio = true;
                }
            }

            // 4) Solicitudes nuevas de las webs
            if (resumen.has("solicitudes") && !resumen.isNull("solicitudes")) {
                int sol = resumen.optInt("solicitudes", 0);
                int prev = widgetPrefs.getInt("notif_prev_sol", -1);
                if (sol > 0 && sol > prev) {
                    String key = "sol:" + hoyMadrid() + ":" + sol;
                    if (!vistos.contains(key)) {
                        String title = sol == 1 ? "1 solicitud web nueva" : sol + " solicitudes web nuevas";
                        String body = "Tienes solicitudes nuevas esperando revisión en Núcleo.";
                        mostrar(ctx, key.hashCode(), title, body, "#avisos");
                        vistos.add(key);
                        cambio = true;
                    }
                }
                if (sol != prev) {
                    widgetPrefs.edit().putInt("notif_prev_sol", sol).apply();
                }
            }
        }

        if (cambio) {
            guardarVistos(dp, vistos);
        }
    }

    private static void mostrar(Context ctx, int notifId, String title, String body, String ruta) {
        Intent intent = new Intent(ctx, MainActivity.class)
                .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP)
                .putExtra("ruta", ruta);
        PendingIntent pi = PendingIntent.getActivity(
                ctx,
                Math.abs(notifId),
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CANAL_ID)
                .setSmallIcon(R.drawable.ic_aviso)
                .setColor(0xFFF0600F)
                .setContentTitle(title)
                .setContentText(body.isEmpty() ? "Toca para abrir Núcleo" : body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body.isEmpty() ? "Toca para abrir Núcleo" : body))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true)
                .setContentIntent(pi);

        try {
            NotificationManagerCompat.from(ctx).notify(notifId, b.build());
        } catch (SecurityException ignored) {
        }
    }

    static JSONArray getJsonArray(String endpoint, String anon, String token) {
        return getJsonArray(endpoint, anon, token, null);
    }

    static JSONArray getJsonArray(String endpoint, String anon, String token, String profile) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(endpoint).openConnection();
            c.setConnectTimeout(8000);
            c.setReadTimeout(10000);
            c.setRequestMethod("GET");
            c.setRequestProperty("apikey", anon);
            c.setRequestProperty("Authorization", "Bearer " + token);
            c.setRequestProperty("Accept", "application/json");
            if (profile != null && !profile.isEmpty()) {
                c.setRequestProperty("Accept-Profile", profile);
            }
            if (c.getResponseCode() != 200) return null;
            try (InputStream in = c.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                byte[] buf = new byte[4096];
                int n;
                while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                return new JSONArray(out.toString("UTF-8"));
            }
        } catch (Exception ignored) {
            return null;
        } finally {
            if (c != null) c.disconnect();
        }
    }

    private static String hoyMadrid() {
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        f.setTimeZone(TimeZone.getTimeZone("Europe/Madrid"));
        return f.format(new Date());
    }

    /** Apunta un aviso como enseñado. Devuelve false si ya lo estaba (push y respaldo no lo repiten). */
    static synchronized boolean marcarVisto(Context ctx, String key) {
        SharedPreferences dp = ctx.getSharedPreferences(PREFS_DEDUPE, Context.MODE_PRIVATE);
        Set<String> v = cargarVistos(dp);
        if (v.contains(key)) return false;
        v.add(key);
        guardarVistos(dp, v);
        return true;
    }

    private static Set<String> cargarVistos(SharedPreferences dp) {
        Set<String> set = new LinkedHashSet<>();
        try {
            JSONArray arr = new JSONArray(dp.getString(KEY_VISTOS, "[]"));
            for (int i = 0; i < arr.length(); i++) {
                String v = arr.optString(i, "");
                if (!v.isEmpty()) set.add(v);
            }
        } catch (Exception ignored) {
        }
        return set;
    }

    private static void guardarVistos(SharedPreferences dp, Set<String> vistos) {
        List<String> list = new ArrayList<>(vistos);
        if (list.size() > MAX_VISTOS) {
            list = list.subList(list.size() - MAX_VISTOS, list.size());
        }
        JSONArray arr = new JSONArray();
        for (String s : list) arr.put(s);
        dp.edit().putString(KEY_VISTOS, arr.toString()).apply();
    }
}
