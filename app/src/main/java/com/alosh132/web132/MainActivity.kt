package com.alosh132.web132

import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.Bundle
import android.os.Message
import android.view.View
import android.view.inputmethod.EditorInfo
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.ProgressBar
import android.widget.Toast
import android.widget.PopupMenu
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import java.net.URLEncoder

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var urlInput: EditText
    private lateinit var progressBar: ProgressBar
    private var isDesktopMode = false
    private var manualDesktopOverride = false

    private val homeUrl =
        "https://ais-pre-m47qtitry4uvhop5ybp5l3-1033900347893.asia-northeast1.run.app"

    private val mobileUserAgent =
        "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36 AloshWebAndroid/1.0"

    private val desktopUserAgent =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 AloshWebAndroid/1.0"

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        webView = findViewById(R.id.webView)
        urlInput = findViewById(R.id.urlInput)
        progressBar = findViewById(R.id.progressBar)
        val homeBtn: View = findViewById(R.id.homeBtn)
        val moreBtn: View = findViewById(R.id.moreBtn)

        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.setSupportMultipleWindows(true)
        settings.javaScriptCanOpenWindowsAutomatically = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        settings.loadWithOverviewMode = true
        settings.useWideViewPort = true
        applyUserAgent(desktop = false, reload = false)

        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                progressBar.progress = newProgress
                progressBar.visibility = if (newProgress in 1..99) View.VISIBLE else View.GONE
            }

            override fun onCreateWindow(
                view: WebView?,
                isDialog: Boolean,
                isUserGesture: Boolean,
                resultMsg: Message?
            ): Boolean {
                val mainView = view ?: return false
                val tempWebView = WebView(mainView.context)
                tempWebView.webViewClient = object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(
                        popupView: WebView?,
                        request: WebResourceRequest?
                    ): Boolean {
                        val target = request?.url ?: return true
                        if (!handleUrl(target)) {
                            mainView.loadUrl(target.toString())
                        }
                        popupView?.destroy()
                        return true
                    }
                }
                val transport = resultMsg?.obj as? WebView.WebViewTransport
                if (transport != null) {
                    transport.webView = tempWebView
                    resultMsg.sendToTarget()
                    return true
                }
                val href = mainView.hitTestResult?.extra
                if (!href.isNullOrBlank()) {
                    val uri = Uri.parse(href)
                    if (!handleUrl(uri)) {
                        mainView.loadUrl(href)
                    }
                }
                return false
            }
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                return handleUrl(uri)
            }

            @Deprecated("Deprecated in Java")
            override fun shouldOverrideUrlLoading(view: WebView?, url: String?): Boolean {
                if (url.isNullOrBlank()) return false
                return handleUrl(Uri.parse(url))
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                if (!url.isNullOrBlank() && !url.startsWith(homeUrl)) {
                    urlInput.setText(url)
                } else {
                    urlInput.setText("")
                }
            }
        }

        val navigateAction = {
            val raw = urlInput.text.toString().trim()
            if (raw.isNotEmpty()) {
                val target = buildDestinationUrl(raw)
                if (!handleUrl(Uri.parse(target))) {
                    webView.loadUrl(target)
                }
            }
        }

        urlInput.setOnEditorActionListener { _, actionId, _ ->
            if (actionId == EditorInfo.IME_ACTION_GO || actionId == EditorInfo.IME_ACTION_DONE) {
                navigateAction()
                true
            } else {
                false
            }
        }

        homeBtn.setOnClickListener { loadHome() }
        moreBtn.setOnClickListener { anchor ->
            PopupMenu(this, anchor).apply {
                menu.add("Reload page").setOnMenuItemClickListener {
                    webView.reload()
                    true
                }
                menu.add(if (isDesktopMode) "Mobile view" else "Desktop view")
                    .setOnMenuItemClickListener {
                        manualDesktopOverride = !isDesktopMode
                        val nextDesktop = !isDesktopMode
                        val currentUrl = webView.url
                        val isRemotePage =
                            !currentUrl.isNullOrBlank() && !currentUrl.startsWith(homeUrl)
                        applyUserAgent(desktop = nextDesktop, reload = isRemotePage)
                        toast(if (nextDesktop) "Desktop view enabled" else "Mobile view enabled")
                        true
                    }
            }.show()
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })

        loadHome()
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }

    private fun loadHome() {
        manualDesktopOverride = false
        applyUserAgent(desktop = false, reload = false)
        urlInput.setText("")
        webView.loadUrl(homeUrl)
    }

    private fun applyUserAgent(desktop: Boolean, reload: Boolean) {
        isDesktopMode = desktop
        webView.settings.userAgentString = if (desktop) desktopUserAgent else mobileUserAgent
        webView.settings.useWideViewPort = true
        webView.settings.loadWithOverviewMode = true
        if (reload) {
            webView.reload()
        }
    }

    private fun buildDestinationUrl(input: String): String {
        val isUrl = input.startsWith("http://", true) ||
            input.startsWith("https://", true) ||
            Regex("""^([\w-]+\.)+[a-z]{2,}(:\d+)?(/.*)?$""", RegexOption.IGNORE_CASE).matches(input)

        return if (isUrl) {
            if (input.startsWith("http://", true) || input.startsWith("https://", true)) {
                input
            } else {
                "https://$input"
            }
        } else {
            "https://www.google.com/search?q=" + URLEncoder.encode(input, "UTF-8")
        }
    }

    private fun handleUrl(uri: Uri): Boolean {
        val scheme = uri.scheme?.lowercase() ?: ""
        val host = uri.host?.lowercase() ?: ""

        if (scheme in listOf("tel", "mailto", "sms")) {
            return try {
                startActivity(Intent(Intent.ACTION_VIEW, uri))
                true
            } catch (_: Exception) {
                toast("অ্যাপটি পাওয়া যায়নি")
                true
            }
        }

        if (scheme == "intent") {
            return try {
                val parsed = Intent.parseUri(uri.toString(), Intent.URI_INTENT_SCHEME)
                val fallback = parsed.getStringExtra("browser_fallback_url")
                if (!fallback.isNullOrBlank() &&
                    (fallback.startsWith("http://") || fallback.startsWith("https://"))
                ) {
                    val fallbackUri = Uri.parse(fallback)
                    if (!handleUrl(fallbackUri)) {
                        webView.loadUrl(fallback)
                    }
                } else {
                    toast("Staying inside Alosh Web")
                }
                true
            } catch (_: Exception) {
                true
            }
        }

        val mappedWebUrl = when {
            scheme == "whatsapp" -> "https://web.whatsapp.com"
            scheme == "fb-messenger" -> "https://www.messenger.com"
            scheme == "fb" -> "https://m.facebook.com"
            scheme == "youtube" || scheme == "vnd.youtube" -> "https://m.youtube.com"
            else -> null
        }
        if (mappedWebUrl != null) {
            val mappedUri = Uri.parse(mappedWebUrl)
            if (!handleUrl(mappedUri)) {
                webView.loadUrl(mappedWebUrl)
            }
            return true
        }

        if (scheme !in listOf("http", "https", "about", "data", "blob")) {
            return true
        }

        val requiresDesktop = host.contains("web.whatsapp.com") || host.contains("messenger.com")
        val targetDesktop = if (requiresDesktop) true else manualDesktopOverride
        if (isDesktopMode != targetDesktop) {
            applyUserAgent(desktop = targetDesktop, reload = false)
            webView.loadUrl(uri.toString())
            return true
        }

        return false
    }

    private fun toast(msg: String) {
        Toast.makeText(this, msg, Toast.LENGTH_SHORT).show()
    }
}
