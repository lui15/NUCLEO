package es.armamuebles.nucleo;

import android.app.NotificationManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.service.notification.StatusBarNotification;
import android.view.View;
import android.widget.RemoteViews;

/**
 * El icono de Tramo con su número en verde. El círculo del icono normal lo pinta el móvil con su color,
 * así que el verde solo puede salir aquí. Cuenta lo mismo: los avisos que siguen arriba sin abrir.
 */
public class WidgetIcono extends AppWidgetProvider {
    private static final String CONTAR = "es.armamuebles.nucleo.CONTAR_AVISOS";

    /** Luis quita un aviso con el dedo: se vuelve a contar. */
    static PendingIntent contar(Context ctx) {
        return PendingIntent.getBroadcast(ctx, 77, new Intent(ctx, WidgetIcono.class).setAction(CONTAR), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Android tarda un momento en poner o quitar el aviso: se cuenta ahora y otra vez al rato. */
    static void pintar(Context ctx, long luego) {
        Context app = ctx.getApplicationContext();
        pintar(app);
        new Handler(Looper.getMainLooper()).postDelayed(() -> pintar(app), luego);
    }

    private static int avisos(Context ctx) {
        if (Build.VERSION.SDK_INT < 23) return 0;
        int n = 0;
        try {
            NotificationManager nm = ctx.getSystemService(NotificationManager.class);
            for (StatusBarNotification s : nm.getActiveNotifications()) {
                boolean resumen = (s.getNotification().flags & android.app.Notification.FLAG_GROUP_SUMMARY) != 0;
                if (!s.isOngoing() && !resumen) n++;
            }
        } catch (RuntimeException ignored) { }
        return n;
    }

    private static void pintar(Context ctx) {
        AppWidgetManager m = AppWidgetManager.getInstance(ctx);
        if (m == null) return;
        int[] ids = m.getAppWidgetIds(new ComponentName(ctx, WidgetIcono.class));
        if (ids == null || ids.length == 0) return;
        int n = avisos(ctx);
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_icono);
        v.setViewVisibility(R.id.w_icono_n, n > 0 ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.w_icono_n, n > 99 ? "99+" : String.valueOf(n));
        v.setContentDescription(R.id.w_icono, n == 0 ? "Tramo" : "Tramo, " + n + (n == 1 ? " aviso" : " avisos"));
        Intent abrir = new Intent(ctx, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        v.setOnClickPendingIntent(R.id.w_icono, PendingIntent.getActivity(ctx, 78, abrir, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        m.updateAppWidget(ids, v);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        if (CONTAR.equals(intent.getAction())) pintar(ctx.getApplicationContext());
    }

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) { pintar(ctx.getApplicationContext()); }
}
