package es.armamuebles.nucleo;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.net.Uri;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;

/**
 * (9-12) Avisos push de Núcleo por Firebase. Llegan como mensajes de datos (send-push, plataforma "nucleo")
 * y aquí se pintan a medida: color e icono según el tipo o la web, texto con los datos útiles y botones
 * WhatsApp / Llamar / Ver. Al tocar se abre justo esa cosa (ruta).
 */
public class NucleoFcm extends FirebaseMessagingService {

    @Override
    public void onNewToken(String token) {
        getSharedPreferences("nucleo_push", MODE_PRIVATE).edit().putString("token", token).putBoolean("subido", false).apply();
    }

    @Override
    public void onMessageReceived(RemoteMessage m) {
        Map<String, String> d = m.getData();
        String titulo = val(d, "titulo", m.getNotification() != null ? m.getNotification().getTitle() : "Núcleo");
        String cuerpo = val(d, "cuerpo", m.getNotification() != null ? m.getNotification().getBody() : "");
        String id = val(d, "notification_id", String.valueOf(System.currentTimeMillis()));
        if (!NucleoNotifHelper.marcarVisto(this, "notif:" + id)) return; // ya se enseñó (por el aviso de respaldo)
        mostrar(this, id, titulo, cuerpo, d);
    }

    static String val(Map<String, String> d, String k, String def) {
        String v = d.get(k);
        return v == null || v.trim().isEmpty() ? (def == null ? "" : def) : v.trim();
    }

    /** Estilo de cada tipo: canal, color, emoji y nombre. */
    static String[] estilo(Map<String, String> d) {
        String tipo = val(d, "type", ""), web = val(d, "web", "");
        if (tipo.contains("solicitud")) {
            switch (web) {
                case "mudanzas360": return new String[]{"n_solicitudes", "#2563EB", "🚚", "Mudanzas360"};
                case "obralocalmadrid": return new String[]{"n_solicitudes", "#E5484D", "🏗️", "ObraLocal Madrid"};
                case "armamuebles": return new String[]{"n_solicitudes", "#E08A12", "🛠️", "ArmaMuebles"};
                default: return new String[]{"n_solicitudes", "#0EA5E9", "📩", "Solicitud"};
            }
        }
        if (tipo.startsWith("job") || tipo.contains("trabajo")) return new String[]{"n_trabajos", "#7C3AED", "🧰", "Trabajos"};
        if (tipo.contains("banco") || tipo.contains("nomina")) return new String[]{"n_dinero", "#16A34A", "💶", "Dinero"};
        if (tipo.contains("evento") || tipo.contains("resumen")) return new String[]{"n_agenda", "#0891B2", "📅", "Agenda"};
        if (tipo.contains("nota")) return new String[]{"n_agenda", "#CA8A04", "📝", "Notas"};
        return new String[]{"n_agentes", "#F0600F", "✨", "Agentes"};
    }

    static void canales(Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null) return;
        String[][] c = {{"n_solicitudes", "Solicitudes nuevas"}, {"n_trabajos", "Trabajos"}, {"n_agentes", "Agentes"}, {"n_dinero", "Dinero"}, {"n_agenda", "Agenda y notas"}};
        for (String[] x : c) {
            NotificationChannel ch = new NotificationChannel(x[0], x[1], NotificationManager.IMPORTANCE_HIGH);
            ch.enableVibration(true);
            ch.enableLights(true);
            nm.createNotificationChannel(ch);
        }
    }

    /** Círculo de color con el emoji del tipo: la «foto» del aviso. */
    static Bitmap icono(String color, String emoji) {
        int s = 160;
        Bitmap b = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(Color.parseColor(color));
        c.drawCircle(s / 2f, s / 2f, s / 2f, p);
        Paint t = new Paint(Paint.ANTI_ALIAS_FLAG);
        t.setTextSize(s * 0.5f);
        t.setTextAlign(Paint.Align.CENTER);
        Paint.FontMetrics fm = t.getFontMetrics();
        c.drawText(emoji, s / 2f, s / 2f - (fm.ascent + fm.descent) / 2f, t);
        return b;
    }

    static PendingIntent abrir(Context ctx, int req, String ruta) {
        Intent i = new Intent(ctx, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("ruta", ruta);
        return PendingIntent.getActivity(ctx, req, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static PendingIntent fuera(Context ctx, int req, Uri uri) {
        Intent i = new Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(ctx, req, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void mostrar(Context ctx, String id, String titulo, String cuerpo, Map<String, String> d) {
        if (!NucleoNotifHelper.tienePermiso(ctx)) return;
        canales(ctx);
        String[] e = estilo(d);
        int nid = id.hashCode();
        String ruta = val(d, "ruta", "#avisos");
        if (!ruta.matches("#[a-z]+(\\?[a-z0-9_=&-]+)?")) ruta = "#avisos";
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, e[0])
                .setSmallIcon(R.drawable.ic_aviso)
                .setColor(Color.parseColor(e[1]))
                .setColorized(false)
                .setLargeIcon(icono(e[1], e[2]))
                .setSubText(e[3])
                .setContentTitle(titulo)
                .setContentText(cuerpo.isEmpty() ? "Toca para verlo" : cuerpo)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(cuerpo.isEmpty() ? "Toca para verlo" : cuerpo))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_MESSAGE)
                .setAutoCancel(true)
                .setContentIntent(abrir(ctx, nid, ruta));
        String tel = val(d, "tel", "").replaceAll("[^0-9+]", "");
        if (!tel.isEmpty()) {
            String wa = tel.startsWith("+") ? tel.substring(1) : (tel.length() == 9 ? "34" + tel : tel);
            String msg = val(d, "wa_msg", "");
            if (!"0".equals(val(d, "wa", "1")))
                b.addAction(0, "WhatsApp", fuera(ctx, nid + 1, Uri.parse("https://wa.me/" + wa + (msg.isEmpty() ? "" : "?text=" + Uri.encode(msg)))));
            b.addAction(0, "Llamar", PendingIntent.getActivity(ctx, nid + 2,
                    new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + tel)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        }
        b.addAction(0, "Ver", abrir(ctx, nid + 3, ruta));
        try {
            NotificationManagerCompat.from(ctx).notify(nid, b.build());
        } catch (SecurityException ignored) {
        }
    }
}
