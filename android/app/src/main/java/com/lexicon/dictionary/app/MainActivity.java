package com.lexicon.dictionary.app;

import android.app.SearchManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;          // Added for OVER_SCROLL_NEVER property
import android.webkit.JavascriptInterface;
import android.webkit.WebView;      // Added to target the web view container
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import com.getcapacitor.BridgeActivity;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static final String ACTION_COLOR_DICT_SEARCH = "colordict.intent.action.SEARCH";
    private static final String ACTION_COLOR_DICT_SEARCH_ALT = "com.socialnmobile.colordict.intent.action.SEARCH";
    private static final String ACTION_FORA_LOOKUP = "com.ngc.fora.action.LOOKUP";
    private String pendingLookupWord;

    private class LexiconNativeBridge {
        @JavascriptInterface
        public void openExternalSearch(String query) {
            if (query == null || query.trim().isEmpty()) {
                return;
            }

            Intent intent = new Intent(Intent.ACTION_WEB_SEARCH);
            intent.putExtra(SearchManager.QUERY, query);
            try {
                startActivity(intent);
            } catch (ActivityNotFoundException ignored) {
                // No configured web-search provider is available.
            }
        }

        @JavascriptInterface
        public String consumePendingLookup() {
            String word = pendingLookupWord;
            pendingLookupWord = null;
            return word == null ? "" : word;
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        
        // Enable edge-to-edge: draws content behind status bar & navigation bar
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);

        // Completely disable the native over-scroll/stretching effect
        // this.getBridge().getWebView().setOverScrollMode(View.OVER_SCROLL_NEVER);

        getBridge().getWebView().addJavascriptInterface(new LexiconNativeBridge(), "LexiconNative");
        handleLookupIntent(getIntent(), false);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() == null || getBridge().getWebView() == null) {
                    return;
                }

                WebView webView = getBridge().getWebView();
                webView.post(() -> webView.evaluateJavascript(
                    "window.dispatchEvent(new CustomEvent('lexicon:nativeback'))",
                    null
                ));
            }
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleLookupIntent(intent, true);
    }

    private void handleLookupIntent(Intent intent, boolean notifyWebView) {
        String word = extractLookupWord(intent);
        if (word == null || word.isEmpty()) {
            return;
        }

        pendingLookupWord = word;
        if (notifyWebView) {
            dispatchLookupWord(word);
        }
    }

    private String extractLookupWord(Intent intent) {
        if (intent == null) {
            return null;
        }

        String action = intent.getAction();
        if (Intent.ACTION_PROCESS_TEXT.equals(action)) {
            String word = normalizeLookupWord(intent.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT));
            if (word != null) return word;
        }

        if (Intent.ACTION_SEND.equals(action)) {
            String word = normalizeLookupWord(intent.getCharSequenceExtra(Intent.EXTRA_TEXT));
            if (word != null) return word;
        }

        if (Intent.ACTION_SEARCH.equals(action)) {
            String word = normalizeLookupWord(intent.getStringExtra(SearchManager.QUERY));
            if (word != null) return word;
        }

        if (
            ACTION_COLOR_DICT_SEARCH.equals(action) ||
            ACTION_COLOR_DICT_SEARCH_ALT.equals(action) ||
            ACTION_FORA_LOOKUP.equals(action)
        ) {
            String word = firstExtra(intent, "EXTRA_QUERY", "HEADWORD", "query", "word", Intent.EXTRA_TEXT);
            if (word != null) return word;
        }

        String word = firstExtra(intent, SearchManager.QUERY, "EXTRA_QUERY", "HEADWORD", "query", "word", Intent.EXTRA_TEXT);
        if (word != null) return word;

        Uri data = intent.getData();
        if (data == null) {
            return null;
        }

        word = normalizeLookupWord(data.getQueryParameter("word"));
        if (word != null) return word;

        word = normalizeLookupWord(data.getQueryParameter("q"));
        if (word != null) return word;

        word = normalizeLookupWord(data.getQueryParameter("query"));
        if (word != null) return word;

        return normalizeLookupWord(data.getLastPathSegment());
    }

    private String firstExtra(Intent intent, String... keys) {
        Bundle extras = intent.getExtras();
        if (extras == null) {
            return null;
        }

        for (String key : keys) {
            Object value = extras.get(key);
            String word = normalizeLookupWord(value instanceof CharSequence ? (CharSequence) value : null);
            if (word != null) {
                return word;
            }
        }
        return null;
    }

    private String normalizeLookupWord(CharSequence value) {
        if (value == null) {
            return null;
        }

        String word = value.toString()
            .replace('\n', ' ')
            .replace('\r', ' ')
            .trim();

        if (word.isEmpty()) {
            return null;
        }

        if (word.length() > 160) {
            word = word.substring(0, 160).trim();
        }

        return word;
    }

    private void dispatchLookupWord(String word) {
        if (getBridge() == null || getBridge().getWebView() == null) {
            return;
        }

        WebView webView = getBridge().getWebView();
        String quotedWord = JSONObject.quote(word);
        webView.post(() -> webView.evaluateJavascript(
            "window.dispatchEvent(new CustomEvent('lexicon:lookup', { detail: { word: " + quotedWord + " } }))",
            null
        ));
    }
}
