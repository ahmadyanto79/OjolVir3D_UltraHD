package com.vir.ojol3d;

import android.app.ActivityManager;
import android.content.Context;
import android.os.Build;

import org.json.JSONObject;

/**
 * Evaluates Android device RAM and CPU cores to configure Ultra HD Max PBR rendering,
 * shadow resolution, reflection intensity, and realistic living crowd density smoothly.
 */
public class DeviceOptimizer {

    private final Context context;

    public DeviceOptimizer(Context context) {
        this.context = context.getApplicationContext();
    }

    public String getPerformanceProfileJson() {
        try {
            ActivityManager am = (ActivityManager) context.getSystemService(Context.ACTIVITY_SERVICE);
            ActivityManager.MemoryInfo memInfo = new ActivityManager.MemoryInfo();
            double ramGb = 6.0;
            if (am != null) {
                am.getMemoryInfo(memInfo);
                ramGb = memInfo.totalMem / (1024.0 * 1024.0 * 1024.0);
            }

            int cores = Runtime.getRuntime().availableProcessors();
            String tier;
            double maxDpr;
            boolean shadows;
            int shadowSize;
            int pedestrianCount;
            int trafficCount;

            if (ramGb >= 7.5 && cores >= 8) {
                tier = "ultrahd";
                maxDpr = 2.0;
                shadows = true;
                shadowSize = 2048;
                pedestrianCount = 72;
                trafficCount = 34;
            } else if (ramGb >= 5.5 && cores >= 8) {
                tier = "ultra";
                maxDpr = 1.75;
                shadows = true;
                shadowSize = 1536;
                pedestrianCount = 60;
                trafficCount = 28;
            } else if (ramGb >= 3.5 && cores >= 6) {
                tier = "high";
                maxDpr = 1.35;
                shadows = true;
                shadowSize = 1024;
                pedestrianCount = 46;
                trafficCount = 22;
            } else {
                tier = "lite";
                maxDpr = 0.95;
                shadows = false;
                shadowSize = 512;
                pedestrianCount = 32;
                trafficCount = 16;
            }

            JSONObject json = new JSONObject();
            json.put("tier", tier);
            json.put("maxDpr", maxDpr);
            json.put("shadows", shadows);
            json.put("shadowSize", shadowSize);
            json.put("pedestrians", pedestrianCount);
            json.put("traffic", trafficCount);
            json.put("ramGb", Math.round(ramGb * 10.0) / 10.0);
            json.put("cores", cores);
            json.put("model", Build.MODEL != null ? Build.MODEL : "Android");
            return json.toString();
        } catch (Exception e) {
            return "{\"tier\":\"ultra\",\"maxDpr\":1.75,\"shadows\":true,\"shadowSize\":1536,\"pedestrians\":56,\"traffic\":26}";
        }
    }
}
