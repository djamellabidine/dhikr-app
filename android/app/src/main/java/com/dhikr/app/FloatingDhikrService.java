package com.dhikr.app;

import android.app.Service;
import android.content.Context;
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
import java.util.Random;

/**
 * Manages lightweight system-overlay Dhikr cards and the middle-right reminder
 * badge directly via Application WindowManager without showing an ongoing
 * foreground-service notification.
 */
public class FloatingDhikrService extends Service {
    public static final String ACTION_SHOW_NOW = "com.dhikr.app.SHOW_DHIKR_OVERLAY";
    public static final String ACTION_SHOW_CORNER_BADGE = "com.dhikr.app.SHOW_CORNER_BADGE";
    public static final String ACTION_DISMISS_CORNER_BADGE = "com.dhikr.app.DISMISS_CORNER_BADGE";
    private static final long AUTO_DISMISS_MS = 6_000L;

    private static final Handler MAIN_HANDLER = new Handler(Looper.getMainLooper());
    private static final Random RANDOM = new Random();
    private static View overlayView;
    private static View cornerBadgeView;
    private static String currentCornerKey;
    private static boolean isDismissing = false;
    private static Runnable activeAutoDismiss;

    public static void showFloatingCard(final Context context) {
        final Context appCtx = context.getApplicationContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(appCtx)) {
            return;
        }
        if (Looper.myLooper() == Looper.getMainLooper()) {
            renderFloatingCardOnMain(appCtx);
        } else {
            MAIN_HANDLER.post(() -> renderFloatingCardOnMain(appCtx));
        }
    }

    public static void showCornerBadge(final Context context, final String sectionKey, final String title) {
        final Context appCtx = context.getApplicationContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(appCtx)) {
            return;
        }
        final String safeKey = sectionKey != null ? sectionKey : "morning";
        final String safeTitle = title != null ? title : "أذكار الصباح";
        if (Looper.myLooper() == Looper.getMainLooper()) {
            renderCornerBadgeOnMain(appCtx, safeKey, safeTitle);
        } else {
            MAIN_HANDLER.post(() -> renderCornerBadgeOnMain(appCtx, safeKey, safeTitle));
        }
    }

    public static void dismissCornerBadge(final Context context) {
        final Context appCtx = context.getApplicationContext();
        if (Looper.myLooper() == Looper.getMainLooper()) {
            removeCornerBadgeOnMain(appCtx);
        } else {
            MAIN_HANDLER.post(() -> removeCornerBadgeOnMain(appCtx));
        }
    }

    private static void renderFloatingCardOnMain(final Context appCtx) {
        WindowManager wm = (WindowManager) appCtx.getSystemService(WINDOW_SERVICE);
        if (wm == null) return;

        removeOverlayImmediateOnMain(appCtx);
        isDismissing = false;

        SharedPreferences prefs = appCtx.getSharedPreferences(DhikrOverlayPlugin.PREFS_NAME, MODE_PRIVATE);
        String themeKey = prefs.getString("themeKey", "classic");
        String language = prefs.getString("language", "ar");

        String arabicText = "سبحان الله وبحمده";
        String transText = "";
        try {
            String json = prefs.getString("adhkarJson", "[]");
            JSONArray arr = new JSONArray(json);
            if (arr.length() > 0) {
                JSONObject item = arr.getJSONObject(RANDOM.nextInt(arr.length()));
                arabicText = item.optString("arabic_text", arabicText);
                JSONObject tr = item.optJSONObject("translations");
                if (tr != null && !"ar".equals(language)) {
                    transText = tr.optString(language, tr.optString("en", ""));
                }
            }
        } catch (Exception ignored) {}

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

        LinearLayout container = new LinearLayout(appCtx);
        container.setOrientation(LinearLayout.VERTICAL);
        container.setGravity(Gravity.CENTER);
        container.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        container.setPadding(dp(appCtx, 16), dp(appCtx, 12), dp(appCtx, 16), dp(appCtx, 12));

        GradientDrawable shape = new GradientDrawable(
            GradientDrawable.Orientation.TL_BR,
            new int[] { bgStart, bgEnd }
        );
        shape.setCornerRadius(dp(appCtx, 16));
        shape.setStroke(dp(appCtx, 2), border);
        container.setBackground(shape);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            container.setElevation(dp(appCtx, 8));
        }

        TextView dhikrTv = new TextView(appCtx);
        dhikrTv.setLayoutParams(new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ));
        dhikrTv.setText(arabicText);
        dhikrTv.setTextSize(18f);
        dhikrTv.setTypeface(null, Typeface.BOLD);
        dhikrTv.setTextColor(textColor);
        dhikrTv.setTextDirection(View.TEXT_DIRECTION_RTL);
        dhikrTv.setTextAlignment(View.TEXT_ALIGNMENT_CENTER);
        dhikrTv.setGravity(Gravity.CENTER);
        dhikrTv.setLineSpacing(dp(appCtx, 2), 1.12f);
        container.addView(dhikrTv);

        if (!transText.isEmpty()) {
            TextView trTv = new TextView(appCtx);
            trTv.setText(transText);
            trTv.setTextSize(11f);
            trTv.setTextColor(subColor);
            trTv.setGravity(Gravity.CENTER);
            trTv.setPadding(0, dp(appCtx, 3), 0, 0);
            container.addView(trTv);
        }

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
                        if (Math.abs(dxMove) > dp(appCtx, 24)) {
                            removeOverlayImmediateOnMain(appCtx);
                        }
                        return true;
                    case MotionEvent.ACTION_UP:
                        float dx = Math.abs(event.getRawX() - downX);
                        float dy = Math.abs(event.getRawY() - downY);
                        if (dx > dp(appCtx, 20) || (dx < dp(appCtx, 12) && dy < dp(appCtx, 12))) {
                            removeOverlayImmediateOnMain(appCtx);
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

        int maxWidth = (int) (appCtx.getResources().getDisplayMetrics().widthPixels * 0.92);
        WindowManager.LayoutParams params = new WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            layoutFlag,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        );
        params.gravity = Gravity.TOP | Gravity.RIGHT;
        params.x = dp(appCtx, 10);
        params.y = dp(appCtx, 88);
        if (maxWidth > 0) {
            dhikrTv.setMaxWidth(maxWidth - dp(appCtx, 28));
        }

        overlayView = container;
        container.setAlpha(0f);
        container.setTranslationX(dp(appCtx, 64));
        try {
            wm.addView(overlayView, params);
        } catch (Exception e) {
            overlayView = null;
            return;
        }

        container.animate()
            .alpha(1f)
            .translationX(0f)
            .setDuration(300)
            .setInterpolator(new DecelerateInterpolator())
            .start();

        if (activeAutoDismiss != null) {
            MAIN_HANDLER.removeCallbacks(activeAutoDismiss);
        }
        activeAutoDismiss = () -> dismissOverlayAnimatedOnMain(appCtx);
        MAIN_HANDLER.postDelayed(activeAutoDismiss, AUTO_DISMISS_MS);
    }

    private static void dismissOverlayAnimatedOnMain(final Context appCtx) {
        if (activeAutoDismiss != null) {
            MAIN_HANDLER.removeCallbacks(activeAutoDismiss);
            activeAutoDismiss = null;
        }
        if (overlayView == null || isDismissing) return;
        isDismissing = true;
        final View viewToRemove = overlayView;
        viewToRemove.animate()
            .alpha(0f)
            .translationX(dp(appCtx, 64))
            .setDuration(240)
            .withEndAction(() -> removeOverlayImmediateOnMain(appCtx))
            .start();
    }

    private static void removeOverlayImmediateOnMain(final Context appCtx) {
        if (activeAutoDismiss != null) {
            MAIN_HANDLER.removeCallbacks(activeAutoDismiss);
            activeAutoDismiss = null;
        }
        isDismissing = false;
        WindowManager wm = (WindowManager) appCtx.getSystemService(WINDOW_SERVICE);
        if (overlayView != null && wm != null) {
            try {
                overlayView.animate().cancel();
                overlayView.setVisibility(View.GONE);
                wm.removeViewImmediate(overlayView);
            } catch (Exception ignored) {}
            overlayView = null;
        }
    }

    private static void renderCornerBadgeOnMain(final Context appCtx, final String sectionKey, String title) {
        WindowManager wm = (WindowManager) appCtx.getSystemService(WINDOW_SERVICE);
        if (wm == null) return;

        if (cornerBadgeView != null && cornerBadgeView.isAttachedToWindow() && sectionKey.equals(currentCornerKey)) {
            return;
        }

        removeCornerBadgeOnMain(appCtx);
        currentCornerKey = sectionKey;

        LinearLayout pill = new LinearLayout(appCtx);
        pill.setOrientation(LinearLayout.HORIZONTAL);
        pill.setGravity(Gravity.CENTER_VERTICAL);
        pill.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        pill.setPadding(dp(appCtx, 8), dp(appCtx, 6), dp(appCtx, 12), dp(appCtx, 6));

        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor("#FFFFFF"));
        bg.setCornerRadius(dp(appCtx, 999));
        bg.setStroke(dp(appCtx, 2), Color.parseColor("#E2BD4A"));
        pill.setBackground(bg);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            pill.setElevation(dp(appCtx, 10));
        }

        ImageView logo = new ImageView(appCtx);
        logo.setImageResource(R.mipmap.ic_launcher_round);
        logo.setScaleType(ImageView.ScaleType.CENTER_CROP);
        LinearLayout.LayoutParams logoLp = new LinearLayout.LayoutParams(dp(appCtx, 34), dp(appCtx, 34));
        logoLp.setMarginEnd(dp(appCtx, 8));
        pill.addView(logo, logoLp);

        TextView label = new TextView(appCtx);
        label.setText(title);
        label.setTextSize(12.5f);
        label.setTypeface(null, Typeface.BOLD);
        label.setTextColor(Color.parseColor("#0E3B33"));
        pill.addView(label);

        TextView closeBtn = new TextView(appCtx);
        closeBtn.setText("✕");
        closeBtn.setTextSize(12f);
        closeBtn.setTypeface(null, Typeface.BOLD);
        closeBtn.setTextColor(Color.parseColor("#475569"));
        closeBtn.setPadding(dp(appCtx, 10), dp(appCtx, 4), dp(appCtx, 4), dp(appCtx, 4));
        closeBtn.setOnClickListener(v -> {
            DhikrReminderReceiver.clearActiveCornerBadgeState(appCtx);
            removeCornerBadgeOnMain(appCtx);
        });
        pill.addView(closeBtn);

        pill.setOnClickListener(v -> {
            DhikrReminderReceiver.clearActiveCornerBadgeState(appCtx);
            removeCornerBadgeOnMain(appCtx);
            Intent openIntent = new Intent(appCtx, MainActivity.class);
            openIntent.putExtra("openSection", sectionKey);
            openIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            appCtx.startActivity(openIntent);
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
        params.gravity = Gravity.TOP | Gravity.RIGHT;
        params.x = dp(appCtx, 10);
        params.y = dp(appCtx, 88);

        cornerBadgeView = pill;
        try {
            wm.addView(cornerBadgeView, params);
        } catch (Exception ignored) {
            cornerBadgeView = null;
        }
    }

    private static void removeCornerBadgeOnMain(final Context appCtx) {
        WindowManager wm = (WindowManager) appCtx.getSystemService(WINDOW_SERVICE);
        if (cornerBadgeView != null && wm != null) {
            try {
                wm.removeView(cornerBadgeView);
            } catch (Exception ignored) {}
            cornerBadgeView = null;
        }
        currentCornerKey = null;
    }

    private static int dp(Context ctx, int v) {
        return Math.round(v * ctx.getResources().getDisplayMetrics().density);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_SHOW_NOW.equals(intent.getAction())) {
            showFloatingCard(this);
        } else if (intent != null && ACTION_SHOW_CORNER_BADGE.equals(intent.getAction())) {
            showCornerBadge(this, intent.getStringExtra("sectionKey"), intent.getStringExtra("title"));
        } else if (intent != null && ACTION_DISMISS_CORNER_BADGE.equals(intent.getAction())) {
            dismissCornerBadge(this);
        }
        stopSelf(startId);
        return START_NOT_STICKY;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
