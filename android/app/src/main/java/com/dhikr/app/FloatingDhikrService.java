package com.dhikr.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.TextView;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.Calendar;
import java.util.Random;

public class FloatingDhikrService extends Service {
    public static final String ACTION_SHOW_NOW = "com.dhikr.app.SHOW_DHIKR_OVERLAY";
    private static final String CHANNEL_ID = "dhikr_overlay_channel";
    private static final int NOTIF_ID = 1044;

    private WindowManager windowManager;
    private View overlayView;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Random random = new Random();

    private final Runnable autoDismissRunnable = this::removeOverlay;
    private final Runnable periodicRunnable = new Runnable() {
        @Override
        public void run() {
            SharedPreferences prefs = getSharedPreferences(DhikrOverlayPlugin.PREFS_NAME, MODE_PRIVATE);
            boolean enabled = prefs.getBoolean("enabled", true);
            int intervalMin = Math.max(1, prefs.getInt("intervalMinutes", 60));
            if (enabled && !isInQuietHours(prefs)) {
                showFloatingCard();
            }
            handler.postDelayed(this, intervalMin * 60L * 1000L);
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        windowManager = (WindowManager) getSystemService(WINDOW_SERVICE);
        createChannel();
        startForeground(NOTIF_ID, buildForegroundNotification());
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        handler.removeCallbacks(periodicRunnable);
        SharedPreferences prefs = getSharedPreferences(DhikrOverlayPlugin.PREFS_NAME, MODE_PRIVATE);
        int intervalMin = Math.max(1, prefs.getInt("intervalMinutes", 60));

        if (intent != null && ACTION_SHOW_NOW.equals(intent.getAction())) {
            showFloatingCard();
        }

        if (prefs.getBoolean("enabled", true)) {
            handler.postDelayed(periodicRunnable, intervalMin * 60L * 1000L);
        } else {
            stopSelf();
        }
        return START_STICKY;
    }

    private boolean isInQuietHours(SharedPreferences prefs) {
        if (!prefs.getBoolean("quietHoursEnabled", true)) return false;
        int start = parseHHMM(prefs.getString("quietStart", "23:00"));
        int end = parseHHMM(prefs.getString("quietEnd", "05:00"));
        if (start == end) return false;
        Calendar cal = Calendar.getInstance();
        int now = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE);
        return start < end ? (now >= start && now < end) : (now >= start || now < end);
    }

    private int parseHHMM(String s) {
        try {
            String[] p = s.split(":");
            return Integer.parseInt(p[0]) * 60 + Integer.parseInt(p[1]);
        } catch (Exception e) {
            return 0;
        }
    }

    private void showFloatingCard() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this)) {
            return;
        }
        removeOverlay();

        SharedPreferences prefs = getSharedPreferences(DhikrOverlayPlugin.PREFS_NAME, MODE_PRIVATE);
        String themeKey = prefs.getString("themeKey", "emerald");
        String language = prefs.getString("language", "ar");

        String arabicText = "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ.";
        String transText = "";
        try {
            String json = prefs.getString("adhkarJson", "[]");
            JSONArray arr = new JSONArray(json);
            if (arr.length() > 0) {
                JSONObject item = arr.getJSONObject(random.nextInt(arr.length()));
                arabicText = item.optString("arabic_text", arabicText);
                JSONObject tr = item.optJSONObject("translations");
                if (tr != null && !"ar".equals(language)) {
                    transText = tr.optString(language, tr.optString("en", ""));
                }
            }
        } catch (Exception ignored) {}

        int bgStart = Color.parseColor("#0E3B33");
        int bgEnd = Color.parseColor("#07241F");
        int border = Color.parseColor("#D4AF6A");
        int textColor = Color.parseColor("#FAF7F0");
        int accentColor = Color.parseColor("#E5C687");
        int subColor = Color.parseColor("#CBE3DC");

        if ("midnight".equals(themeKey)) {
            bgStart = Color.parseColor("#1B3B48");
            bgEnd = Color.parseColor("#0E2233");
            border = Color.parseColor("#C5A059");
        } else if ("ivory".equals(themeKey)) {
            bgStart = Color.parseColor("#FAF9F6");
            bgEnd = Color.parseColor("#F1ECE1");
            border = Color.parseColor("#C5A059");
            textColor = Color.parseColor("#1E293B");
            accentColor = Color.parseColor("#9A742B");
            subColor = Color.parseColor("#475569");
        } else if ("obsidian".equals(themeKey)) {
            bgStart = Color.parseColor("#111827");
            bgEnd = Color.parseColor("#090D16");
            border = Color.parseColor("#D4AF6A");
            subColor = Color.parseColor("#94A3B8");
        }

        LinearLayout container = new LinearLayout(this);
        container.setOrientation(LinearLayout.VERTICAL);
        int pad = dp(16);
        container.setPadding(pad, dp(14), pad, dp(14));

        GradientDrawable shape = new GradientDrawable(
            GradientDrawable.Orientation.TL_BR,
            new int[] { bgStart, bgEnd }
        );
        shape.setCornerRadius(dp(20));
        shape.setStroke(dp(2), border);
        container.setBackground(shape);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            container.setElevation(dp(12));
        }

        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.HORIZONTAL);
        header.setGravity(Gravity.CENTER_VERTICAL);

        TextView badge = new TextView(this);
        badge.setText("ذكر متجدد");
        badge.setTextSize(12);
        badge.setTypeface(null, Typeface.BOLD);
        badge.setTextColor(accentColor);
        LinearLayout.LayoutParams badgeLp = new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f);
        header.addView(badge, badgeLp);

        TextView nextBtn = new TextView(this);
        nextBtn.setText("التالي");
        nextBtn.setTextSize(12);
        nextBtn.setTypeface(null, Typeface.BOLD);
        nextBtn.setTextColor(accentColor);
        nextBtn.setPadding(dp(10), dp(4), dp(10), dp(4));
        nextBtn.setOnClickListener(v -> showFloatingCard());
        header.addView(nextBtn);

        TextView closeBtn = new TextView(this);
        closeBtn.setText("✕");
        closeBtn.setTextSize(14);
        closeBtn.setTypeface(null, Typeface.BOLD);
        closeBtn.setTextColor(subColor);
        closeBtn.setPadding(dp(10), dp(4), dp(4), dp(4));
        closeBtn.setOnClickListener(v -> removeOverlay());
        header.addView(closeBtn);

        container.addView(header);

        TextView dhikrTv = new TextView(this);
        dhikrTv.setText(arabicText);
        dhikrTv.setTextSize(19);
        dhikrTv.setTextColor(textColor);
        dhikrTv.setGravity(Gravity.CENTER);
        dhikrTv.setPadding(0, dp(10), 0, dp(6));
        container.addView(dhikrTv);

        if (!transText.isEmpty()) {
            TextView trTv = new TextView(this);
            trTv.setText(transText);
            trTv.setTextSize(12);
            trTv.setTextColor(subColor);
            trTv.setGravity(Gravity.CENTER);
            container.addView(trTv);
        }

        int layoutFlag = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            : WindowManager.LayoutParams.TYPE_PHONE;

        WindowManager.LayoutParams params = new WindowManager.LayoutParams(
            (int) (getResources().getDisplayMetrics().widthPixels * 0.90),
            WindowManager.LayoutParams.WRAP_CONTENT,
            layoutFlag,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        );
        params.gravity = Gravity.TOP | Gravity.CENTER_HORIZONTAL;
        params.y = dp(48);

        overlayView = container;
        windowManager.addView(overlayView, params);

        handler.removeCallbacks(autoDismissRunnable);
        handler.postDelayed(autoDismissRunnable, 14_000L);
    }

    private void removeOverlay() {
        handler.removeCallbacks(autoDismissRunnable);
        if (overlayView != null && windowManager != null) {
            try {
                windowManager.removeView(overlayView);
            } catch (Exception ignored) {}
            overlayView = null;
        }
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel ch = new NotificationChannel(
                CHANNEL_ID,
                "بطاقة الذكر التلقائية",
                NotificationManager.IMPORTANCE_LOW
            );
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null) nm.createNotificationChannel(ch);
        }
    }

    private Notification buildForegroundNotification() {
        Notification.Builder b = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? new Notification.Builder(this, CHANNEL_ID)
            : new Notification.Builder(this);
        return b.setContentTitle("ذكـر")
            .setContentText("تفعيل بطاقة الذكر المتجدد التلقائية")
            .setSmallIcon(R.mipmap.ic_launcher_round)
            .build();
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(periodicRunnable);
        removeOverlay();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}