package com.dhikr.app;

import android.Manifest;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import androidx.core.content.ContextCompat;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.provider.Settings;
import android.view.HapticFeedbackConstants;
import android.view.View;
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
            if (getActivity() != null && getActivity().getWindow() != null) {
                final View decor = getActivity().getWindow().getDecorView();
                decor.post(() -> {
                    int feedbackType = "complete".equals(mode)
                        ? HapticFeedbackConstants.LONG_PRESS
                        : HapticFeedbackConstants.KEYBOARD_TAP;
                    decor.performHapticFeedback(
                        feedbackType,
                        HapticFeedbackConstants.FLAG_IGNORE_GLOBAL_SETTING | HapticFeedbackConstants.FLAG_IGNORE_VIEW_SETTING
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
                boolean hasAmp = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && vibrator.hasAmplitudeControl();
                int tapAmp = hasAmp ? 115 : VibrationEffect.DEFAULT_AMPLITUDE;
                int completeAmp = hasAmp ? 145 : VibrationEffect.DEFAULT_AMPLITUDE;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    VibrationEffect effect = "complete".equals(mode)
                        ? VibrationEffect.createWaveform(
                            new long[] { 0, 38, 40, 50 },
                            new int[] { 0, completeAmp, 0, completeAmp },
                            -1
                        )
                        : VibrationEffect.createOneShot(32, tapAmp);

                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        VibrationAttributes attrs = new VibrationAttributes.Builder()
                            .setUsage(VibrationAttributes.USAGE_MEDIA)
                            .build();
                        vibrator.vibrate(effect, attrs);
                    } else {
                        AudioAttributes audioAttrs = new AudioAttributes.Builder()
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .setUsage(AudioAttributes.USAGE_MEDIA)
                            .build();
                        vibrator.vibrate(effect, audioAttrs);
                    }
                } else {
                    if ("complete".equals(mode)) {
                        vibrator.vibrate(new long[] { 0, 38, 40, 50 }, -1);
                    } else {
                        vibrator.vibrate(32);
                    }
                }
            }
        } catch (Exception ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void consumePendingSection(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("section", MainActivity.pendingOpenSection);
        MainActivity.pendingOpenSection = null;
        call.resolve(ret);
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
        boolean batteryIgnored = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
            batteryIgnored = pm != null && pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
        }
        ret.put("batteryIgnored", batteryIgnored);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestBatteryOptimizationExemption(PluginCall call) {
        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
            if (pm != null && !pm.isIgnoringBatteryOptimizations(ctx.getPackageName())) {
                try {
                    Intent intent = new Intent(
                        Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                        Uri.parse("package:" + ctx.getPackageName())
                    );
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx.startActivity(intent);
                } catch (Exception ignored) {}
            }
        }
        call.resolve();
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
        Context ctx = getContext().getApplicationContext();
        synchronized (DhikrOverlayPlugin.class) {
            SharedPreferences prefs = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            SharedPreferences.Editor editor = prefs.edit();
            editor.putBoolean("enabled", call.getBoolean("enabled", true));
            editor.putInt("intervalMinutes", call.getInt("intervalMinutes", 30));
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
            editor.commit();

            // Always reschedule native AlarmManager + JobScheduler notifications
            DhikrReminderReceiver.rescheduleAll(ctx);
        }
        // Keep silent START_STICKY service running so OEMs do not kill alarms when swiped from RAM
        try {
            Intent svcIntent = new Intent(ctx, FloatingDhikrService.class);
            svcIntent.setAction(FloatingDhikrService.ACTION_START_KEEP_ALIVE);
            ContextCompat.startForegroundService(ctx, svcIntent);
        } catch (Exception ignored) {}
        call.resolve();
    }

    @PluginMethod
    public void openAutoStartSettings(PluginCall call) {
        Context ctx = getContext();
        Intent[] oemIntents = new Intent[] {
            new Intent().setComponent(new ComponentName("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity")),
            new Intent().setComponent(new ComponentName("com.letv.android.letvsafe", "com.letv.android.letvsafe.AutobootManageActivity")),
            new Intent().setComponent(new ComponentName("com.huawei.systemmanager", "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity")),
            new Intent().setComponent(new ComponentName("com.huawei.systemmanager", "com.huawei.systemmanager.optimize.process.ProtectActivity")),
            new Intent().setComponent(new ComponentName("com.coloros.safecenter", "com.coloros.safecenter.permission.startup.StartupAppListActivity")),
            new Intent().setComponent(new ComponentName("com.oplus.safecenter", "com.oplus.safecenter.permission.startup.StartupAppListActivity")),
            new Intent().setComponent(new ComponentName("com.oppo.safe", "com.oppo.safe.permission.startup.StartupAppListActivity")),
            new Intent().setComponent(new ComponentName("com.iqoo.secure", "com.iqoo.secure.ui.phoneoptimize.AddWhiteListActivity")),
            new Intent().setComponent(new ComponentName("com.vivo.permissionmanager", "com.vivo.permissionmanager.activity.BgStartUpManagerActivity")),
            new Intent().setComponent(new ComponentName("com.asus.mobilemanager", "com.asus.mobilemanager.autostart.AutoStartActivity")),
        };
        boolean launched = false;
        for (Intent intent : oemIntents) {
            try {
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                if (ctx.getPackageManager().resolveActivity(intent, 0) != null) {
                    ctx.startActivity(intent);
                    launched = true;
                    break;
                }
            } catch (Exception ignored) {}
        }
        if (!launched) {
            try {
                Intent appSettings = new Intent(
                    Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                    Uri.parse("package:" + ctx.getPackageName())
                );
                appSettings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(appSettings);
            } catch (Exception ignored) {}
        }
        call.resolve();
    }

    @PluginMethod
    public void showOverlayNow(PluginCall call) {
        Context ctx = getContext();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(ctx)) {
            call.reject("Overlay permission not granted");
            return;
        }
        FloatingDhikrService.showFloatingCard(ctx);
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
        FloatingDhikrService.showCornerBadge(ctx, sectionKey, title);
        call.resolve();
    }

    @PluginMethod
    public void dismissCornerReminder(PluginCall call) {
        FloatingDhikrService.dismissCornerBadge(getContext());
        call.resolve();
    }

    @PluginMethod
    public void exitApp(PluginCall call) {
        if (getActivity() != null) {
            getActivity().runOnUiThread(() -> {
                try {
                    getActivity().finishAffinity();
                } catch (Exception e) {
                    getActivity().finish();
                }
            });
        }
        call.resolve();
    }

    @PluginMethod
    public void shareText(PluginCall call) {
        Context ctx = getContext();
        String title = call.getString("title", "ذكـر");
        String text = call.getString("text", "");
        try {
            Intent sendIntent = new Intent(Intent.ACTION_SEND);
            sendIntent.setType("text/plain");
            sendIntent.putExtra(Intent.EXTRA_SUBJECT, title);
            sendIntent.putExtra(Intent.EXTRA_TEXT, text);
            Intent chooser = Intent.createChooser(sendIntent, title);
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(chooser);
        } catch (Exception ignored) {}
        call.resolve();
    }
}
