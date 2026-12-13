package com.deenone.prayers

import android.app.Activity
import android.os.Build
import android.view.View
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat

/** Keep the web shell and widget settings inside system bars, cutouts and the IME.
 * Android 15/16 enforce edge-to-edge for the new target. Older OS behavior is unchanged.
 */
internal fun installSafeWindowInsets(activity: Activity, root: View) {
    if (Build.VERSION.SDK_INT < 35) return
    WindowCompat.setDecorFitsSystemWindows(activity.window, false)
    activity.window.setSoftInputMode(android.view.WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)
    val left = root.paddingLeft
    val top = root.paddingTop
    val right = root.paddingRight
    val bottom = root.paddingBottom
    ViewCompat.setOnApplyWindowInsetsListener(root) { view, windowInsets ->
        val safe = windowInsets.getInsets(
            WindowInsetsCompat.Type.systemBars() or
                WindowInsetsCompat.Type.displayCutout() or
                WindowInsetsCompat.Type.ime()
        )
        view.setPadding(left + safe.left, top + safe.top, right + safe.right, bottom + safe.bottom)
        // The native root handles these insets. Avoid double application in the WebView.
        WindowInsetsCompat.CONSUMED
    }
}
