package com.dhikr.app;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.os.Build;
import android.os.PersistableBundle;

/**
 * Backup & persistent background scheduler protocol using Android's system JobScheduler.
 * Works alongside AlarmManager so reminders still fire even when the app is cleared from RAM.
 */
public class DhikrReminderJobService extends JobService {
    public static final int JOB_ID_DAILY_BASE = 6100;
    public static final int JOB_ID_PERIODIC = 6400;
    public static final int JOB_ID_WATCHDOG = 6500;

    @Override
    public boolean onStartJob(JobParameters params) {
        if (params == null) return false;
        int jobId = params.getJobId();
        PersistableBundle extras = params.getExtras();
        Context appCtx = getApplicationContext();

        if (jobId == JOB_ID_WATCHDOG) {
            DhikrReminderReceiver.runWatchdogCheck(appCtx);
            return false;
        }

        if (jobId == JOB_ID_PERIODIC) {
            DhikrReminderReceiver.deliverPeriodicReminder(appCtx);
            return false;
        }

        if (jobId >= JOB_ID_DAILY_BASE && jobId < JOB_ID_DAILY_BASE + 20 && extras != null) {
            String key = extras.getString("key", null);
            String title = extras.getString("title", null);
            String body = extras.getString("body", null);
            String time = extras.getString("time", "06:40");
            int reqCode = extras.getInt("reqCode", 4100);
            DhikrReminderReceiver.deliverDailyReminder(appCtx, key, title, body, reqCode, time);
            return false;
        }

        return false;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return true;
    }

    public static void scheduleDailyJob(
        Context context, int slotIndex, String key, String title, String body, String timeStr, int reqCode, long triggerAtMillis
    ) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) return;
        JobScheduler js = (JobScheduler) context.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (js == null) return;

        long delayMs = Math.max(1000L, triggerAtMillis - System.currentTimeMillis());
        PersistableBundle bundle = new PersistableBundle();
        bundle.putString("key", key != null ? key : "");
        bundle.putString("title", title != null ? title : "ذكـر");
        bundle.putString("body", body != null ? body : "حان وقت الذكر");
        bundle.putString("time", timeStr != null ? timeStr : "06:40");
        bundle.putInt("reqCode", reqCode);

        int jobId = JOB_ID_DAILY_BASE + slotIndex;
        js.cancel(jobId);

        JobInfo.Builder builder = new JobInfo.Builder(
            jobId, new ComponentName(context, DhikrReminderJobService.class)
        )
            .setMinimumLatency(delayMs)
            .setOverrideDeadline(delayMs + 15_000L)
            .setExtras(bundle)
            .setPersisted(true);

        js.schedule(builder.build());
    }

    public static void cancelDailyJob(Context context, int slotIndex) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) return;
        JobScheduler js = (JobScheduler) context.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (js != null) {
            js.cancel(JOB_ID_DAILY_BASE + slotIndex);
        }
    }

    public static void schedulePeriodicJob(Context context, long delayMs) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) return;
        JobScheduler js = (JobScheduler) context.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (js == null) return;

        long safeDelay = Math.max(60_000L, delayMs);
        js.cancel(JOB_ID_PERIODIC);

        JobInfo.Builder builder = new JobInfo.Builder(
            JOB_ID_PERIODIC, new ComponentName(context, DhikrReminderJobService.class)
        )
            .setMinimumLatency(safeDelay)
            .setOverrideDeadline(safeDelay + 60_000L)
            .setPersisted(true);

        js.schedule(builder.build());
    }

    public static void cancelPeriodicJob(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) return;
        JobScheduler js = (JobScheduler) context.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (js != null) {
            js.cancel(JOB_ID_PERIODIC);
        }
    }

    public static void ensureWatchdogJob(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) return;
        JobScheduler js = (JobScheduler) context.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (js == null) return;

        // Avoid rescheduling if already pending
        for (JobInfo info : js.getAllPendingJobs()) {
            if (info.getId() == JOB_ID_WATCHDOG) {
                return;
            }
        }

        JobInfo.Builder builder = new JobInfo.Builder(
            JOB_ID_WATCHDOG, new ComponentName(context, DhikrReminderJobService.class)
        )
            .setPeriodic(15 * 60 * 1000L)
            .setPersisted(true);

        js.schedule(builder.build());
    }
}
