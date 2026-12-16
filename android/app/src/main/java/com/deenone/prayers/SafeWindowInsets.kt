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
internal fun installSafeWindowInsets(activity: Activity, root: View, openingImmersive: () -> Boolean = { false }) {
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
        // During the brief immersive opening, artwork may extend under the
        // top/bottom camera cutout. Horizontal cutouts and any visible bars/IME stay safe.
        val visible = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime())
        val topInset = if (openingImmersive()) visible.top else safe.top
        val bottomInset = if (openingImmersive()) visible.bottom else safe.bottom
        view.setPadding(left + safe.left, top + topInset, right + safe.right, bottom + bottomInset)
        // The native root handles these insets. Avoid double application in the WebView.
        WindowInsetsCompat.CONSUMED
    }
}
