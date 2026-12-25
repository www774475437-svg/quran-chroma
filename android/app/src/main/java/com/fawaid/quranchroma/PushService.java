package com.fawaid.quranchroma;

import android.content.Context;
import android.content.Intent;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

/** إشعارات الخادم: إن كان التطبيق مغلقاً يعرضها النظام وحده، وإن كان مفتوحاً تُعرض بالشكل نفسه من هنا */
public class PushService extends FirebaseMessagingService {
    @Override
    public void onMessageReceived(RemoteMessage m) {
        RemoteMessage.Notification n = m.getNotification();
        if (n == null) return;
        Intent i = new Intent();
        i.putExtra("id", m.getData().get("qc_note")); i.putExtra("t", n.getTitle()); i.putExtra("b", n.getBody());
        new NoteReceiver().onReceive(this, i);
    }

    /** تغيّر رمز الجهاز: الصفحة تأخذ الجديد عند فتح التطبيق */
    @Override
    public void onNewToken(String t) {
        getSharedPreferences("qc_notes", Context.MODE_PRIVATE).edit().putString("push", t).apply();
    }
}
