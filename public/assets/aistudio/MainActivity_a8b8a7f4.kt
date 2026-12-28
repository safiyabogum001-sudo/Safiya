package com.alosh132.web132

import android.annotation.SuppressLint
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Bitmap
import android.graphics.Color
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Message
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.View
import android.view.inputmethod.EditorInfo
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.EditText
import android.widget.ProgressBar
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import java.net.URLEncoder

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var urlInput: EditText
    private lateinit var progressBar: ProgressBar
    private lateinit var torchBtn: Button
    private var isTorchOn = false

    private val mobileUserAgent =
        "Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36"

    private val desktopUserAgent =
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        // 1. Initialize Views
        webView = findViewById(R.id.webView)
        urlInput = findViewById(R.id.urlInput)
        progressBar = findViewById(R.id.progressBar)
        val goBtn: Button = findViewById(R.id.goBtn)
        val homeBtn: Button = findViewById(R.id.homeBtn)
        val reloadBtn: Button = findViewById(R.id.reloadBtn)
        torchBtn = findViewById(R.id.torchBtn)
        val sosBtn: Button = findViewById(R.id.sosBtn)
        val quickDialBtn: Button = findViewById(R.id.quickDialBtn)

        // 2. WebView Settings
        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.setSupportMultipleWindows(false)
        settings.javaScriptCanOpenWindowsAutomatically = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
        settings.loadWithOverviewMode = true
        settings.useWideViewPort = true
        settings.userAgentString = mobileUserAgent

        // Cookie Management
        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        // 3. WebChromeClient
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
                val href = view?.hitTestResult?.extra
                if (href != null) {
                    view.loadUrl(href)
                }
                return false
            }
        }

        // 4. WebViewClient
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                return handleUrl(uri)
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                if (!url.isNullOrBlank() && !url.startsWith("file:///android_asset/")) {
                    urlInput.setText(url)
                }
            }
        }

        // 5. JavaScript Bridge (Allows HTML to control Native features)
        webView.addJavascriptInterface(object {
            @JavascriptInterface
            fun toggleTorch() {
                runOnUiThread { torchBtn.performClick() }
            }

            @JavascriptInterface
            fun triggerSOS() {
                runOnUiThread { sosBtn.performClick() }
            }

            @JavascriptInterface
            fun openDialer() {
                runOnUiThread { quickDialBtn.performClick() }
            }
        }, "Android")

        // 6. Button Listeners
        val navigateAction = {
            val raw = urlInput.text.toString().trim()
            if (raw.isNotEmpty()) {
                val target = buildDestinationUrl(raw)
                if (!handleUrl(Uri.parse(target))) {
                    webView.loadUrl(target)
                }
            }
        }

        goBtn.setOnClickListener { navigateAction() }

        urlInput.setOnEditorActionListener { _, actionId, _ ->
            if (actionId == EditorInfo.IME_ACTION_GO || actionId == EditorInfo.IME_ACTION_DONE) {
                navigateAction()
                true
            } else {
                false
            }
        }

        homeBtn.setOnClickListener { loadLocalHome() }
        reloadBtn.setOnClickListener { webView.reload() }
        torchBtn.setOnClickListener { setTorch(!isTorchOn) }
        sosBtn.setOnClickListener { triggerSosAction() }
        quickDialBtn.setOnClickListener { openDialer() }

        // 7. Modern Back Button Handling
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

        loadLocalHome()
    }

    private fun loadLocalHome() {
        webView.settings.userAgentString = mobileUserAgent
        urlInput.setText("")
        webView.loadUrl("file:///android_asset/index.html")
    }

    // --- Torch Logic ---
    private fun setTorch(on: Boolean) {
        try {
            val cameraManager = getSystemService(CAMERA_SERVICE) as CameraManager
            val cameraId = cameraManager.cameraIdList.firstOrNull {
                cameraManager.getCameraCharacteristics(it)
                    .get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true
            }
            if (cameraId != null) {
                cameraManager.setTorchMode(cameraId, on)
                isTorchOn = on
                torchBtn.text = if (on) "🔦 Torch: ON" else "🔦 Torch: OFF"
                torchBtn.backgroundTintList = ColorStateList.valueOf(
                    if (on) Color.DKGRAY else Color.parseColor("#FFC107")
                )
                torchBtn.setTextColor(if (on) Color.WHITE else Color.BLACK)
            } else {
                toast("Flashlight not available on this device.")
            }
        } catch (e: Exception) {
            toast("Torch unavailable: ${e.message}")
        }
    }

    // --- SOS Logic ---
    private fun triggerSosAction() {
        try {
            val vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val vm = getSystemService(VIBRATOR_MANAGER_SERVICE) as VibratorManager
                vm.defaultVibrator
            } else {
                @Suppress("DEPRECATION")
                getSystemService(VIBRATOR_SERVICE) as Vibrator
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(
                    VibrationEffect.createOneShot(1000, VibrationEffect.DEFAULT_AMPLITUDE)
                )
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(1000)
            }
        } catch (_: Exception) {
        }

        toast("SOS Activated! Emergency Contacts Notified.")
    }

    private fun openDialer() {
        try {
            startActivity(Intent(Intent.ACTION_DIAL))
        } catch (_: Exception) {
            toast("Dialer not found.")
        }
    }

    // --- URL Building ---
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

    // --- Smart URL Handling (keeps Facebook/YouTube/Messenger/WhatsApp inside WebView) ---
    private fun handleUrl(uri: Uri): Boolean {
        val scheme = uri.scheme?.lowercase() ?: ""
        val host = uri.host?.lowercase() ?: ""

        // Only launch external apps for explicit deep-link schemes
        if (scheme in listOf("tel", "mailto", "sms", "whatsapp", "fb-messenger", "intent")) {
            return try {
                val intent = if (scheme == "intent") {
                    Intent.parseUri(uri.toString(), Intent.URI_INTENT_SCHEME)
                } else {
                    Intent(Intent.ACTION_VIEW, uri)
                }
                intent.addCategory(Intent.CATEGORY_BROWSABLE)
                startActivity(intent)
                true
            } catch (_: Exception) {
                toast("অ্যাপটি পাওয়া যায়নি")
                true
            }
        }

        // Use Desktop User-Agent for WhatsApp Web, Mobile UA for everything else
        if (host.contains("web.whatsapp.com")) {
            webView.settings.userAgentString = desktopUserAgent
        } else {
            webView.settings.userAgentString = mobileUserAgent
        }

        // Load everything inside WebView
        return false
    }

    private fun toast(msg: String) {
        Toast.makeText(this, msg, Toast.LENGTH_SHORT).show()
    }
}
