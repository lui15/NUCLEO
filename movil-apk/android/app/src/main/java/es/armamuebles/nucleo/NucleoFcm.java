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
import android.text.SpannableString;
import android.text.Spanned;
import android.text.style.StyleSpan;
import android.graphics.Typeface;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

import java.util.Map;
import java.util.Locale;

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
        // Sin permiso no se da por enseñado: si Luis lo activa luego, el respaldo lo recupera
        if (!NucleoNotifHelper.tienePermiso(this)) return;
        if (!NucleoNotifHelper.marcarVisto(this, "notif:" + id)) return; // ya se enseñó (por el aviso de respaldo)
        mostrar(this, id, titulo, cuerpo, d);
    }

    static String val(Map<String, String> d, String k, String def) {
        String v = d.get(k);
        return v == null || v.trim().isEmpty() ? (def == null ? "" : def) : v.trim();
    }

    /** Estilo de cada tipo: canal, color, emoji y nombre. */
    static String[] estilo(Map<String, String> d) {
        String tipo = val(d, "type", "").toLowerCase(Locale.ROOT);
        String web = val(d, "web", val(d, "source", "")).toLowerCase(Locale.ROOT);
        String flags = (tipo + " " + val(d,"tabla","") + " " + val(d,"ruta","")).toLowerCase(Locale.ROOT);
        boolean decision = flags.matches(".*(propuesta|decides|por-mejorar|(agente|noca)[_-](decision|pregunta)).*");
        if (decision || !val(d,"agente","").isEmpty() || flags.matches(".*(agente|noca|observaciones|te-informan|cos_avisos).*")) {
            if (decision || val(d,"requiere_respuesta","").matches("(?i:true|1)") || val(d,"requires_response","").matches("(?i:true|1)"))
                return new String[]{"n_agente_decision","#FFC155","!","Agente · Necesita tu respuesta"};
            return new String[]{"n_agente_mensaje","#68DEDC","·","Agente · Mensaje"};
        }
        if (tipo.contains("resumen") || tipo.contains("agenda_diaria")) return new String[]{"n_resumen", "#0F6A99", "📅", "Agenda de hoy"};
        if (tipo.contains("solicitud") || tipo.contains("request") || tipo.contains("lead")) {
            switch (web) {
                case "mudanzas360": return new String[]{"n_solicitudes", "#2563EB", "🚚", "Mudanzas360"};
                case "obralocal":
                case "obralocalmadrid": return new String[]{"n_solicitudes", "#E5484D", "🏗️", "ObraLocal Madrid"};
                case "armamuebles": return new String[]{"n_solicitudes", "#E08A12", "🛠️", "ArmaMuebles"};
                default: return new String[]{"n_solicitudes", "#0EA5E9", "📩", "Solicitud"};
            }
        }
        if (tipo.startsWith("job") || tipo.contains("trabajo")) return new String[]{"n_trabajos", "#7C3AED", "🧰", "Trabajos"};
        if (tipo.contains("banco") || tipo.contains("nomina") || tipo.contains("pago") || tipo.contains("payment"))
            return new String[]{"n_dinero", "#047857", "💶", "Finanzas"};
        if (tipo.contains("evento") || tipo.contains("agenda")) return new String[]{"n_agenda", "#0F6A99", "🗓️", "Calendario"};
        if (tipo.contains("nota") || tipo.contains("recordatorio")) return new String[]{"n_notas", "#A16207", "📝", "Notas"};
        return new String[]{"nucleo_avisos", "#475569", "🔔", "Tramo"};
    }

    static void canales(Context ctx) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null) return;
        String[][] c = {{"n_solicitudes", "Solicitudes nuevas"}, {"n_trabajos", "Trabajos"}, {"n_agente_decision","Agente · Decisiones"}, {"n_agente_mensaje","Agente · Mensajes"}, {"n_dinero", "Dinero"}, {"n_agenda", "Calendario"}, {"n_notas", "Notas"}, {"n_resumen", "Agenda de hoy"}, {"nucleo_avisos", "Avisos de Núcleo"}};
        for (String[] x : c) {
            NotificationChannel ch = new NotificationChannel(x[0], x[1], "n_agente_mensaje".equals(x[0]) ? NotificationManager.IMPORTANCE_DEFAULT : NotificationManager.IMPORTANCE_HIGH);
            if ("n_agente_decision".equals(x[0])) ch.setVibrationPattern(new long[]{0,180,120,240});
            ch.enableVibration(true);
            ch.enableLights(true);
            ch.setShowBadge(true); // cuenta en el número del icono
            nm.createNotificationChannel(ch);
        }
    }

    /** Círculo de color con el emoji del tipo: la «foto» del aviso. */
    static Bitmap icono(String color, String emoji) {
        int s = 160;
        Bitmap b = Bitmap.createBitmap(s, s, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(0xFF201F25);
        c.drawRoundRect(7, 7, s - 7, s - 7, 38, 38, p);
        p.setColor(Color.parseColor(color));
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(4);
        c.drawRoundRect(14, 14, s - 14, s - 14, 32, 32, p);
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
        String destino;
        switch (e[0]) {
            case "n_solicitudes": destino = "#solicitudes"; break;
            case "n_trabajos": destino = "#trabajos"; break;
            case "n_dinero": destino = "#finanzas"; break;
            case "n_agenda": case "n_resumen": destino = "#calendario"; break;
            case "n_notas": destino = "#notas"; break;
            case "n_agente_decision": destino = "#propuestas"; break;
            case "n_agente_mensaje": destino = "#avisos"; break;
            default: destino = "#avisos";
        }
        String ruta = val(d, "ruta", destino);
        if (!ruta.matches("#[a-z]+(\\?[a-z0-9_=&-]+)?")) ruta = destino;
        String texto = cuerpo == null || cuerpo.trim().isEmpty() ? "Toca para ver el detalle" : cuerpo.trim();
        String origen = e[0].startsWith("n_agente_") || "Tramo".equals(e[3]) ? e[3] : "Tramo · " + e[3];
        boolean agente = e[0].startsWith("n_agente_");
        boolean pide = "n_agente_decision".equals(e[0]);
        String autor = agente ? val(d, "agente", "") : "";
        if (!autor.isEmpty() && autor.length() <= 32) origen += " · " + autor;
        SpannableString encabezado = new SpannableString(titulo);
        encabezado.setSpan(new StyleSpan(Typeface.BOLD), 0, encabezado.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, e[0])
                .setSmallIcon(pide ? R.drawable.ic_decision : agente ? R.drawable.ic_agente : R.drawable.ic_aviso)
                .setColor(Color.parseColor(e[1]))
                .setColorized(false)
                .setLargeIcon(android.graphics.BitmapFactory.decodeResource(ctx.getResources(), agente ? R.drawable.agente : R.drawable.tramo_logo))
                .setSubText(origen)
                .setContentTitle(encabezado)
                .setContentText(texto)
                .setStyle(new NotificationCompat.BigTextStyle().setBigContentTitle(encabezado).bigText(texto))
                .setPriority(agente && !pide ? NotificationCompat.PRIORITY_DEFAULT : NotificationCompat.PRIORITY_HIGH)
                .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
                .setCategory(NotificationCompat.CATEGORY_MESSAGE)
                .setAutoCancel(true)
                .setNumber(1)
                .setDeleteIntent(WidgetIcono.contar(ctx))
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
        String abrirTexto = "n_trabajos".equals(e[0]) ? "Ver trabajo" :
                "n_solicitudes".equals(e[0]) ? "Ver solicitud" :
                "n_dinero".equals(e[0]) ? "Ver finanzas" :
                "n_notas".equals(e[0]) ? "Ver notas" :
                ("n_agenda".equals(e[0]) || "n_resumen".equals(e[0])) ? "Ver agenda" : pide ? "Revisar" : agente ? "Ver mensaje" : "Abrir en Tramo";
        b.addAction(0, abrirTexto, abrir(ctx, nid + 3, ruta));
        try {
            NotificationManagerCompat.from(ctx).notify(nid, b.build());
            WidgetIcono.pintar(ctx, 1500);
        } catch (SecurityException ignored) {
        }
    }
}
