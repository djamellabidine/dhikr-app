package com.dhikr.app;

import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    public static volatile String pendingOpenSection = null;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(DhikrOverlayPlugin.class);
        super.onCreate(savedInstanceState);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), true);
        getWindow().setStatusBarColor(Color.parseColor("#0E3B33"));
        getWindow().setNavigationBarColor(Color.parseColor("#FAF9F6"));
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(false);
            controller.setAppearanceLightNavigationBars(true);
        }

        View content = findViewById(android.R.id.content);
        if (content != null) {
            ViewCompat.setOnApplyWindowInsetsListener(content, (v, insets) -> {
                Insets bars = insets.getInsets(
                    WindowInsetsCompat.Type.systemBars()
                        | WindowInsetsCompat.Type.displayCutout()
                        | WindowInsetsCompat.Type.ime()
                );
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(content);
        }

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
