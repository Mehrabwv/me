package io.github.mehrabwv.links;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ComponentName;
import android.content.ContentValues;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.nfc.NfcAdapter;
import android.nfc.cardemulation.CardEmulation;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.OutputStream;

/**
 * The app: your links page in a full-screen window, plus what a website can't do on its own:
 *  - NFC: while the app is open, another phone can tap this one to get your link (NfcTagService)
 *  - Brightness: showing a QR code turns the screen to full brightness and keeps it on
 *  - Save QR: saves the QR image to Photos
 * Your page talks to the app through window.AndroidApp (see app.js).
 */
public class MainActivity extends Activity {

    static final String SITE = "https://mehrabwv.github.io/me/";

    private WebView web;
    private SharedPreferences prefs;
    private NfcAdapter nfc;
    private boolean askedAboutNfc = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        prefs = getSharedPreferences("links", MODE_PRIVATE);
        nfc = NfcAdapter.getDefaultAdapter(this);
        NfcTagService.link = prefs.getString("pageLink", SITE);

        colorSystemBars();

        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);   // keeps "Remember me" working
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.startsWith(SITE)) return false; // your page stays in the app
                openOutside(request.getUrl());            // LinkedIn, GitHub, email... open their apps
                return true;
            }
        });

        if (savedInstanceState == null) web.loadUrl(SITE);
        else web.restoreState(savedInstanceState);
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    protected void onResume() {
        super.onResume();
        NfcTagService.sharing = true;
        if (nfc != null) {
            try {
                // While open, this app answers NFC taps before any other tag-emulating app
                CardEmulation.getInstance(nfc).setPreferredService(this, new ComponentName(this, NfcTagService.class));
            } catch (Exception ignored) { }
            if (!nfc.isEnabled() && !askedAboutNfc) {
                askedAboutNfc = true;
                new AlertDialog.Builder(this)
                        .setTitle("Turn on NFC?")
                        .setMessage("With NFC on, people can tap their phone on yours to open your links.")
                        .setPositiveButton("Open settings", (d, w) -> startActivity(new Intent(Settings.ACTION_NFC_SETTINGS)))
                        .setNegativeButton("Not now", null)
                        .show();
            }
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        NfcTagService.sharing = false; // stop answering taps when the app isn't on screen
        if (nfc != null) {
            try { CardEmulation.getInstance(nfc).unsetPreferredService(this); } catch (Exception ignored) { }
        }
        setQrMode(false);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        colorSystemBars(); // light/dark mode switched
    }

    /** Status and navigation bars match the page: light grey, or dark graphite in dark mode. */
    private void colorSystemBars() {
        boolean dark = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                == Configuration.UI_MODE_NIGHT_YES;
        int bg = dark ? Color.parseColor("#16181C") : Color.parseColor("#F4F5F7");
        getWindow().setStatusBarColor(bg);
        getWindow().setNavigationBarColor(bg);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                c.setSystemBarsAppearance(dark ? 0 : light, light);
            }
        } else {
            View decor = getWindow().getDecorView();
            int flags = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            decor.setSystemUiVisibility(dark ? 0 : flags);
        }
    }

    /** QR showing: full brightness and screen stays on. QR closed: back to your settings. */
    private void setQrMode(boolean on) {
        WindowManager.LayoutParams lp = getWindow().getAttributes();
        lp.screenBrightness = on ? 1f : WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE;
        getWindow().setAttributes(lp);
        if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    private void openOutside(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (Exception e) {
            Toast.makeText(this, "No app can open this link", Toast.LENGTH_SHORT).show();
        }
    }

    /** Called from your page's JavaScript as window.AndroidApp.*  */
    private class Bridge {

        /** The page's own share link (includes the unlock code). Used for NFC taps. */
        @JavascriptInterface
        public void setPageLink(String url) {
            if (url == null || !url.startsWith(SITE)) return;
            prefs.edit().putString("pageLink", url).apply();
            NfcTagService.link = url;
        }

        /** A QR sheet opened (with its link) or closed. */
        @JavascriptInterface
        public void qrShown(boolean shown, String url) {
            if (shown && url != null && !url.isEmpty()) NfcTagService.link = url;
            else NfcTagService.link = prefs.getString("pageLink", SITE);
            runOnUiThread(() -> setQrMode(shown));
        }

        /** True when tapping phones can work right now. */
        @JavascriptInterface
        public boolean nfcReady() {
            return nfc != null && nfc.isEnabled();
        }

        /** Saves a QR image (a data:image/png;base64,... link) to Photos. */
        @JavascriptInterface
        public void saveImage(String dataUrl, String fileName) {
            try {
                String b64 = dataUrl.substring(dataUrl.indexOf(',') + 1);
                byte[] png = Base64.decode(b64, Base64.DEFAULT);
                ContentValues v = new ContentValues();
                v.put(MediaStore.Images.Media.DISPLAY_NAME, fileName == null ? "qr.png" : fileName);
                v.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
                v.put(MediaStore.Images.Media.RELATIVE_PATH, "Pictures/Mehrab");
                Uri uri = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                if (uri == null) throw new Exception("no media store");
                try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                    out.write(png);
                }
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Saved to Photos", Toast.LENGTH_SHORT).show());
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this, "Couldn't save the QR", Toast.LENGTH_SHORT).show());
            }
        }
    }
}
