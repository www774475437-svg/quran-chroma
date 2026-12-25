package com.fawaid.quranchroma;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

/** تذكير يصل إلى الجوال في وقته (يُجدوَل من داخل التطبيق، بلا خادم): يفتح التطبيق على ما فيه */
public class NoteReceiver extends BroadcastReceiver {
    static final String CH = "qc_notes";

    /** قناة الإشعارات: تُنشأ مرة واحدة، ويحتاجها إشعار الخادم قبل أول تذكير */
    static void channel(NotificationManager nm) {
        if (nm != null && Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CH) == null)
            nm.createNotificationChannel(new NotificationChannel(CH, "تذكيرات القرآن كروما", NotificationManager.IMPORTANCE_DEFAULT));
    }

    @Override
    public void onReceive(Context ctx, Intent in) {
        try {
            String id = in.getStringExtra("id"), t = in.getStringExtra("t"), b = in.getStringExtra("b");
            NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            channel(nm);
            Intent open = new Intent(ctx, MainActivity.class);
            open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            open.putExtra("qc_note", id);
            int code = id == null ? 0 : id.hashCode();
            PendingIntent pi = PendingIntent.getActivity(ctx, code, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            Notification.Builder nb = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(ctx, CH) : new Notification.Builder(ctx);
            nb.setSmallIcon(R.drawable.ic_stat_note).setContentTitle(t).setContentText(b)
              .setStyle(new Notification.BigTextStyle().bigText(b)).setAutoCancel(true).setContentIntent(pi);
            if (Build.VERSION.SDK_INT >= 21) nb.setColor(0xFFC9A24A);
            nm.notify(code, nb.build());
        } catch (Exception e) { }
    }
}
