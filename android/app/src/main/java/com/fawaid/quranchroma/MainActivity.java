package com.fawaid.quranchroma;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.webkit.WebViewAssetLoader;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/**
 * القرآن كروما — تطوير: أبو عبد الرحمن أحمد الأثري
 * يعرض التطبيق (web/index.html) داخل WebView، ويضيف حفظ الفيديو في المعرض واختيار الملفات.
 */
public class MainActivity extends Activity {

    private static final String START_URL = "https://appassets.androidplatform.net/assets/index.html";
    private static final int FILE_REQ = 1001;

    private WebView web;
    private ValueCallback<Uri[]> fileCallback;

    // حالة الحفظ الجاري
    private OutputStream out;
    private Uri savedUri;
    private File savedFile;
    private String savedMime = "video/mp4";

    private android.view.View cover;
    private void hideCover() {
        final android.view.View c = cover; if (c == null) return; cover = null;
        c.animate().alpha(0f).setDuration(250).withEndAction(() -> { if (c.getParent() != null) ((android.view.ViewGroup) c.getParent()).removeView(c); });
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        web.setBackgroundColor(0xFF12110E);
        // شعار التطبيق وحده حتى تجهز الصفحة، ثم يُرفع
        final android.widget.FrameLayout root = new android.widget.FrameLayout(this);
        root.addView(web, new android.widget.FrameLayout.LayoutParams(-1, -1));
        cover = new android.view.View(this);
        cover.setBackgroundResource(R.drawable.splash);
        cover.setClickable(true);
        root.addView(cover, new android.widget.FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        cover.postDelayed(this::hideCover, 6000);
        // Android 15+ draws apps edge to edge: keep the page clear of the status and navigation bars
        web.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets b = insets.getInsets(android.view.WindowInsets.Type.systemBars() | android.view.WindowInsets.Type.displayCutout());
                v.setPadding(b.left, b.top, b.right, b.bottom);
            }
            return insets;
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) { view.postDelayed(MainActivity.this::hideCover, 250); }

            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                WebResourceResponse r = loader.shouldInterceptRequest(request.getUrl());
                // أنواع لا يعرفها أندرويد وحده: ملفات الوحدات (mjs) ومحرّك التعرّف على التلاوة (wasm)
                if (r != null) {
                    String p = request.getUrl().getPath();
                    if (p != null && p.endsWith(".mjs")) r.setMimeType("text/javascript");
                    else if (p != null && p.endsWith(".wasm")) r.setMimeType("application/wasm");
                }
                return r;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("appassets.androidplatform.net".equals(u.getHost())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, u));
                } catch (ActivityNotFoundException e) {
                    toast("لا يوجد تطبيق لفتح الرابط");
                }
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                // نحترم نوع الملف المطلوب (صوت، فيديو، أو صورة)
                java.util.ArrayList<String> types = new java.util.ArrayList<>();
                for (String t : params.getAcceptTypes()) {
                    if (t == null) continue;
                    for (String part : t.split(",")) {
                        part = part.trim();
                        if (part.contains("/")) types.add(part);
                    }
                }
                if (types.isEmpty()) types.add("*/*");
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(types.size() == 1 ? types.get(0) : "*/*");
                if (types.size() > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, types.toArray(new String[0]));
                try {
                    startActivityForResult(Intent.createChooser(i, "اختر ملفاً"), FILE_REQ);
                } catch (Exception e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });

        web.addJavascriptInterface(new Bridge(), "QCBridge");

        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl(START_URL);
        takeNoteFrom(getIntent());
    }

    /** الضغط على تذكير: يُحفظ رقمه، والصفحة تأخذه فتفتح ما فيه */
    private volatile String pendingNote = null;
    private void takeNoteFrom(Intent intent) {
        if (intent == null) return;
        String n = intent.getStringExtra("qc_note");
        if (n != null && n.matches("[A-Za-z0-9_-]{1,40}")) {
            pendingNote = n; intent.removeExtra("qc_note");
            if (web != null) web.evaluateJavascript("window.qcAction && qcAction('note_" + n + "')", null);
        }
    }

    /** العودة من صفحة الدخول بحساب جوجل في المتصفح: qcauth://g#رمز_الهوية */
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        takeNoteFrom(intent);
        Uri u = intent == null ? null : intent.getData();
        if (u == null || !"qcauth".equals(u.getScheme())) return;
        String t = u.getFragment();
        if (t != null && t.matches("[A-Za-z0-9._-]{20,}"))
            web.evaluateJavascript("window.qcGoogleBack && window.qcGoogleBack('" + t + "')", null);
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (web != null) web.saveState(outState);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_REQ && fileCallback != null) {
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            fileCallback = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        if (web != null) web.destroy();
        super.onDestroy();
    }

    private void toast(final String msg) {
        runOnUiThread(() -> Toast.makeText(MainActivity.this, msg, Toast.LENGTH_LONG).show());
    }

    /** الجسر بين صفحة التطبيق والأندرويد */
    private void pushDone(String t) {
        final String s = t != null && t.matches("[A-Za-z0-9:_-]{0,400}") ? t : "";
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript("window.qcPushToken && qcPushToken('" + s + "')", null); });
    }

    private class Bridge {

        @JavascriptInterface
        public boolean begin(String name, String mime) {
            try {
                closeQuietly();
                savedUri = null;
                savedFile = null;
                savedMime = (mime == null || mime.isEmpty()) ? "video/mp4" : mime;
                String safe = name.replaceAll("[\\\\/:*?\"<>|]", "-");
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.MediaColumns.DISPLAY_NAME, safe);
                    cv.put(MediaStore.MediaColumns.MIME_TYPE, savedMime);
                    cv.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/QuranChroma");
                    cv.put(MediaStore.MediaColumns.IS_PENDING, 1);
                    savedUri = getContentResolver().insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, cv);
                    if (savedUri == null) return false;
                    out = getContentResolver().openOutputStream(savedUri);
                } else {
                    File dir = getExternalFilesDir(Environment.DIRECTORY_MOVIES);
                    if (dir == null) return false;
                    if (!dir.exists() && !dir.mkdirs()) return false;
                    savedFile = new File(dir, safe);
                    out = new FileOutputStream(savedFile);
                }
                return out != null;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean chunk(String b64) {
            try {
                if (out == null) return false;
                out.write(Base64.decode(b64, Base64.DEFAULT));
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public String finish() {
            try {
                if (out != null) {
                    out.flush();
                    out.close();
                    out = null;
                }
                if (Build.VERSION.SDK_INT >= 29 && savedUri != null) {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.MediaColumns.IS_PENDING, 0);
                    getContentResolver().update(savedUri, cv, null, null);
                    return "في المعرض: Movies/QuranChroma";
                } else if (savedFile != null) {
                    MediaScannerConnection.scanFile(MainActivity.this, new String[]{savedFile.getAbsolutePath()}, new String[]{savedMime}, null);
                    return "في: " + savedFile.getAbsolutePath();
                }
            } catch (Exception e) {
                return "";
            }
            return "";
        }

        /** التذكيرات: إذن الإشعارات (أندرويد ١٣ فما بعد) */
        @JavascriptInterface
        public boolean notifAsk() {
            if (Build.VERSION.SDK_INT >= 33) {
                if (checkSelfPermission("android.permission.POST_NOTIFICATIONS") == android.content.pm.PackageManager.PERMISSION_GRANTED) return true;
                runOnUiThread(() -> { try { requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 77); } catch (Exception e) { } });
                return false;
            }
            return true;
        }

        /** رمز الجهاز لإشعارات الخادم: يعود إلى الصفحة في qcPushToken، وفارغ إن لم يُسمح بالإشعارات أو لم تكن خدمات جوجل في الجهاز */
        @JavascriptInterface
        public void pushToken() {
            try {
                android.app.NotificationManager nm = (android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE);
                NoteReceiver.channel(nm);
                if (Build.VERSION.SDK_INT >= 24 && nm != null && !nm.areNotificationsEnabled()) { pushDone(""); return; }
                com.google.firebase.messaging.FirebaseMessaging.getInstance().getToken().addOnCompleteListener(t -> {
                    String s = "";
                    try { if (t.isSuccessful() && t.getResult() != null) s = t.getResult(); } catch (Exception e) { }
                    pushDone(s);
                });
            } catch (Throwable e) { pushDone(""); }
        }

        /** جدول التذكيرات: [{id,t,b,at(ms)}] — يُلغى القديم ويُجدوَل الجديد */
        @JavascriptInterface
        public boolean notifSet(String json) {
            try {
                android.app.AlarmManager am = (android.app.AlarmManager) getSystemService(ALARM_SERVICE);
                android.content.SharedPreferences sp = getSharedPreferences("qc_notes", MODE_PRIVATE);
                for (String old : sp.getString("ids", "").split(",")) {
                    if (old.isEmpty()) continue;
                    Intent i = new Intent(MainActivity.this, NoteReceiver.class);
                    am.cancel(android.app.PendingIntent.getBroadcast(MainActivity.this, old.hashCode(), i, android.app.PendingIntent.FLAG_UPDATE_CURRENT | android.app.PendingIntent.FLAG_IMMUTABLE));
                }
                org.json.JSONArray a = new org.json.JSONArray(json);
                StringBuilder ids = new StringBuilder();
                long now = System.currentTimeMillis();
                for (int k = 0; k < a.length() && k < 40; k++) {
                    org.json.JSONObject o = a.getJSONObject(k);
                    String id = o.optString("id"); long at = o.optLong("at");
                    if (id.isEmpty() || at < now + 30000) continue;
                    Intent i = new Intent(MainActivity.this, NoteReceiver.class);
                    i.putExtra("id", id); i.putExtra("t", o.optString("t")); i.putExtra("b", o.optString("b"));
                    android.app.PendingIntent pi = android.app.PendingIntent.getBroadcast(MainActivity.this, id.hashCode(), i, android.app.PendingIntent.FLAG_UPDATE_CURRENT | android.app.PendingIntent.FLAG_IMMUTABLE);
                    if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(android.app.AlarmManager.RTC_WAKEUP, at, pi); else am.set(android.app.AlarmManager.RTC_WAKEUP, at, pi);
                    ids.append(id).append(',');
                }
                sp.edit().putString("ids", ids.toString()).apply();
                return true;
            } catch (Exception e) { return false; }
        }

        /** رقم التذكير الذي فُتح به التطبيق (مرة واحدة) */
        @JavascriptInterface
        public String takeNote() { String n = pendingNote; pendingNote = null; return n == null ? "" : n; }

        /** إبقاء الشاشة مضاءة أثناء المشاهدة والاستماع */
        @JavascriptInterface
        public void awake(boolean on) {
            runOnUiThread(() -> {
                try {
                    if (on) getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    else getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                } catch (Exception e) { }
            });
        }

        /** اهتزاز خفيف: tap للأزرار، success عند انتهاء الحفظ، publish عند النشر */
        @JavascriptInterface
        public void haptic(String kind) {
            runOnUiThread(() -> {
                try {
                    android.os.Vibrator v = (android.os.Vibrator) getSystemService(VIBRATOR_SERVICE);
                    if (v == null || !v.hasVibrator()) return;
                    long[] p;
                    if ("success".equals(kind)) p = new long[]{0, 18, 70, 28};
                    else if ("publish".equals(kind)) p = new long[]{0, 25, 60, 25, 60, 40};
                    else if ("warning".equals(kind)) p = new long[]{0, 40, 50, 40};
                    else if ("select".equals(kind)) p = new long[]{0, 5};
                    else p = new long[]{0, 8};
                    if (Build.VERSION.SDK_INT >= 26) v.vibrate(android.os.VibrationEffect.createWaveform(p, -1));
                    else v.vibrate(p, -1);
                } catch (Exception e) { }
            });
        }

        /** الدخول بحساب جوجل: يُفتح في المتصفح لأن جوجل يمنعه داخل الصفحة المضمّنة */
        @JavascriptInterface
        public void googleAuth(String url) {
            runOnUiThread(() -> {
                try { if (url != null && url.startsWith("https://chromaquran.com/")) startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); }
                catch (Exception e) { toast("لا يوجد متصفح لفتح صفحة الدخول"); }
            });
        }

        /** فتح صفحة التطبيق في Google Play للتقييم */
        @JavascriptInterface
        public void openStore(String url) {
            runOnUiThread(() -> {
                try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + getPackageName()))); }
                catch (Exception e) {
                    try { if (url != null && url.startsWith("https://")) startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception x) { }
                }
            });
        }

        /** تغيير أيقونة التطبيق (1 إلى 6) */
        @JavascriptInterface
        public boolean setIcon(int n) {
            try {
                if (n < 1 || n > 6) return false;
                android.content.pm.PackageManager pm = getPackageManager();
                for (int i = 1; i <= 6; i++) {
                    android.content.ComponentName cn = new android.content.ComponentName(MainActivity.this, getPackageName() + ".Icon" + i);
                    pm.setComponentEnabledSetting(cn,
                            i == n ? android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_ENABLED : android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
                            android.content.pm.PackageManager.DONT_KILL_APP);
                }
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void share() {
            runOnUiThread(() -> {
                try {
                    Uri u = savedUri;
                    if (u == null) {
                        toast("احفظ الفيديو أولاً");
                        return;
                    }
                    Intent send = new Intent(Intent.ACTION_SEND);
                    send.setType(savedMime);
                    send.putExtra(Intent.EXTRA_STREAM, u);
                    send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    startActivity(Intent.createChooser(send, "مشاركة الفيديو"));
                } catch (Exception e) {
                    toast("تعذّرت المشاركة");
                }
            });
        }

        /* مشاركة مباشرة إلى واتساب (ومنه «حالتي») أو إنستغرام؛ وإن لم يكن التطبيق مثبتاً فقائمة المشاركة العادية */
        @JavascriptInterface
        public void shareTo(String app) {
            runOnUiThread(() -> {
                try {
                    Uri u = savedUri;
                    if (u == null) {
                        toast("احفظ الفيديو أولاً");
                        return;
                    }
                    Intent send = new Intent(Intent.ACTION_SEND);
                    send.setType(savedMime);
                    send.putExtra(Intent.EXTRA_STREAM, u);
                    send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    String pkg = "whatsapp".equals(app) ? "com.whatsapp" : "instagram".equals(app) ? "com.instagram.android" : null;
                    if (pkg != null) {
                        try {
                            send.setPackage(pkg);
                            startActivity(send);
                            return;
                        } catch (Exception notInstalled) {
                            send.setPackage(null);
                        }
                    }
                    startActivity(Intent.createChooser(send, "مشاركة الفيديو"));
                } catch (Exception e) {
                    toast("تعذّرت المشاركة");
                }
            });
        }

        private void closeQuietly() {
            try {
                if (out != null) out.close();
            } catch (Exception ignored) {
            }
            out = null;
        }
    }
}
