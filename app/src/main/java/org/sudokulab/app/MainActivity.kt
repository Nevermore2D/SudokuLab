package org.sudokulab.app

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.WebSettings
import android.view.ViewGroup
import android.view.WindowInsets
import android.widget.FrameLayout
import android.widget.Toast
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject
import java.io.ByteArrayInputStream

/**
 * Android host for the offline Sudoku Lab v5 engine.
 * Puzzle generation/logic/UI remains within bundled assets/index.html.
 * The host supplies safe asset loading and Android's document picker for JSON backups.
 */
class MainActivity : Activity() {
    companion object {
        private const val REQUEST_IMPORT = 1001
        private const val REQUEST_EXPORT = 1002
        private const val INDEX_URL = "https://appassets.androidplatform.net/assets/index.html"
        private const val APP_HOST = "appassets.androidplatform.net"
        private const val MAX_BACKUP_SIZE = 8 * 1024 * 1024
    }

    private lateinit var root: FrameLayout
    private lateinit var webView: WebView
    private var uploadCallback: ValueCallback<Array<Uri>>? = null
    private var pendingExport: String? = null

    private val assetLoader by lazy {
        WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = Color.rgb(14, 20, 32)
        window.navigationBarColor = Color.rgb(14, 20, 32)

        root = FrameLayout(this)
        root.setBackgroundColor(Color.rgb(14, 20, 32))
        // Android 15/16 draws behind system bars. Padding keeps sudoku/buttons visible.
        root.setOnApplyWindowInsetsListener { view, insets ->
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val bars = insets.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout())
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            } else {
                view.setPadding(insets.systemWindowInsetLeft, insets.systemWindowInsetTop,
                    insets.systemWindowInsetRight, insets.systemWindowInsetBottom)
            }
            insets
        }
        setContentView(root)
        createWebView()
    }

    @SuppressLint("SetJavaScriptEnabled", "AddJavascriptInterface")
    private fun createWebView() {
        webView = WebView(this)
        root.addView(webView, FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT))
        webView.setBackgroundColor(Color.rgb(14, 20, 32))
        webView.isVerticalScrollBarEnabled = false
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = true // Android's scoped document picker grants the selected URI
            allowFileAccessFromFileURLs = false
            allowUniversalAccessFromFileURLs = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            javaScriptCanOpenWindowsAutomatically = false
            setSupportMultipleWindows(false)
        }
        if ((applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true)
        }
        webView.addJavascriptInterface(BackupBridge(), "SudokuNative")
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                return !(request.url.scheme == "https" && request.url.host == APP_HOST)
            }

            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                val url = request.url
                if (url.scheme != "https" || url.host != APP_HOST ||
                    !url.encodedPath.orEmpty().startsWith("/assets/")) {
                    return WebResourceResponse("text/plain", "utf-8", 403, "Forbidden",
                        emptyMap(), ByteArrayInputStream(ByteArray(0)))
                }
                return assetLoader.shouldInterceptRequest(url)
            }

            override fun onRenderProcessGone(view: WebView, detail: android.webkit.RenderProcessGoneDetail): Boolean {
                root.removeView(view)
                view.destroy()
                createWebView() // saved game is restored from localStorage
                Toast.makeText(this@MainActivity, "Игровое поле перезапущено после сбоя", Toast.LENGTH_LONG).show()
                return true
            }
        }
        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView,
                filePathCallback: ValueCallback<Array<Uri>>,
                fileChooserParams: WebChromeClient.FileChooserParams
            ): Boolean {
                uploadCallback?.onReceiveValue(null)
                uploadCallback = filePathCallback
                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "application/json"
                    putExtra(Intent.EXTRA_MIME_TYPES,
                        arrayOf("application/json", "text/plain", "application/octet-stream"))
                }
                return try {
                    startActivityForResult(intent, REQUEST_IMPORT)
                    true
                } catch (_: Exception) {
                    uploadCallback?.onReceiveValue(null)
                    uploadCallback = null
                    Toast.makeText(this@MainActivity, "Не удалось открыть файлы", Toast.LENGTH_LONG).show()
                    true
                }
            }
        }
        webView.loadUrl(INDEX_URL)
    }

    private inner class BackupBridge {
        @JavascriptInterface
        fun saveExport(json: String) {
            // Bridge accepts ONLY Sudoku Lab's own export format.
            if (json.length > MAX_BACKUP_SIZE) return
            try {
                val data = JSONObject(json)
                if (data.optString("type") != "sudoku-lab-export" || data.optInt("version") != 1) return
            } catch (_: Exception) {
                return
            }
            runOnUiThread {
                pendingExport = json
                val name = "sudoku-lab-" + java.text.SimpleDateFormat(
                    "yyyy-MM-dd", java.util.Locale.ROOT).format(java.util.Date()) + ".json"
                val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "application/json"
                    putExtra(Intent.EXTRA_TITLE, name)
                }
                try {
                    startActivityForResult(intent, REQUEST_EXPORT)
                } catch (_: Exception) {
                    pendingExport = null
                    Toast.makeText(this@MainActivity, "Не удалось открыть окно сохранения", Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    @Deprecated("Uses the Android document picker. Migrate to ActivityResult API in native rewrite.")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        when (requestCode) {
            REQUEST_IMPORT -> {
                val files = if (resultCode == RESULT_OK && data?.data != null)
                    arrayOf(data.data!!) else null
                uploadCallback?.onReceiveValue(files)
                uploadCallback = null
            }
            REQUEST_EXPORT -> {
                val payload = pendingExport
                pendingExport = null
                if (resultCode == RESULT_OK && data?.data != null && payload != null) {
                    try {
                        val output = contentResolver.openOutputStream(data.data!!)
                            ?: error("File output stream unavailable")
                        output.bufferedWriter(Charsets.UTF_8).use { it.write(payload) }
                        Toast.makeText(this, "Прогресс сохранён", Toast.LENGTH_SHORT).show()
                    } catch (e: Exception) {
                        Toast.makeText(this, "Ошибка сохранения: " + e.message,
                            Toast.LENGTH_LONG).show()
                    }
                }
            }
        }
    }

    @Deprecated("Back handler for a single Activity without other destinations")
    override fun onBackPressed() {
        if (!::webView.isInitialized) { finish(); return }
        webView.evaluateJavascript("window.SudokuAndroidBack ? window.SudokuAndroidBack() : false") { result ->
            if (result != "true") finish()
        }
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        root.requestApplyInsets()
    }

    override fun onDestroy() {
        uploadCallback?.onReceiveValue(null)
        uploadCallback = null
        if (::webView.isInitialized) {
            root.removeView(webView)
            webView.destroy()
        }
        super.onDestroy()
    }
}
