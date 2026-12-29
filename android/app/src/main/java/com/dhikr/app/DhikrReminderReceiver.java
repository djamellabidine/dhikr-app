package com.dhikr.app;

import android.Manifest;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.RingtoneManager;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.Calendar;
import java.util.Random;

public class DhikrReminderReceiver extends BroadcastReceiver {
    public static final String ACTION_DAILY_REMINDER = "com.dhikr.app.DAILY_REMINDER";
    public static final String ACTION_PERIODIC_REMINDER = "com.dhikr.app.PERIODIC_REMINDER";
    public static final String REMINDER_CHANNEL_ID = "dhikr_daily_reminders_v2";
    private static final int PERIODIC_REQUEST_CODE = 4400;

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) return;
        PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        PowerManager.WakeLock wl = pm != null
            ? pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "dhikr:ReminderReceiverWakeLock")
            : null;
        if (wl != null) {
            try {
                wl.acquire(10_000L);
            } catch (Exception ignored) {}
        }
        try {
            handleReceive(context, intent);
        } finally {
            if (wl != null && wl.isHeld()) {
                try {
                    wl.release();
                } catch (Exception ignored) {}
            }
        }
    }

    private void handleReceive(Context context, Intent intent) {
        String action = intent.getAction();

        if (Intent.ACTION_BOOT_COMPLETED.equals(action)
            || "android.intent.action.QUICKBOOT_POWERON".equals(action)
            || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
            || Intent.ACTION_TIME_CHANGED.equals(action)
            || Intent.ACTION_TIMEZONE_CHANGED.equals(action)) {
            rescheduleAll(context);
            return;
        }

        if (Intent.ACTION_USER_PRESENT.equals(action)) {
            restoreActiveCornerBadgeIfAny(context);
            return;
        }

        if (ACTION_DAILY_REMINDER.equals(action)) {
            String key = intent.getStringExtra("key");
            String title = intent.getStringExtra("title");
            String body = intent.getStringExtra("body");
            int reqCode = intent.getIntExtra("reqCode", 4100);
            String timeStr = intent.getStringExtra("time");
            deliverDailyReminder(context, key, title, body, reqCode, timeStr);
            return;
        }

        if (ACTION_PERIODIC_REMINDER.equals(action)) {
            deliverPeriodicReminder(context);
        }
    }

    public static synchronized void deliverDailyReminder(
        Context context, String key, String title, String body, int reqCode, String timeStr
    ) {
        if (key != null && !key.isEmpty()) {
            SharedPreferences prefs = context.getSharedPreferences(DhikrOverlayPlugin.PREFS_NAME, Context.MODE_PRIVATE);
            Calendar now = Calendar.getInstance();
            String slotStamp = now.get(Calendar.YEAR) + "-" + (now.get(Calendar.MONTH) + 1) + "-" + now.get(Calendar.DAY_OF_MONTH)
                + "_" + now.get(Calendar.HOUR_OF_DAY) + ":" + now.get(Calendar.MINUTE);
            String lastKey = "last_fired_" + key;
            if (slotStamp.equals(prefs.getString(lastKey, ""))) {
                return;
            }
            prefs.edit().putString(lastKey, slotStamp).commit();
        }

        if (title != null && body != null) {
            showNotification(context, 5000 + reqCode, title, body, key);
        }

        if ("morning".equals(key) || "evening".equals(key) || "sleep".equals(key)) {
            String safeTitle = title != null ? title : key;
            SharedPreferences prefs = context.getSharedPreferences(DhikrOverlayPlugin.PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit()
                .putString("active_corner_key", key)
                .putString("active_corner_title", safeTitle)
                .putLong("active_corner_ts", System.currentTimeMillis())
                .commit();
            boolean overlayGranted = Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(context);
            if (overlayGranted) {
                FloatingDhikrService.showCornerBadge(context.getApplicationContext(), key, safeTitle);
            }
        }

        if (key != null && !key.isEmpty()) {
            SharedPreferences prefs = context.getSharedPreferences(DhikrOverlayPlugin.PREFS_NAME, Context.MODE_PRIVATE);
            boolean autoSeasonal = prefs.getBoolean("autoSeasonalTimes", true);
            String nextTime = timeStr != null ? timeStr : "06:40";
            if (autoSeasonal) {
                Calendar tomorrow = Calendar.getInstance();
                tomorrow.add(Calendar.DAY_OF_YEAR, 1);
                String seasonal = getSeasonalTimeForKey(key, tomorrow);
                if (seasonal != null) nextTime = seasonal;
            }
            scheduleDailyReminder(context, key, title, body, nextTime, reqCode, true);
        }
    }

    public static void restoreActiveCornerBadgeIfAny(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(DhikrOverlayPlugin.PREFS_NAME, Context.MODE_PRIVATE);
        String key = prefs.getString("active_corner_key", null);
        String title = prefs.getString("active_corner_title", null);
        long ts = prefs.getLong("active_corner_ts", 0L);
        if (key == null || key.isEmpty()) return;
        // Expire after 8 hours so stale badges from previous day don't linger
        if (System.currentTimeMillis() - ts > 8L * 60L * 60L * 1000L) {
            clearActiveCornerBadgeState(context);
            return;
        }
        boolean overlayGranted = Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(context);
        if (overlayGranted) {
            FloatingDhikrService.showCornerBadge(context.getApplicationContext(), key, title != null ? title : key);
        }
    }

    public static void clearActiveCornerBadgeState(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(DhikrOverlayPlugin.PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
            .remove("active_corner_key")
            .remove("active_corner_title")
            .remove("active_corner_ts")
            .commit();
    }

    public static synchronized void deliverPeriodicReminder(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(DhikrOverlayPlugin.PREFS_NAME, Context.MODE_PRIVATE);
        boolean enabled = prefs.getBoolean("enabled", true);
        int intervalMin = Math.max(1, prefs.getInt("intervalMinutes", 30));

        long nowMs = System.currentTimeMillis();
        long lastPeriodicMs = prefs.getLong("last_periodic_ms", 0L);
        if (nowMs - lastPeriodicMs < 45_000L) {
            return;
        }

        if (enabled && !isInQuietHours(prefs)) {
            prefs.edit().putLong("last_periodic_ms", nowMs).commit();
            boolean overlayGranted = Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(context);
            if (overlayGranted) {
                FloatingDhikrService.showFloatingCard(context.getApplicationContext());
            }
        }

        if (enabled) {
            long nextAt = System.currentTimeMillis() + Math.max(1, intervalMin) * 60L * 1000L;
            prefs.edit().putLong("next_periodic_ms", nextAt).commit();
            schedulePeriodicAlarm(context, intervalMin);
        }
    }

    public static synchronized void runWatchdogCheck(Context context) {
        checkDueSchedulesNow(context);
        restoreActiveCornerBadgeIfAny(context);
        rescheduleAll(context);
    }

    public static synchronized void checkDueSchedulesNow(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(DhikrOverlayPlugin.PREFS_NAME, Context.MODE_PRIVATE);
        String schedulesJson = prefs.getString("schedulesJson", "");
        boolean autoSeasonal = prefs.getBoolean("autoSeasonalTimes", true);
        Calendar now = Calendar.getInstance();
        int nowMin = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE);
        String todayStamp = now.get(Calendar.YEAR) + "-" + (now.get(Calendar.MONTH) + 1) + "-" + now.get(Calendar.DAY_OF_MONTH);

        if (!schedulesJson.isEmpty()) {
            try {
                JSONArray arr = new JSONArray(schedulesJson);
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject obj = arr.getJSONObject(i);
                    if (!obj.optBoolean("enabled", true)) continue;
                    String key = obj.optString("key", "r" + i);
                    String time = obj.optString("time", "06:40");
                    if (autoSeasonal) {
                        String seasonal = getSeasonalTimeForKey(key, now);
                        if (seasonal != null) time = seasonal;
                    }
                    int targetMin = parseHHMM(time);
                    int tHour = targetMin / 60;
                    int tMin = targetMin % 60;
                    String targetSlotStamp = todayStamp + "_" + tHour + ":" + tMin;
                    if (nowMin >= targetMin && nowMin <= targetMin + 14) {
                        String lastVal = prefs.getString("last_fired_" + key, "");
                        if (!targetSlotStamp.equals(lastVal)) {
                            String title = obj.optString("title", "ذكـر");
                            String body = obj.optString("body", "حان وقت الذكر");
                            deliverDailyReminder(context, key, title, body, 4100 + i, time);
                        }
                    }
                }
            } catch (Exception ignored) {}
        }

        // Also verify whether the periodic renewing dhikr card is due
        boolean periodicEnabled = prefs.getBoolean("enabled", true);
        int intervalMin = prefs.getInt("intervalMinutes", 30);
        if (periodicEnabled && intervalMin > 0 && !isInQuietHours(prefs)) {
            long nowMs = System.currentTimeMillis();
            long nextPeriodicMs = prefs.getLong("next_periodic_ms", 0L);
            long lastPeriodicMs = prefs.getLong("last_periodic_ms", 0L);
            long minSpacingMs = Math.max(45_000L, intervalMin * 60L * 1000L - 60_000L);
            if ((nextPeriodicMs > 0L && nowMs >= nextPeriodicMs) ||
                (lastPeriodicMs > 0L && nowMs - lastPeriodicMs >= minSpacingMs)) {
                deliverPeriodicReminder(context);
            }
        }
    }

    public static synchronized void rescheduleAll(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(DhikrOverlayPlugin.PREFS_NAME, Context.MODE_PRIVATE);
        ensureChannel(context);

        // Cancel existing alarms (up to 12 daily slots)
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        for (int i = 0; i < 12; i++) {
            Intent cancelIntent = new Intent(context, DhikrReminderReceiver.class);
            cancelIntent.setAction(ACTION_DAILY_REMINDER);
            PendingIntent pi = PendingIntent.getBroadcast(
                context, 4100 + i, cancelIntent,
                PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
            );
            if (pi != null) {
                am.cancel(pi);
                pi.cancel();
            }
            DhikrReminderJobService.cancelDailyJob(context, i);
        }

        String schedulesJson = prefs.getString("schedulesJson", "");
        boolean autoSeasonal = prefs.getBoolean("autoSeasonalTimes", true);
        Calendar today = Calendar.getInstance();
        if (!schedulesJson.isEmpty()) {
            try {
                JSONArray arr = new JSONArray(schedulesJson);
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject obj = arr.getJSONObject(i);
                    if (!obj.optBoolean("enabled", true)) continue;
                    String key = obj.optString("key", "r" + i);
                    String time = obj.optString("time", "06:40");
                    if (autoSeasonal) {
                        String seasonal = getSeasonalTimeForKey(key, today);
                        if (seasonal != null) time = seasonal;
                    }
                    String title = obj.optString("title", "ذكـر");
                    String body = obj.optString("body", "حان وقت الذكر");
                    scheduleDailyReminder(context, key, title, body, time, 4100 + i, false);
                }
            } catch (Exception ignored) {}
        }

        // Periodic renewing dhikr alarm
        Intent pIntent = new Intent(context, DhikrReminderReceiver.class);
        pIntent.setAction(ACTION_PERIODIC_REMINDER);
        PendingIntent pPi = PendingIntent.getBroadcast(
            context, PERIODIC_REQUEST_CODE, pIntent,
            PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
        );
        if (pPi != null) {
            am.cancel(pPi);
            pPi.cancel();
        }

        boolean enabled = prefs.getBoolean("enabled", true);
        int intervalMin = prefs.getInt("intervalMinutes", 30);
        if (enabled && intervalMin > 0) {
            schedulePeriodicAlarm(context, intervalMin);
        } else {
            DhikrReminderJobService.cancelPeriodicJob(context);
        }
        DhikrReminderJobService.ensureWatchdogJob(context);
    }

    private static void scheduleDailyReminder(
        Context context, String key, String title, String body, String timeStr, int reqCode, boolean forceTomorrow
    ) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        int hour = 6;
        int min = 0;
        try {
            String[] parts = timeStr.split(":");
            hour = Integer.parseInt(parts[0]);
            min = Integer.parseInt(parts[1]);
        } catch (Exception ignored) {}

        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, hour);
        cal.set(Calendar.MINUTE, min);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);

        long nowMs = System.currentTimeMillis();
        long triggerMs = cal.getTimeInMillis();
        if (forceTomorrow) {
            cal.add(Calendar.DAY_OF_YEAR, 1);
            triggerMs = cal.getTimeInMillis();
        } else if (triggerMs <= nowMs + 1500L) {
            if (nowMs - triggerMs <= 45_000L) {
                triggerMs = nowMs + 3000L;
            } else {
                cal.add(Calendar.DAY_OF_YEAR, 1);
                triggerMs = cal.getTimeInMillis();
            }
        }

        Intent intent = new Intent(context, DhikrReminderReceiver.class);
        intent.setAction(ACTION_DAILY_REMINDER);
        intent.addFlags(Intent.FLAG_RECEIVER_FOREGROUND);
        intent.putExtra("key", key);
        intent.putExtra("title", title);
        intent.putExtra("body", body);
        intent.putExtra("time", timeStr);
        intent.putExtra("reqCode", reqCode);

        PendingIntent pi = PendingIntent.getBroadcast(
            context, reqCode, intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        scheduleCompat(context, am, triggerMs, pi, true);
        DhikrReminderJobService.scheduleDailyJob(
            context, Math.max(0, reqCode - 4100), key, title, body, timeStr, reqCode, triggerMs
        );
    }

    private static void schedulePeriodicAlarm(Context context, int intervalMinutes) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        SharedPreferences prefs = context.getSharedPreferences(DhikrOverlayPlugin.PREFS_NAME, Context.MODE_PRIVATE);
        long intervalMs = Math.max(1, intervalMinutes) * 60L * 1000L;
        long nowMs = System.currentTimeMillis();
        int prevInterval = prefs.getInt("scheduled_periodic_interval", -1);
        long storedNext = prefs.getLong("next_periodic_ms", 0L);
        long triggerAt;
        if (prevInterval == intervalMinutes && storedNext > nowMs + 5_000L && storedNext <= nowMs + intervalMs + 60_000L) {
            triggerAt = storedNext;
        } else {
            triggerAt = nowMs + intervalMs;
            prefs.edit()
                .putLong("next_periodic_ms", triggerAt)
                .putInt("scheduled_periodic_interval", intervalMinutes)
                .commit();
        }
        long delayMs = Math.max(5_000L, triggerAt - nowMs);

        Intent intent = new Intent(context, DhikrReminderReceiver.class);
        intent.setAction(ACTION_PERIODIC_REMINDER);
        intent.addFlags(Intent.FLAG_RECEIVER_FOREGROUND);
        PendingIntent pi = PendingIntent.getBroadcast(
            context, PERIODIC_REQUEST_CODE, intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        scheduleCompat(context, am, triggerAt, pi, true);
        DhikrReminderJobService.schedulePeriodicJob(context, delayMs);
    }

    private static void scheduleCompat(
        Context context, AlarmManager am, long triggerAtMillis, PendingIntent pi, boolean highPriorityDaily
    ) {
        try {
            if (highPriorityDaily && Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                Intent showIntent = new Intent(context, MainActivity.class);
                PendingIntent showPi = PendingIntent.getActivity(
                    context, 4099, showIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );
                am.setAlarmClock(new AlarmManager.AlarmClockInfo(triggerAtMillis, showPi), pi);
                return;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (am.canScheduleExactAlarms()) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi);
                } else {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi);
                }
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi);
            } else {
                am.setExact(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi);
            }
        } catch (SecurityException e) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAtMillis, pi);
            }
        }
    }

    public static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager nm = context.getSystemService(NotificationManager.class);
            if (nm == null) return;
            NotificationChannel ch = new NotificationChannel(
                REMINDER_CHANNEL_ID,
                "تذكير الأذكار والصلوات",
                NotificationManager.IMPORTANCE_HIGH
            );
            ch.setDescription("تنبيهات أذكار الصباح والمساء والنوم وصلاة الضحى والورد اليومي والذكر المتجدد");
            ch.enableVibration(true);
            ch.setVibrationPattern(new long[] { 0, 220, 120, 220 });
            nm.createNotificationChannel(ch);
        }
    }

    public static void showNotification(Context context, int notifId, String title, String body) {
        showNotification(context, notifId, title, body, null);
    }

    public static void showNotification(Context context, int notifId, String title, String body, String sectionKey) {
        ensureChannel(context);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ActivityCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
                return;
            }
        }

        Intent openIntent = new Intent(context, MainActivity.class);
        if ("morning".equals(sectionKey) || "evening".equals(sectionKey) || "sleep".equals(sectionKey)) {
            openIntent.putExtra("openSection", sectionKey);
        }
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(
            context, notifId, openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Bitmap largeIcon = BitmapFactory.decodeResource(context.getResources(), R.mipmap.ic_launcher_round);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, REMINDER_CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_dhikr_notif)
            .setLargeIcon(largeIcon)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION))
            .setVibrate(new long[] { 0, 220, 120, 220 })
            .setAutoCancel(true)
            .setContentIntent(contentIntent);

        NotificationManagerCompat.from(context).notify(notifId, builder.build());
    }

    private static boolean isInQuietHours(SharedPreferences prefs) {
        if (!prefs.getBoolean("quietHoursEnabled", true)) return false;
        int start = parseHHMM(prefs.getString("quietStart", "23:00"));
        int end = parseHHMM(prefs.getString("quietEnd", "05:00"));
        if (start == end) return false;
        Calendar cal = Calendar.getInstance();
        int now = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE);
        return start < end ? (now >= start && now < end) : (now >= start || now < end);
    }

    private static int parseHHMM(String s) {
        try {
            String[] p = s.split(":");
            return Integer.parseInt(p[0]) * 60 + Integer.parseInt(p[1]);
        } catch (Exception e) {
            return 0;
        }
    }

    private static String pickRandomDhikr(SharedPreferences prefs) {
        String fallback = "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ";
        try {
            String json = prefs.getString("adhkarJson", "[]");
            JSONArray arr = new JSONArray(json);
            if (arr.length() > 0) {
                JSONObject item = arr.getJSONObject(new Random().nextInt(arr.length()));
                return item.optString("arabic_text", fallback);
            }
        } catch (Exception ignored) {}
        return fallback;
    }

    private static String getSeasonalTimeForKey(String key, Calendar date) {
        int month = date.get(Calendar.MONTH) + 1;
        int day = date.get(Calendar.DAY_OF_MONTH);
        String morning, duha, evening, wird, sleep;

        if ((month == 11 && day >= 15) || month == 12 || month == 1) {
            morning = "06:40"; duha = "10:20"; evening = "16:00"; wird = "18:30"; sleep = "22:00";
        } else if (month == 2 || (month == 3 && day <= 14)) {
            morning = "06:25"; duha = "10:10"; evening = "16:30"; wird = "19:10"; sleep = "22:15";
        } else if ((month == 3 && day >= 15) || month == 4) {
            morning = "05:45"; duha = "09:20"; evening = "16:45"; wird = "19:50"; sleep = "22:30";
        } else if ((month >= 5 && month <= 7) || (month == 8 && day <= 14)) {
            morning = "04:40"; duha = "08:25"; evening = "17:00"; wird = "20:30"; sleep = "22:45";
        } else if ((month == 8 && day >= 15) || month == 9) {
            morning = "05:25"; duha = "09:05"; evening = "16:50"; wird = "20:00"; sleep = "22:30";
        } else {
            morning = "06:05"; duha = "09:45"; evening = "16:15"; wird = "18:50"; sleep = "22:15";
        }

        if ("morning".equals(key)) return morning;
        if ("duha10".equals(key)) return duha;
        if ("evening".equals(key)) return evening;
        if ("dailyWird".equals(key)) return wird;
        if ("sleep".equals(key)) return sleep;
        return null;
    }

    private static String getPeriodicTitle(String lang) {
        if ("fr".equals(lang)) return "Dhikr renouvelé";
        if ("en".equals(lang)) return "Renewing Dhikr";
        return "ذكر متجدد";
    }
}
