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
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.view.animation.DecelerateInterpolator;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.Calendar;
import java.util.Random;

public class FloatingDhikrService extends Service {
    public static final String ACTION_SHOW_NOW = "com.dhikr.app.SHOW_DHIKR_OVERLAY";
    public static final String ACTION_SHOW_CORNER_BADGE = "com.dhikr.app.SHOW_CORNER_BADGE";
    public static final String ACTION_DISMISS_CORNER_BADGE = "com.dhikr.app.DISMISS_CORNER_BADGE";
    private static final String CHANNEL_ID = "dhikr_overlay_channel";
    private static final int NOTIF_ID = 1044;
    private static final long AUTO_DISMISS_MS = 6_000L;

    private WindowManager windowManager;
    private View overlayView;
    private View cornerBadgeView;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Random random = new Random();
    private boolean isDismissing = false;

    private final Runnable autoDismissRunnable = this::dismissOverlayAnimated;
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
        } else if (intent != null && ACTION_SHOW_CORNER_BADGE.equals(intent.getAction())) {
            String sectionKey = intent.getStringExtra("sectionKey");
            String title = intent.getStringExtra("title");
            showCornerBadge(sectionKey != null ? sectionKey : "morning", title != null ? title : "أذكار الصباح");
        } else if (intent != null && ACTION_DISMISS_CORNER_BADGE.equals(intent.getAction())) {
            removeCornerBadge();
        }

        if (prefs.getBoolean("enabled", true) || cornerBadgeView != null) {
            if (prefs.getBoolean("enabled", true)) {
                handler.postDelayed(periodicRunnable, intervalMin * 60L * 1000L);
            }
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
        removeOverlayImmediate();
        isDismissing = false;

        SharedPreferences prefs = getSharedPreferences(DhikrOverlayPlugin.PREFS_NAME, MODE_PRIVATE);
        String themeKey = prefs.getString("themeKey", "classic");
        String language = prefs.getString("language", "ar");

        String arabicText = "سبحان الله وبحمده";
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

        // Default: Pure white (#FFFFFF) with gold border (#E2BD4A) & dark bold text (#333333)
        int bgStart = Color.parseColor("#FFFFFF");
        int bgEnd = Color.parseColor("#FFFFFF");
        int border = Color.parseColor("#E2BD4A");
        int textColor = Color.parseColor("#333333");
        int subColor = Color.parseColor("#555555");

        if ("emerald".equals(themeKey)) {
            bgStart = Color.parseColor("#0E3B33");
            bgEnd = Color.parseColor("#07241F");
            border = Color.parseColor("#D4AF6A");
            textColor = Color.parseColor("#FAF7F0");
            subColor = Color.parseColor("#CBE3DC");
        } else if ("midnight".equals(themeKey)) {
            bgStart = Color.parseColor("#1B3B48");
            bgEnd = Color.parseColor("#0E2233");
            border = Color.parseColor("#C5A059");
            textColor = Color.parseColor("#FFFFFF");
            subColor = Color.parseColor("#CBD5E1");
        } else if ("ivory".equals(themeKey)) {
            bgStart = Color.parseColor("#FAF9F6");
            bgEnd = Color.parseColor("#F1ECE1");
            border = Color.parseColor("#C5A059");
            textColor = Color.parseColor("#1E293B");
            subColor = Color.parseColor("#475569");
        } else if ("obsidian".equals(themeKey)) {
            bgStart = Color.parseColor("#111827");
            bgEnd = Color.parseColor("#090D16");
            border = Color.parseColor("#D4AF6A");
            textColor = Color.parseColor("#F8FAFC");
            subColor = Color.parseColor("#94A3B8");
        }

        LinearLayout container = new LinearLayout(this);
        container.setOrientation(LinearLayout.VERTICAL);
        container.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        container.setPadding(dp(22), dp(14), dp(22), dp(14));

        GradientDrawable shape = new GradientDrawable(
            GradientDrawable.Orientation.TL_BR,
            new int[] { bgStart, bgEnd }
        );
        shape.setCornerRadius(dp(18));
        shape.setStroke(dp(2), border);
        container.setBackground(shape);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            container.setElevation(dp(8));
        }

        TextView dhikrTv = new TextView(this);
        dhikrTv.setText(arabicText);
        dhikrTv.setTextSize(19);
        dhikrTv.setTypeface(null, Typeface.BOLD);
        dhikrTv.setTextColor(textColor);
        dhikrTv.setTextDirection(View.TEXT_DIRECTION_RTL);
        dhikrTv.setGravity(Gravity.CENTER);
        dhikrTv.setLineSpacing(dp(4), 1.15f);
        container.addView(dhikrTv);

        if (!transText.isEmpty()) {
            TextView trTv = new TextView(this);
            trTv.setText(transText);
            trTv.setTextSize(12);
            trTv.setTextColor(subColor);
            trTv.setGravity(Gravity.CENTER);
            trTv.setPadding(0, dp(4), 0, 0);
            container.addView(trTv);
        }

        // Tap or horizontal swipe immediately dismisses the floating card
        container.setOnTouchListener(new View.OnTouchListener() {
            private float downX;
            private float downY;

            @Override
            public boolean onTouch(View v, MotionEvent event) {
                switch (event.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        downX = event.getRawX();
                        downY = event.getRawY();
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        float dxMove = event.getRawX() - downX;
                        if (Math.abs(dxMove) > dp(24)) {
                            dismissOverlayAnimated();
                        }
                        return true;
                    case MotionEvent.ACTION_UP:
                        float dx = Math.abs(event.getRawX() - downX);
                        float dy = Math.abs(event.getRawY() - downY);
                        if (dx > dp(20) || (dx < dp(12) && dy < dp(12))) {
                            dismissOverlayAnimated();
                        }
                        return true;
                    default:
                        return false;
                }
            }
        });

        int layoutFlag = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            : WindowManager.LayoutParams.TYPE_PHONE;

        int maxWidth = (int) (getResources().getDisplayMetrics().widthPixels * 0.86);
        WindowManager.LayoutParams params = new WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            layoutFlag,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        );
        params.gravity = Gravity.TOP | Gravity.RIGHT;
        params.x = dp(12);
        params.y = dp(92);
        if (maxWidth > 0) {
            dhikrTv.setMaxWidth(maxWidth - dp(44));
        }

        overlayView = container;
        container.setAlpha(0f);
        container.setTranslationX(dp(64));
        windowManager.addView(overlayView, params);

        container.animate()
            .alpha(1f)
            .translationX(0f)
            .setDuration(320)
            .setInterpolator(new DecelerateInterpolator())
            .start();

        handler.removeCallbacks(autoDismissRunnable);
        handler.postDelayed(autoDismissRunnable, AUTO_DISMISS_MS);
    }

    private void dismissOverlayAnimated() {
        handler.removeCallbacks(autoDismissRunnable);
        if (overlayView == null || isDismissing) return;
        isDismissing = true;
        final View viewToRemove = overlayView;
        viewToRemove.animate()
            .alpha(0f)
            .translationX(dp(64))
            .setDuration(260)
            .withEndAction(this::removeOverlayImmediate)
            .start();
    }

    private void removeOverlayImmediate() {
        handler.removeCallbacks(autoDismissRunnable);
        isDismissing = false;
        if (overlayView != null && windowManager != null) {
            try {
                windowManager.removeView(overlayView);
            } catch (Exception ignored) {}
            overlayView = null;
        }
    }

    // Persistent Corner-of-Screen App-Logo Reminder (Morning / Evening / Sleep) until user removes it
    private void showCornerBadge(final String sectionKey, String title) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this)) {
            return;
        }
        removeCornerBadge();

        LinearLayout pill = new LinearLayout(this);
        pill.setOrientation(LinearLayout.HORIZONTAL);
        pill.setGravity(Gravity.CENTER_VERTICAL);
        pill.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        pill.setPadding(dp(8), dp(6), dp(12), dp(6));

        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor("#FFFFFF"));
        bg.setCornerRadius(dp(999));
        bg.setStroke(dp(2), Color.parseColor("#E2BD4A"));
        pill.setBackground(bg);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            pill.setElevation(dp(10));
        }

        ImageView logo = new ImageView(this);
        logo.setImageResource(R.mipmap.ic_launcher_round);
        logo.setScaleType(ImageView.ScaleType.CENTER_CROP);
        LinearLayout.LayoutParams logoLp = new LinearLayout.LayoutParams(dp(34), dp(34));
        logoLp.setMarginEnd(dp(8));
        pill.addView(logo, logoLp);

        TextView label = new TextView(this);
        label.setText(title);
        label.setTextSize(13);
        label.setTypeface(null, Typeface.BOLD);
        label.setTextColor(Color.parseColor("#0E3B33"));
        pill.addView(label);

        TextView closeBtn = new TextView(this);
        closeBtn.setText("✕");
        closeBtn.setTextSize(12);
        closeBtn.setTypeface(null, Typeface.BOLD);
        closeBtn.setTextColor(Color.parseColor("#475569"));
        closeBtn.setPadding(dp(10), dp(4), dp(4), dp(4));
        closeBtn.setOnClickListener(v -> removeCornerBadge());
        pill.addView(closeBtn);

        pill.setOnClickListener(v -> {
            Intent openIntent = new Intent(FloatingDhikrService.this, MainActivity.class);
            openIntent.putExtra("openSection", sectionKey);
            openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            startActivity(openIntent);
        });

        int layoutFlag = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
            : WindowManager.LayoutParams.TYPE_PHONE;

        WindowManager.LayoutParams params = new WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            layoutFlag,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        );
        params.gravity = Gravity.CENTER_VERTICAL | Gravity.RIGHT;
        params.x = dp(10);
        params.y = 0;

        cornerBadgeView = pill;
        try {
            windowManager.addView(cornerBadgeView, params);
        } catch (Exception ignored) {
            cornerBadgeView = null;
        }
    }

    private void removeCornerBadge() {
        if (cornerBadgeView != null && windowManager != null) {
            try {
                windowManager.removeView(cornerBadgeView);
            } catch (Exception ignored) {}
            cornerBadgeView = null;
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
            .setSmallIcon(R.drawable.ic_dhikr_notif)
            .build();
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(periodicRunnable);
        removeOverlayImmediate();
        removeCornerBadge();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
