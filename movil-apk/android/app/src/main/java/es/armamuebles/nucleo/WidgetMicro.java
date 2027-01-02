package es.armamuebles.nucleo;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

/** Micrófono: un toque y Nova escucha (notas, recordatorios o lo que sea). */
public class WidgetMicro extends AppWidgetProvider {
    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        Intent i = new Intent(ctx, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("ruta", "#control"); // Nova sin abrir la app
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_micro);
        v.setOnClickPendingIntent(R.id.w_micro, PendingIntent.getActivity(ctx, 9, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        mgr.updateAppWidget(ids, v);
    }
}
