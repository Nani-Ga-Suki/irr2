package com.lexicon.dictionary.app;

import android.os.Bundle;
import android.view.View;          // Added for OVER_SCROLL_NEVER property
import android.webkit.WebView;      // Added to target the web view container
import androidx.core.view.WindowCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        
        // Enable edge-to-edge: draws content behind status bar & navigation bar
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);

        // Completely disable the native over-scroll/stretching effect
        // this.getBridge().getWebView().setOverScrollMode(View.OVER_SCROLL_NEVER);
    }
}