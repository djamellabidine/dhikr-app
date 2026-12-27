package com.dhikr.app;

import android.content.Intent;
import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    public static volatile String pendingOpenSection = null;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(DhikrOverlayPlugin.class);
        super.onCreate(savedInstanceState);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), true);
        captureAndDispatchOpenSection(getIntent());

        // Intercept hardware / gesture back button at Activity level so predictive back never exits early
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() != null && getBridge().getWebView() != null) {
                    getBridge().getWebView().post(() ->
                        getBridge().getWebView().evaluateJavascript(
                            "window.dispatchEvent(new CustomEvent('dhikr:hardwareBack'));",
                            null
                        )
                    );
                }
            }
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        captureAndDispatchOpenSection(intent);
    }

    private void captureAndDispatchOpenSection(Intent intent) {
        if (intent == null) return;
        String section = intent.getStringExtra("openSection");
        if (section != null && (section.equals("morning") || section.equals("evening") || section.equals("sleep"))) {
            pendingOpenSection = section;
            intent.removeExtra("openSection");
            if (getBridge() != null && getBridge().getWebView() != null) {
                final String js = "window.__DHIKR_PENDING_SECTION__ = '" + section + "'; window.dispatchEvent(new CustomEvent('dhikr:openSection', { detail: '" + section + "' }));";
                getBridge().getWebView().post(() -> getBridge().getWebView().evaluateJavascript(js, null));
            }
        }
    }
}
