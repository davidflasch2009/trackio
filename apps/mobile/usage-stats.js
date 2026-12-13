const fs = require("node:fs");
const path = require("node:path");
const {
  withAndroidManifest,
  withDangerousMod,
  withMainApplication,
} = require("expo/config-plugins");

const moduleSource = (pkg) => `package ${pkg}

import android.Manifest
import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Process
import android.provider.Settings
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class TrackioUsageStatsModule(private val ctx: ReactApplicationContext) :
  ReactContextBaseJavaModule(ctx) {

  override fun getName(): String = "TrackioUsageStats"

  private fun isGranted(): Boolean {
    val appOps = ctx.getSystemService(Context.APP_OPS_SERVICE) as? AppOpsManager ?: return false
    val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      appOps.unsafeCheckOpNoThrow(
        AppOpsManager.OPSTR_GET_USAGE_STATS,
        Process.myUid(),
        ctx.packageName,
      )
    } else {
      @Suppress("DEPRECATION")
      appOps.checkOpNoThrow(
        AppOpsManager.OPSTR_GET_USAGE_STATS,
        Process.myUid(),
        ctx.packageName,
      )
    }
    return if (mode == AppOpsManager.MODE_DEFAULT) {
      ctx.checkCallingOrSelfPermission(Manifest.permission.PACKAGE_USAGE_STATS) ==
        PackageManager.PERMISSION_GRANTED
    } else {
      mode == AppOpsManager.MODE_ALLOWED
    }
  }

  @ReactMethod
  fun hasPermission(promise: Promise) {
    promise.resolve(isGranted())
  }

  @ReactMethod
  fun openSettings() {
    val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    ctx.startActivity(intent)
  }

  @ReactMethod
  fun getDailyMinutes(startMs: Double, endMs: Double, promise: Promise) {
    if (!isGranted()) {
      promise.resolve(null)
      return
    }
    val start = startMs.toLong()
    val end = endMs.toLong()
    if (end <= start) {
      promise.resolve(0)
      return
    }
    val manager =
      ctx.getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager
    if (manager == null) {
      promise.resolve(null)
      return
    }
    val events = manager.queryEvents(start, end)
    val event = UsageEvents.Event()
    val active = HashMap<String, Long>()
    var totalMs = 0L

    fun closeAll(at: Long) {
      for ((_, startedAt) in active) {
        if (at > startedAt) totalMs += at - startedAt
      }
      active.clear()
    }

    while (events.hasNextEvent()) {
      events.getNextEvent(event)
      val pkgName = event.packageName ?: continue
      val ts = event.timeStamp
      when (event.eventType) {
        UsageEvents.Event.ACTIVITY_RESUMED,
        @Suppress("DEPRECATION") UsageEvents.Event.MOVE_TO_FOREGROUND -> {
          active[pkgName] = ts
        }
        UsageEvents.Event.ACTIVITY_PAUSED,
        UsageEvents.Event.ACTIVITY_STOPPED,
        @Suppress("DEPRECATION") UsageEvents.Event.MOVE_TO_BACKGROUND -> {
          val startedAt = active.remove(pkgName)
          if (startedAt != null && ts > startedAt) totalMs += ts - startedAt
        }
        UsageEvents.Event.SCREEN_NON_INTERACTIVE,
        UsageEvents.Event.KEYGUARD_SHOWN -> {
          closeAll(ts)
        }
      }
    }
    closeAll(end)
    promise.resolve(Math.round(totalMs / 60000.0).toInt())
  }
}
`;

const packageSource = (pkg) => `package ${pkg}

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class TrackioUsageStatsPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(TrackioUsageStatsModule(reactContext))

  override fun createViewManagers(
    reactContext: ReactApplicationContext,
  ): List<ViewManager<*, *>> = emptyList()
}
`;

module.exports = (config) => {
  const pkg = config.android?.package || "io.github.davidflasch2009.trackio";
  const withManifest = withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    manifest.$ = manifest.$ || {};
    if (!manifest.$["xmlns:tools"]) manifest.$["xmlns:tools"] = "http://schemas.android.com/tools";
    manifest["uses-permission"] = manifest["uses-permission"] || [];
    const name = "android.permission.PACKAGE_USAGE_STATS";
    if (!manifest["uses-permission"].some((item) => item.$?.["android:name"] === name)) {
      manifest["uses-permission"].push({
        $: { "android:name": name, "tools:ignore": "ProtectedPermissions" },
      });
    }
    return mod;
  });

  const withFiles = withDangerousMod(withManifest, [
    "android",
    (mod) => {
      const dir = path.join(
        mod.modRequest.platformProjectRoot,
        "app",
        "src",
        "main",
        "java",
        ...pkg.split("."),
      );
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, "TrackioUsageStatsModule.kt"), moduleSource(pkg));
      fs.writeFileSync(path.join(dir, "TrackioUsageStatsPackage.kt"), packageSource(pkg));
      return mod;
    },
  ]);

  return withMainApplication(withFiles, (mod) => {
    if (!mod.modResults.contents.includes("TrackioUsageStatsPackage")) {
      mod.modResults.contents = mod.modResults.contents.replace(
        /PackageList\(this\)\.packages\.apply\s*\{/,
        (match) => `${match}\n              add(TrackioUsageStatsPackage())`,
      );
    }
    return mod;
  });
};
