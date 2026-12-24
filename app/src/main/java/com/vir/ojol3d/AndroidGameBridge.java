package com.vir.ojol3d;

import android.content.Context;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import android.widget.Toast;

import java.util.Locale;

/**
 * Native Java <-> Three.js JavaScript bridge for haptic feedback,
 * Indonesian Text-To-Speech (PT KAI / KAI Commuter & Ojol voice alerts),
 * and hardware performance detection.
 */
public class AndroidGameBridge {

    private final Context context;
    private final DeviceOptimizer optimizer;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private boolean voiceEnabled = true;

    public AndroidGameBridge(Context context) {
        this.context = context.getApplicationContext();
        this.optimizer = new DeviceOptimizer(this.context);
        initTts();
    }

    private void initTts() {
        try {
            tts = new TextToSpeech(context, status -> {
                if (status == TextToSpeech.SUCCESS && tts != null) {
                    int res = tts.setLanguage(new Locale("id", "ID"));
                    ttsReady = (res != TextToSpeech.LANG_MISSING_DATA && res != TextToSpeech.LANG_NOT_SUPPORTED);
                    tts.setSpeechRate(1.02f);
                    tts.setPitch(1.0f);
                }
            });
        } catch (Exception ignored) {
            ttsReady = false;
        }
    }

    @JavascriptInterface
    public String getDeviceProfile() {
        return optimizer.getPerformanceProfileJson();
    }

    @JavascriptInterface
    public void vibrate(int millis) {
        try {
            Vibrator vibrator = (Vibrator) context.getSystemService(Context.VIBRATOR_SERVICE);
            if (vibrator == null || !vibrator.hasVibrator()) return;
            int clamped = Math.max(10, Math.min(millis, 400));
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createOneShot(clamped, VibrationEffect.DEFAULT_AMPLITUDE));
            } else {
                //noinspection deprecation
                vibrator.vibrate(clamped);
            }
        } catch (Exception ignored) {
        }
    }

    @JavascriptInterface
    public void setVoiceEnabled(boolean enabled) {
        this.voiceEnabled = enabled;
        if (!enabled && tts != null) {
            try {
                tts.stop();
            } catch (Exception ignored) {
            }
        }
    }

    @JavascriptInterface
    public void speakIndonesian(String text) {
        if (!voiceEnabled || !ttsReady || tts == null || text == null || text.trim().isEmpty()) {
            return;
        }
        try {
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "ojol_tts_" + System.currentTimeMillis());
        } catch (Exception ignored) {
        }
    }

    @JavascriptInterface
    public void showToast(String message) {
        if (message == null) return;
        new Handler(Looper.getMainLooper()).post(() -> Toast.makeText(context, message, Toast.LENGTH_SHORT).show());
    }

    public void shutdown() {
        if (tts != null) {
            try {
                tts.stop();
                tts.shutdown();
            } catch (Exception ignored) {
            }
        }
    }
}
