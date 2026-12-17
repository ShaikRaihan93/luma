package com.luma.languages;

import com.getcapacitor.BridgeActivity;
import android.os.Bundle;
import android.webkit.WebSettings;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle state) {
        registerPlugin(LumaVoicePlugin.class);
        super.onCreate(state);
        if (BuildConfig.DEBUG && getBridge() != null) {
            // Local emulator API only. Release builds retain WebView's secure default.
            getBridge().getWebView().getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        }
    }
}
