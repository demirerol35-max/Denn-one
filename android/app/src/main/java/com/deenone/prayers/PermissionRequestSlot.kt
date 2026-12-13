package com.deenone.prayers

/**
 * One OS permission dialog at a time for a given resource.
 * Cancelling the WebView callback does not cancel the OS dialog. Keep the
 * slot reserved until its result arrives; never deliver that result to a
 * later request. All callers run on the activity's main thread.
 */
internal class PermissionRequestSlot<T : Any> {
    var inFlight: Boolean = false
        private set
    private var pending: T? = null

    fun begin(request: T): Boolean {
        if (inFlight) return false
        inFlight = true
        pending = request
        return true
    }

    fun cancel(): T? {
        val request = pending
        pending = null
        return request
    }

    fun cancelIfSame(request: T) {
        if (pending === request) pending = null
    }

    fun complete(): T? {
        val request = cancel()
        inFlight = false
        return request
    }
}
