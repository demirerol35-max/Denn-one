package com.deenone.prayers

import android.os.SystemClock
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import androidx.webkit.ServiceWorkerClientCompat
import androidx.webkit.ServiceWorkerControllerCompat
import androidx.webkit.WebViewFeature
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import java.io.ByteArrayInputStream
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit

/** Exercise the real packaged SDK, model preparation and inference runtime in Android WebView.
 * No audio, permissions, microphone, test account or request to the Pages site is needed. */
@RunWith(AndroidJUnit4::class)
class BundledRecitationRuntimeTest {
    private val instrumentation = InstrumentationRegistry.getInstrumentation()
    private fun js(web: WebView, script: String): String? {
        val done = CountDownLatch(1)
        var value: String? = null
        instrumentation.runOnMainSync {
            web.evaluateJavascript(script) { result -> value = result; done.countDown() }
        }
        assertTrue("WebView evaluation timed out", done.await(15, TimeUnit.SECONDS))
        return value
    }

    @Test fun realTilawaLoadsWithAllHttpNetworkFallbackDenied() {
        val context = instrumentation.targetContext
        val bundle = BundledWebContent(context)
        val served = ConcurrentHashMap.newKeySet<String>()
        val denied = ConcurrentHashMap.newKeySet<String>()
        // Unlike the production client, this test never permits an HTTP(S) fallback.
        // Local blob/data URLs are still safe for the actual WASM runtime.
        fun intercept(request: WebResourceRequest): WebResourceResponse? {
            if (request.url.scheme !in setOf("http", "https")) return null
            val path = request.url.path.orEmpty()
            val response = bundle.intercept(request)
            if (response != null) {
                served.add(path)
                return response
            }
            denied.add(path)
            return WebResourceResponse("text/plain", "UTF-8", 503, "Offline test",
                mapOf("Cache-Control" to "no-store"), ByteArrayInputStream(ByteArray(0)))
        }
        lateinit var web: WebView
        var cleanup: WebView? = null
        val worker = WebViewFeature.isFeatureSupported(WebViewFeature.SERVICE_WORKER_BASIC_USAGE)
        try {
            instrumentation.runOnMainSync {
                web = WebView(context).apply {
                    settings.javaScriptEnabled = true
                    settings.domStorageEnabled = true
                    settings.cacheMode = WebSettings.LOAD_NO_CACHE
                    settings.allowFileAccess = false
                    settings.allowContentAccess = false
                    webViewClient = object : WebViewClient() {
                        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? = intercept(request)
                    }
                }
                cleanup = web
                if (worker) ServiceWorkerControllerCompat.getInstance().setServiceWorkerClient(object : ServiceWorkerClientCompat() {
                    override fun shouldInterceptRequest(request: WebResourceRequest): WebResourceResponse? = intercept(request)
                })
                // Synthetic test document, not a packaged or hosted page. The production
                // BundledWebContent must serve every real SDK/model/runtime request.
                val base = "https://demirerol35-max.github.io/Denn-one/__android_runtime_probe__.html"
                web.loadDataWithBaseURL(base, """
                    <!doctype html><meta charset="utf-8"><script>
                    window.__noorResult={state:'running',step:'secure-context'};
                    (async()=>{
                      const result=window.__noorResult;
                      try {
                        if(!isSecureContext || !crypto.subtle || !caches)throw Error('secure APIs unavailable');
                        result.step='resources';
                        const prep=await import('./recitation-v251-prep.mjs');
                        // Read and verify all six actual packaged files using the production preparation logic.
                        // Do not delete the user's existing cache, account or progress.
                        const prepared=await prep.prepareTilawaResources({baseURL:document.baseURI});
                        const audit=await prep.checkTilawaResources({baseURL:document.baseURI});
                        if(prepared.bytes!==prep.PREPARATION_BYTES || audit.verified!==6 || audit.invalid || audit.missing)throw Error('resource integrity');
                        result.step='wasm';
                        const wasm=prep.RUNTIME_RESOURCES.find(r=>r.type==='application/wasm');
                        const response=await fetch('./'+wasm.path,{cache:'no-store'});
                        if(!response.ok || response.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/wasm')throw Error('WASM response');
                        const bytes=await response.arrayBuffer();
                        const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
                        if(digest!==wasm.sha256 || bytes.byteLength!==wasm.bytes)throw Error('WASM integrity');
                        result.step='create-engine';
                        const sdk=await import('./vendor/tilawa/v251/tilawa.mjs');
                        const engine=await sdk.createTilawa({});
                        try {
                          if(engine.model.id!=='tilawa-v3-lite-c16-l256-int8' || engine.model.wordVerifier?.id!=='tilawa-v5-word-microscope-int8')throw Error('unexpected model');
                        } finally {await engine.dispose();}
                        result.step='uncached-network-probe';
                        const probe=await fetch('./__noor_missing_android_probe__.json?fresh='+Date.now(),{cache:'no-store'});
                        if(probe.status!==503)throw Error('HTTP fallback not denied');
                        result.state='passed';
                      }catch(error){result.state='failed';result.error=String(error).slice(0,250);}
                    })();
                    </script>
                """.trimIndent(), "text/html", "UTF-8", base)
            }
            val deadline = SystemClock.elapsedRealtime() + 180_000
            var state: String? = null
            while (SystemClock.elapsedRealtime() < deadline) {
                state = js(web, "window.__noorResult?.state || ''")
                if (state == "\"passed\"" || state == "\"failed\"") break
                SystemClock.sleep(250)
            }
            assertEquals("Offline runtime: ${js(web, "JSON.stringify(window.__noorResult)")}", "\"passed\"", state)
            assertTrue("No SDK served by the reviewed Android asset loader", served.any { it.endsWith("/tilawa.mjs") })
            assertTrue("No WASM served by the reviewed Android asset loader", served.any { it.endsWith("/ort-wasm-simd-threaded.jsep.wasm") })
            assertTrue("Missing-resource probe was not denied", denied.any { it.endsWith("/__noor_missing_android_probe__.json") })
        } finally {
            instrumentation.runOnMainSync {
                if (worker) bundle.installWorkerHandler()
                cleanup?.destroy()
            }
        }
    }
}
