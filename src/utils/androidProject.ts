export interface AndroidAuditFix {
  id: string;
  severity: 'Required' | 'Recommended';
  file: string;
  issue: string;
  resolution: string;
}

export interface AndroidFileItem {
  id: string;
  filename: string;
  targetPath: string;
  status: 'Missing in upload' | 'Updated fix' | 'Ready to copy';
  description: string;
  content: string;
}

export const LIVE_ALOSH_WEB_URL =
  'https://ais-pre-m47qtitry4uvhop5ybp5l3-1033900347893.asia-northeast1.run.app';

export const ANDROID_PROJECT_TREE = `AloshWeb/
├── .github/workflows/
│   └── build-apk.yml       ← builds APK free on GitHub (works from mobile!)
├── build.gradle.kts
├── settings.gradle.kts
├── gradle.properties
└── app/
    ├── build.gradle.kts    ← add from kit
    └── src/main/
        ├── AndroidManifest.xml (hardened)
        ├── java/com/alosh132/web132/
        │   └── MainActivity.kt (updated)
        └── res/
            ├── layout/
            │   └── activity_main.xml (updated)
            └── values/
                ├── strings.xml
                └── themes.xml`;

export const ANDROID_AUDIT_FIXES: AndroidAuditFix[] = [
  {
    id: 'mobile-github-apk',
    severity: 'Recommended',
    file: '.github/workflows/build-apk.yml',
    issue: 'Building an APK on Android Studio requires a PC, which is hard when working from a mobile phone.',
    resolution: 'Added a ready GitHub Actions workflow using JDK 17 + Gradle 8.7 that builds and uploads AloshWeb-APK automatically in the cloud (no PC or gradlew binary needed).',
  },
  {
    id: 'stay-inside-webview',
    severity: 'Required',
    file: 'MainActivity.kt',
    issue: 'On web browsers, Facebook, Messenger, WhatsApp, YouTube, Instagram & Google block iframe embedding. And on Android, intent:// or target="_blank" redirects push users out to Chrome or external apps.',
    resolution: 'handleUrl() and onCreateWindow() keep all HTTP/HTTPS, intent:// fallbacks, fb://, fb-messenger://, whatsapp://, and youtube:// redirects strictly inside Alosh Web’s WebView (only tel:, mailto:, and sms: leave the app).',
  },
  {
    id: 'live-webapp-home',
    severity: 'Required',
    file: 'MainActivity.kt',
    issue: 'The old Android project loaded a plain white local index.html instead of your real Alosh Web app with login, encrypted Personal Vault, bookmarks, and original logos.',
    resolution: 'Now loads your live Alosh Web URL directly with AloshWebAndroid/1.0 in the User-Agent so Alosh Web automatically opens Facebook, Messenger, WhatsApp & YouTube right inside the WebView.',
  },
  {
    id: 'manifest-hardening',
    severity: 'Recommended',
    file: 'AndroidManifest.xml',
    issue: 'The old manifest allowed insecure HTTP traffic (usesCleartextTraffic="true") and requested unused Camera/Vibrate permissions.',
    resolution: 'Set usesCleartextTraffic="false" (HTTPS-only) and removed Camera/Vibrate permissions so users get a cleaner, safer app.',
  },
  {
    id: 'clean-toolbar',
    severity: 'Required',
    file: 'activity_main.xml & MainActivity.kt',
    issue: 'The old Torch, SOS, and Dial buttons were still in the Android toolbar.',
    resolution: 'Removed Torch, SOS, and Dial — leaving only Home, URL/Search Bar, Go, Reload, and the Mobile/Desktop toggle for clean browsing.',
  },
  {
    id: 'missing-app-gradle',
    severity: 'Required',
    file: 'app/build.gradle.kts',
    issue: 'Module-level Gradle file was not included in your uploaded files, so Gradle cannot sync or build the APK.',
    resolution: 'Added app/build.gradle.kts with namespace com.alosh132.web132, compileSdk 34, minSdk 24, and AppCompat + Material 3.',
  },
];

export const GITHUB_BUILD_APK_YML = `name: Build Alosh Web APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Set up Gradle 8.7
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.7'

      - name: Build Debug APK
        run: gradle assembleDebug --no-daemon

      - name: Upload Alosh Web APK
        uses: actions/upload-artifact@v4
        with:
          name: AloshWeb-APK
          path: app/build/outputs/apk/debug/app-debug.apk
          retention-days: 30
`;

export const ROOT_BUILD_GRADLE_KTS = `plugins {
    id("com.android.application") version "8.5.2" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
}
`;

export const SETTINGS_GRADLE_KTS = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "AloshWeb"
include(":app")
`;

export const GRADLE_PROPERTIES = `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`;

export const HARDENED_MANIFEST_XML = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <queries>
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <data android:scheme="tel" />
        </intent>
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <data android:scheme="mailto" />
        </intent>
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <data android:scheme="sms" />
        </intent>
    </queries>

    <application
        android:allowBackup="false"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:usesCleartextTraffic="false"
        android:theme="@style/Theme.AloshWeb">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:configChanges="orientation|screenSize|keyboardHidden">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`;

export const STRINGS_XML = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">Alosh Web</string>
</resources>
`;

export const THEMES_XML = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.AloshWeb" parent="Theme.Material3.DayNight.NoActionBar" />
</resources>
`;

export const APP_BUILD_GRADLE_KTS = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.alosh132.web132"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.alosh132.web132"
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.activity:activity-ktx:1.9.1")
}
`;

export const FIXED_MAIN_ACTIVITY_KT = `package com.alosh132.web132

import android.annotation.SuppressLint
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Bitmap
import android.graphics.Color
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
    private lateinit var desktopModeBtn: Button
    private var isDesktopMode = false
    private var manualDesktopOverride = false

    // Live Alosh Web start page (loads your #55b9f3 Soft-UI app, auth, bookmarks & Personal Vault)
    private val homeUrl = "${LIVE_ALOSH_WEB_URL}"

    // AloshWebAndroid/1.0 tells the web app it is running inside this APK so social sites open in-app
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
        val goBtn: Button = findViewById(R.id.goBtn)
        val homeBtn: Button = findViewById(R.id.homeBtn)
        val reloadBtn: Button = findViewById(R.id.reloadBtn)
        desktopModeBtn = findViewById(R.id.desktopModeBtn)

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
                // Keep all target="_blank" and window.open() links strictly inside Alosh Web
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

        goBtn.setOnClickListener { navigateAction() }
        urlInput.setOnEditorActionListener { _, actionId, _ ->
            if (actionId == EditorInfo.IME_ACTION_GO || actionId == EditorInfo.IME_ACTION_DONE) {
                navigateAction()
                true
            } else {
                false
            }
        }

        homeBtn.setOnClickListener { loadHome() }
        reloadBtn.setOnClickListener { webView.reload() }
        desktopModeBtn.setOnClickListener {
            manualDesktopOverride = !isDesktopMode
            val nextDesktop = !isDesktopMode
            val currentUrl = webView.url
            val isRemotePage = !currentUrl.isNullOrBlank() && !currentUrl.startsWith(homeUrl)
            applyUserAgent(desktop = nextDesktop, reload = isRemotePage)
            toast(if (nextDesktop) "Desktop Mode: ON" else "Mobile Mode: ON")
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
        desktopModeBtn.text = if (desktop) "Desktop" else "Mobile"
        desktopModeBtn.backgroundTintList = ColorStateList.valueOf(
            if (desktop) Color.parseColor("#082947") else Color.parseColor("#55B9F3")
        )
        desktopModeBtn.setTextColor(
            if (desktop) Color.WHITE else Color.parseColor("#06223B")
        )
        if (reload) {
            webView.reload()
        }
    }

    private fun buildDestinationUrl(input: String): String {
        val isUrl = input.startsWith("http://", true) ||
            input.startsWith("https://", true) ||
            Regex("""^([\\w-]+\\.)+[a-z]{2,}(:\\d+)?(/.*)?$""", RegexOption.IGNORE_CASE).matches(input)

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

        // Only open system apps for phone calls, email, and SMS
        if (scheme in listOf("tel", "mailto", "sms")) {
            return try {
                startActivity(Intent(Intent.ACTION_VIEW, uri))
                true
            } catch (_: Exception) {
                toast("অ্যাপটি পাওয়া যায়নি")
                true
            }
        }

        // Keep intent:// redirects inside Alosh Web using browser_fallback_url
        if (scheme == "intent") {
            return try {
                val parsed = Intent.parseUri(uri.toString(), Intent.URI_INTENT_SCHEME)
                val fallback = parsed.getStringExtra("browser_fallback_url")
                if (!fallback.isNullOrBlank() && (fallback.startsWith("http://") || fallback.startsWith("https://"))) {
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

        // Keep Facebook, Messenger, WhatsApp & YouTube strictly inside Alosh Web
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

        // Block any unknown non-http scheme from escaping to external browsers
        if (scheme !in listOf("http", "https", "about", "data", "blob")) {
            return true
        }

        // Auto Desktop UA for WhatsApp Web and Messenger so full chat & QR login work inside APK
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
`;

export const FIXED_ACTIVITY_MAIN_XML = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:orientation="vertical"
    android:background="#55B9F3">

    <!-- Clean Top Navigation Bar (Torch/SOS/Dial removed) -->
    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:orientation="horizontal"
        android:padding="8dp"
        android:background="#55B9F3"
        android:gravity="center_vertical">

        <Button
            android:id="@+id/homeBtn"
            android:layout_width="wrap_content"
            android:layout_height="44dp"
            android:text="Home"
            android:textSize="11sp"
            android:minWidth="56dp"
            android:paddingHorizontal="8dp"
            android:backgroundTint="#082947"
            android:textColor="#FFFFFF" />

        <EditText
            android:id="@+id/urlInput"
            android:layout_width="0dp"
            android:layout_height="44dp"
            android:layout_weight="1"
            android:layout_marginStart="6dp"
            android:layout_marginEnd="6dp"
            android:hint="Search or URL..."
            android:inputType="textUri"
            android:imeOptions="actionGo"
            android:singleLine="true"
            android:paddingHorizontal="12dp"
            android:background="#EEF8FF"
            android:textColor="#06223B"
            android:textColorHint="#456E8F" />

        <Button
            android:id="@+id/goBtn"
            android:layout_width="wrap_content"
            android:layout_height="44dp"
            android:text="Go"
            android:minWidth="50dp"
            android:backgroundTint="#082947"
            android:textColor="#FFFFFF" />

        <Button
            android:id="@+id/reloadBtn"
            android:layout_width="wrap_content"
            android:layout_height="44dp"
            android:text="↻"
            android:minWidth="42dp"
            android:layout_marginStart="4dp"
            android:backgroundTint="#0C3B61"
            android:textColor="#FFFFFF" />

        <Button
            android:id="@+id/desktopModeBtn"
            android:layout_width="wrap_content"
            android:layout_height="44dp"
            android:text="Mobile"
            android:textSize="10sp"
            android:minWidth="56dp"
            android:paddingHorizontal="6dp"
            android:layout_marginStart="4dp"
            android:backgroundTint="#55B9F3"
            android:textColor="#06223B" />
    </LinearLayout>

    <!-- Progress Bar -->
    <ProgressBar
        android:id="@+id/progressBar"
        style="?android:attr/progressBarStyleHorizontal"
        android:layout_width="match_parent"
        android:layout_height="3dp"
        android:max="100"
        android:visibility="gone" />

    <!-- Main WebView (opens Facebook, Messenger, WhatsApp, YouTube inside Alosh Web) -->
    <WebView
        android:id="@+id/webView"
        android:layout_width="match_parent"
        android:layout_height="0dp"
        android:layout_weight="1" />
</LinearLayout>
`;

export const ANDROID_KIT_FILES: AndroidFileItem[] = [
  {
    id: 'github-build-apk-yml',
    filename: 'build-apk.yml',
    targetPath: '.github/workflows/build-apk.yml',
    status: 'Ready to copy',
    description: 'Builds AloshWeb-APK automatically on GitHub cloud servers so you can generate the APK right from your phone (no PC needed).',
    content: GITHUB_BUILD_APK_YML,
  },
  {
    id: 'fixed-main-activity',
    filename: 'MainActivity.kt',
    targetPath: 'app/src/main/java/com/alosh132/web132/MainActivity.kt',
    status: 'Updated fix',
    description: 'Loads your live Alosh Web app, removes Torch/SOS/Dial, tags UA with AloshWebAndroid/1.0, and keeps Facebook, Messenger, WhatsApp & YouTube inside WebView.',
    content: FIXED_MAIN_ACTIVITY_KT,
  },
  {
    id: 'fixed-activity-main-xml',
    filename: 'activity_main.xml',
    targetPath: 'app/src/main/res/layout/activity_main.xml',
    status: 'Updated fix',
    description: 'Sky-blue #55b9f3 toolbar with Home, URL/Search, Go, Reload, and Mobile/Desktop toggle.',
    content: FIXED_ACTIVITY_MAIN_XML,
  },
  {
    id: 'hardened-manifest',
    filename: 'AndroidManifest.xml',
    targetPath: 'app/src/main/AndroidManifest.xml',
    status: 'Updated fix',
    description: 'HTTPS-only security (usesCleartextTraffic=false) with minimal permissions (no unused Camera/Vibrate).',
    content: HARDENED_MANIFEST_XML,
  },
  {
    id: 'app-build-gradle',
    filename: 'app/build.gradle.kts',
    targetPath: 'app/build.gradle.kts',
    status: 'Missing in upload',
    description: 'Required Android app module Gradle configuration for com.alosh132.web132 (API 24–34).',
    content: APP_BUILD_GRADLE_KTS,
  },
  {
    id: 'root-build-gradle',
    filename: 'build.gradle.kts',
    targetPath: 'build.gradle.kts',
    status: 'Ready to copy',
    description: 'Root Gradle plugin versions (AGP 8.5.2 & Kotlin 1.9.24).',
    content: ROOT_BUILD_GRADLE_KTS,
  },
  {
    id: 'settings-gradle',
    filename: 'settings.gradle.kts',
    targetPath: 'settings.gradle.kts',
    status: 'Ready to copy',
    description: 'Project repositories and :app module include.',
    content: SETTINGS_GRADLE_KTS,
  },
  {
    id: 'gradle-properties',
    filename: 'gradle.properties',
    targetPath: 'gradle.properties',
    status: 'Ready to copy',
    description: 'Memory and AndroidX settings.',
    content: GRADLE_PROPERTIES,
  },
  {
    id: 'strings-xml',
    filename: 'strings.xml',
    targetPath: 'app/src/main/res/values/strings.xml',
    status: 'Ready to copy',
    description: 'App display name ("Alosh Web").',
    content: STRINGS_XML,
  },
  {
    id: 'themes-xml',
    filename: 'themes.xml',
    targetPath: 'app/src/main/res/values/themes.xml',
    status: 'Ready to copy',
    description: 'Material 3 NoActionBar theme.',
    content: THEMES_XML,
  },
];
