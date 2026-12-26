package com.dhikr.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.provider.Settings;
import android.view.HapticFeedbackConstants;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "DhikrOverlay",
    permissions = {
        @Permission(
            alias = "notifications",
            strings = { Manifest.permission.POST_NOTIFICATIONS }
        )
    }
)
public class DhikrOverlayPlugin extends Plugin {
    public static final String PREFS_NAME = "dhikr_overlay_prefs";

    @PluginMethod
    public void vibrate(PluginCall call) {
        Context ctx = getContext();
        String mode = call.getString("mode", "tap");
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().post(() -> {
                    int feedbackType = "complete".equals(mode)
                        ? HapticFeedbackConstants.LONG_PRESS
                        : HapticFeedbackConstants.VIRTUAL_KEY;
                    getBridge().getWebView().performHapticFeedback(
                        feedbackType,
                        HapticFeedbackConstants.FLAG_IGNORE_GLOBAL_SETTING
                    );
                });
            }

            Vibrator vibrator = null;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vm = (VibratorManager) ctx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                if (vm != null) vibrator = vm.getDefaultVibrator();
            } else {
                vibrator = (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
            }

            if (vibrator != null && vibrator.hasVibrator()) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    if ("complete".equals(mode)) {
                        VibrationEffect effect = VibrationEffect.createWaveform(
                            new long[] { 0, 45, 55, 65 },
                            new int[] { 0, 220, 0, 255 },
                            -1
                        );
                        vibrator.vibrate(effect);
                    } else {
                        VibrationEffect effect = VibrationEffect.createOneShot(38, 220);
                        vibrator.vibrate(effect);
                    }
                } else {
                    if ("complete".equals(mode)) {
                        vibrator.vibrate(new long[] { 0, 45, 55, 65 }, -1);
                    } else {
                        vibrator.vibrate(38);
                    }
                }
            }
        } catch (Exception ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void showNotificationNow(PluginCall call) {
        Context ctx = getContext();
        String title = call.getString("title", "ذكـر");
        String body = call.getString("body", "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ");
        int notifId = call.getInt("id", (int) (System.currentTimeMillis() % 100000));
        DhikrReminderReceiver.showNotification(ctx, notifId, title, body);
        call.resolve();
    }

    @PluginMethod
    public void checkPermissions(PluginCall call) {
        JSObject ret = new JSObject();
        Context ctx = getContext();
        boolean overlayGranted = Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(ctx);
        boolean notifGranted = NotificationManagerCompat.from(ctx).areNotificationsEnabled();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            notifGranted = notifGranted && getPermissionState("notifications") == PermissionState.GRANTED;
        }
        ret.put("overlay", overlayGranted);
        ret.put("notifications", notifGranted);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestOverlayPermission(PluginCall call) {
        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(ctx)) {
            Intent intent = new Intent(
                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:" + ctx.getPackageName())
            );
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(intent);
        }
        call.resolve();
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "notifPermCallback");
        } else {
            checkPermissions(call);
        }
    }

    @PermissionCallback
    private void notifPermCallback(PluginCall call) {
        checkPermissions(call);
    }

    @PluginMethod
    public void configureService(PluginCall call) {
        Context ctx = getContext();
        SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        SharedPreferences.Editor editor = prefs.edit();
        editor.putBoolean("enabled", call.getBoolean("enabled", true));
        editor.putInt("intervalMinutes", call.getInt("intervalMinutes", 60));
        editor.putString("themeKey", call.getString("themeKey", "classic"));
        editor.putString("language", call.getString("language", "ar"));
        editor.putBoolean("autoSeasonalTimes", call.getBoolean("autoSeasonalTimes", true));
        editor.putBoolean("quietHoursEnabled", call.getBoolean("quietHoursEnabled", true));
        editor.putString("quietStart", call.getString("quietStart", "23:00"));
        editor.putString("quietEnd", call.getString("quietEnd", "05:00"));
        String adhkarJson = call.getString("adhkarJson");
        if (adhkarJson != null) {
            editor.putString("adhkarJson", adhkarJson);
        }
        String schedulesJson = call.getString("schedulesJson");
        if (schedulesJson != null) {
            editor.putString("schedulesJson", schedulesJson);
        }
        editor.apply();

        // Always reschedule native AlarmManager notifications (works even if overlay permission is off)
        DhikrReminderReceiver.rescheduleAll(ctx);

        boolean overlayGranted = Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(ctx);
        boolean enabled = call.getBoolean("enabled", true);
        Intent serviceIntent = new Intent(ctx, FloatingDhikrService.class);
        try {
            if (enabled && overlayGranted) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    ctx.startForegroundService(serviceIntent);
                } else {
                    ctx.startService(serviceIntent);
                }
            } else {
                ctx.stopService(serviceIntent);
            }
        } catch (Exception ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void showOverlayNow(PluginCall call) {
        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(ctx)) {
            call.reject("Overlay permission not granted");
            return;
        }
        Intent intent = new Intent(ctx, FloatingDhikrService.class);
        intent.setAction(FloatingDhikrService.ACTION_SHOW_NOW);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ctx.startForegroundService(intent);
            } else {
                ctx.startService(intent);
            }
        } catch (Exception ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void showCornerReminder(PluginCall call) {
        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(ctx)) {
            call.resolve();
            return;
        }
        String sectionKey = call.getString("sectionKey", "morning");
        String title = call.getString("title", "أذكار الصباح");
        String body = call.getString("body", "حان وقت قراءة الأذكار");
        Intent intent = new Intent(ctx, FloatingDhikrService.class);
        intent.setAction(FloatingDhikrService.ACTION_SHOW_CORNER_BADGE);
        intent.putExtra("sectionKey", sectionKey);
        intent.putExtra("title", title);
        intent.putExtra("body", body);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ctx.startForegroundService(intent);
            } else {
                ctx.startService(intent);
            }
        } catch (Exception ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void dismissCornerReminder(PluginCall call) {
        Context ctx = getContext();
        Intent intent = new Intent(ctx, FloatingDhikrService.class);
        intent.setAction(FloatingDhikrService.ACTION_DISMISS_CORNER_BADGE);
        ctx.startService(intent);
        call.resolve();
    }
}
