package es.armamuebles.nucleo;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;

/**
 * Servicio en primer plano con micrófono para mantener activa la llamada de voz con Nova
 * aunque se minimice la app o se apague la pantalla.
 */
public class NovaVozService extends Service {
    static final String CANAL_ID = "nova_voz_canal";
    static final int NOTIF_ID = 4120;
    static volatile boolean activa = false;

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        activa = true;
        crearCanal();

        Intent abrir = new Intent(this, MainActivity.class)
                .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP)
                .putExtra("ruta", "#hablar");
        if (!esApp()) abrir = new Intent(this, NovaMini.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        PendingIntent volverPi = PendingIntent.getActivity(this, 4121, abrir, piFlags);

        Notification notif = new NotificationCompat.Builder(this, CANAL_ID)
                .setContentTitle("Nova · En llamada")
                .setContentText("Conversación de voz activa en segundo plano")
                .setSmallIcon(R.drawable.ic_aviso)
                .setOngoing(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setCategory(NotificationCompat.CATEGORY_CALL)
                .setContentIntent(volverPi)
                .addAction(0, "Volver a la app", volverPi)
                .build();

        int tipo = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                ? ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
                : 0;
        try { ServiceCompat.startForeground(this, NOTIF_ID, notif, tipo); }
        catch (Exception e) { activa = false; stopSelf(); } // sin permiso de micrófono: la app sigue viva
        return START_NOT_STICKY;
    }

    static volatile boolean mini = false;
    private boolean esApp() { return !mini; }

    @Override
    public void onDestroy() {
        activa = false;
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void crearCanal() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (nm == null || nm.getNotificationChannel(CANAL_ID) != null) return;
        NotificationChannel canal = new NotificationChannel(
                CANAL_ID,
                "Nova · Llamada de voz",
                NotificationManager.IMPORTANCE_LOW
        );
        canal.setDescription("Mantiene el micrófono activo mientras hablas con Nova");
        canal.setShowBadge(false);
        nm.createNotificationChannel(canal);
    }
}
