package com.vir.ojol3d;

import android.app.ActivityManager;
import android.content.Context;
import android.os.Build;

import org.json.JSONObject;

/**
 * Evaluates Android device RAM and CPU cores to configure Ultra HD PBR rendering,
 * shadow resolution, reflection intensity, and crowd density smoothly.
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

            if (ramGb >= 5.5 && cores >= 8) {
                tier = "ultra";
                maxDpr = 2.0;
                shadows = true;
                shadowSize = 2048;
                pedestrianCount = 74;
                trafficCount = 34;
            } else if (ramGb >= 3.5 && cores >= 6) {
                tier = "high";
                maxDpr = 1.5;
                shadows = true;
                shadowSize = 1024;
                pedestrianCount = 56;
                trafficCount = 26;
            } else {
                tier = "lite";
                maxDpr = 1.1;
                shadows = false;
                shadowSize = 512;
                pedestrianCount = 38;
                trafficCount = 18;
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
            return "{\"tier\":\"ultra\",\"maxDpr\":1.75,\"shadows\":true,\"shadowSize\":2048,\"pedestrians\":64,\"traffic\":30}";
        }
    }
}
