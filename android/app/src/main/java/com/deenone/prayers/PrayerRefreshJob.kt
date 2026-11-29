package com.deenone.prayers

import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context

class PrayerRefreshJob : JobService() {
    companion object {
        private const val ID = 74291
        fun reconcile(context: Context) {
            val scheduler = context.getSystemService(Context.JOB_SCHEDULER_SERVICE) as JobScheduler
            if (!PrayerScheduleCoordinator.isEnabled(context) || PrayerScheduleCoordinator.refreshSource(context) == null) {
                scheduler.cancel(ID)
                return
            }
            if (scheduler.getPendingJob(ID) != null) return
            scheduler.schedule(JobInfo.Builder(ID, ComponentName(context, PrayerRefreshJob::class.java))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true)
                .setPeriodic(24L * 60 * 60 * 1000)
                .setBackoffCriteria(30L * 60 * 1000, JobInfo.BACKOFF_POLICY_EXPONENTIAL)
                .build())
        }
    }
    @Volatile private var worker: Thread? = null
    override fun onStartJob(params: JobParameters): Boolean {
        val thread = Thread {
            val success = runCatching { PrayerScheduleCoordinator.refreshFromNetwork(applicationContext) }.getOrDefault(false)
            val current = Thread.currentThread()
            android.os.Handler(mainLooper).post {
                if (worker === current && !current.isInterrupted) {
                    worker = null
                    jobFinished(params, !success && PrayerScheduleCoordinator.isEnabled(applicationContext))
                }
            }
        }
        worker = thread
        thread.start()
        return true
    }
    override fun onStopJob(params: JobParameters): Boolean {
        worker?.interrupt()
        worker = null
        return true
    }
}
