package com.apk.heckking;

import android.app.DownloadManager;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.URLUtil;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.Toast;

import com.getcapacitor.BridgeActivity;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

public class MainActivity extends BridgeActivity {
    private boolean webViewConfigured = false;
    private String pendingBridgeToken = null;

    private class AndroidAuthBridge {
        @JavascriptInterface
        public void openExternalBrowser(String url) {
            if (url == null) return;
            String trimmed = url.trim();
            if (!(trimmed.startsWith("https://") || trimmed.startsWith("http://"))) return;
            runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(trimmed));
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(intent);
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Tidak dapat membuka Chrome.", Toast.LENGTH_SHORT).show();
                }
            });
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        captureAuthIntent(getIntent());
    }

    @Override
    public void onStart() {
        super.onStart();
        configureWebViewIfNeeded();
        flushPendingBridgeToken();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        captureAuthIntent(intent);
        flushPendingBridgeToken();
    }

    private void captureAuthIntent(Intent intent) {
        if (intent == null) return;
        Uri data = intent.getData();
        if (data == null) return;
        if ("com.apk.heckking".equalsIgnoreCase(data.getScheme()) && "auth".equalsIgnoreCase(data.getHost())) {
            String token = data.getQueryParameter("token");
            if (token != null && !token.trim().isEmpty()) {
                pendingBridgeToken = token.trim();
            }
        }
    }

    private void flushPendingBridgeToken() {
        if (pendingBridgeToken == null || getBridge() == null) return;
        WebView webView = getBridge().getWebView();
        if (webView == null) return;

        final String token = pendingBridgeToken;
        pendingBridgeToken = null;
        final String escapedJson = JSONObject.quote(token);
        webView.postDelayed(() -> {
            String js = "window.dispatchEvent(new CustomEvent('aridop-apk-auth',{detail:" + escapedJson + "}));";
            webView.evaluateJavascript(js, null);
        }, 450);
    }

    private void configureWebViewIfNeeded() {
        if (webViewConfigured || getBridge() == null) return;
        WebView webView = getBridge().getWebView();
        if (webView == null) return;
        webViewConfigured = true;

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);

        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        cookieManager.setAcceptThirdPartyCookies(webView, true);
        webView.addJavascriptInterface(new AndroidAuthBridge(), "AndroidBridge");

        webView.setDownloadListener((url, userAgent, contentDisposition, mimetype, contentLength) -> {
            if (url == null || url.isEmpty()) return;
            if (url.startsWith("data:")) {
                saveDataUriToDownloads(url, contentDisposition, mimetype);
                return;
            }
            if (url.startsWith("http://") || url.startsWith("https://")) {
                try {
                    String filename = URLUtil.guessFileName(url, contentDisposition, mimetype);
                    DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
                    request.setMimeType(mimetype);
                    String cookies = CookieManager.getInstance().getCookie(url);
                    if (cookies != null) request.addRequestHeader("cookie", cookies);
                    request.addRequestHeader("User-Agent", userAgent);
                    request.setTitle(filename);
                    request.setDescription("Mengunduh " + filename);
                    request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                    request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, filename);
                    DownloadManager dm = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
                    if (dm != null) {
                        dm.enqueue(request);
                        Toast.makeText(this, "Mengunduh " + filename + "...", Toast.LENGTH_SHORT).show();
                    }
                } catch (Exception e) {
                    Toast.makeText(this, "Gagal mengunduh file.", Toast.LENGTH_SHORT).show();
                }
            }
        });
    }

    private void saveDataUriToDownloads(String dataUri, String contentDisposition, String fallbackMime) {
        try {
            int commaIdx = dataUri.indexOf(',');
            if (commaIdx < 0) return;
            String header = dataUri.substring(5, commaIdx);
            String payload = dataUri.substring(commaIdx + 1);
            boolean isBase64 = header.contains(";base64");
            String mime = header.split(";")[0];
            if (mime.isEmpty()) mime = (fallbackMime != null && !fallbackMime.isEmpty()) ? fallbackMime : "application/octet-stream";

            byte[] bytes = isBase64
                ? Base64.decode(payload, Base64.DEFAULT)
                : Uri.decode(payload).getBytes("UTF-8");

            String filename = URLUtil.guessFileName("download", contentDisposition, mime);
            if ("download.bin".equals(filename) && mime.contains("json")) {
                filename = "web-aridop-export.json";
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.Downloads.DISPLAY_NAME, filename);
                values.put(MediaStore.Downloads.MIME_TYPE, mime);
                values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri outUri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (outUri != null) {
                    try (OutputStream os = getContentResolver().openOutputStream(outUri)) {
                        if (os != null) os.write(bytes);
                    }
                }
            } else {
                File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                if (!dir.exists()) dir.mkdirs();
                File outFile = new File(dir, filename);
                try (FileOutputStream fos = new FileOutputStream(outFile)) {
                    fos.write(bytes);
                }
            }
            Toast.makeText(this, "Tersimpan di Downloads: " + filename, Toast.LENGTH_SHORT).show();
        } catch (Exception e) {
            Toast.makeText(this, "Gagal menyimpan berkas ke Downloads.", Toast.LENGTH_SHORT).show();
        }
    }
}
