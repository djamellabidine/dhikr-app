package com.dhikr.app;

import android.content.Intent;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(DhikrOverlayPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        dispatchOpenSection(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        dispatchOpenSection(intent);
    }

    private void dispatchOpenSection(Intent intent) {
        if (intent == null || getBridge() == null || getBridge().getWebView() == null) return;
        String section = intent.getStringExtra("openSection");
        if (section != null && (section.equals("morning") || section.equals("evening") || section.equals("sleep"))) {
            final String js = "window.__DHIKR_PENDING_SECTION__ = '" + section + "'; window.dispatchEvent(new CustomEvent('dhikr:openSection', { detail: '" + section + "' }));";
            getBridge().getWebView().post(() -> getBridge().getWebView().evaluateJavascript(js, null));
        }
    }
}
