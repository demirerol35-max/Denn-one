package com.deenone.prayers

import android.content.Context
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import androidx.webkit.ServiceWorkerClientCompat
import androidx.webkit.ServiceWorkerControllerCompat
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewFeature

/** Same HTTPS origin and storage as Pages; this APK always serves its own reviewed shell. */
class BundledWebContent(context: Context) {
    private val app = context.applicationContext
    private val loader = WebViewAssetLoader.Builder().setDomain("demirerol35-max.github.io")
        .addPathHandler("/Denn-one/", WebViewAssetLoader.PathHandler { path ->
            // No arbitrary files, traversal, credentials or API responses in the package.
            if (path.isEmpty() || path.split('/').any { it == ".." || it == "." }) null
            else runCatching {
                val stream = app.assets.open("web/$path")
                val mime = when (path.substringAfterLast('.')) {
                    "html" -> "text/html"
                    "js", "mjs" -> "text/javascript"
                    "css" -> "text/css"
                    "json", "webmanifest" -> "application/json"
                    "svg" -> "image/svg+xml"
                    "webp" -> "image/webp"
                    "wasm" -> "application/wasm"
                    else -> "application/octet-stream"
                }
                WebResourceResponse(mime, "UTF-8", 200, "OK", mapOf("Cache-Control" to "no-cache", "X-Content-Type-Options" to "nosniff"), stream)
            }.getOrNull()
        }).build()
    fun intercept(request: WebResourceRequest): WebResourceResponse? {
        val url = request.url
        if (request.method != "GET" || url.scheme != "https" || url.encodedAuthority != "demirerol35-max.github.io") return null
        return loader.shouldInterceptRequest(url)
    }
    fun installWorkerHandler() {
        if (WebViewFeature.isFeatureSupported(WebViewFeature.SERVICE_WORKER_BASIC_USAGE)) {
            ServiceWorkerControllerCompat.getInstance().setServiceWorkerClient(object : ServiceWorkerClientCompat() {
                override fun shouldInterceptRequest(request: WebResourceRequest): WebResourceResponse? = intercept(request)
            })
        }
    }
}
