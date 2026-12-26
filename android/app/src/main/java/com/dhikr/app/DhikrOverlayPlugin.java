package com.dhikr.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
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
        editor.putBoolean("quietHoursEnabled", call.getBoolean("quietHoursEnabled", true));
        editor.putString("quietStart", call.getString("quietStart", "23:00"));
        editor.putString("quietEnd", call.getString("quietEnd", "05:00"));
        String adhkarJson = call.getString("adhkarJson");
        if (adhkarJson != null) {
            editor.putString("adhkarJson", adhkarJson);
        }
        editor.apply();

        boolean overlayGranted = Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(ctx);
        boolean enabled = call.getBoolean("enabled", true);
        Intent serviceIntent = new Intent(ctx, FloatingDhikrService.class);
        if (enabled && overlayGranted) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ctx.startForegroundService(serviceIntent);
            } else {
                ctx.startService(serviceIntent);
            }
        } else {
            ctx.stopService(serviceIntent);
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
        Intent intent = new Intent(ctx, FloatingDhikrService.class);
        intent.setAction(FloatingDhikrService.ACTION_SHOW_NOW);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            ctx.startForegroundService(intent);
        } else {
            ctx.startService(intent);
        }
        call.resolve();
    }
}