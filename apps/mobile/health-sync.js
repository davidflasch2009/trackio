const fs = require("node:fs");
const path = require("node:path");
const {
  IOSConfig,
  withAndroidManifest,
  withAppBuildGradle,
  withDangerousMod,
  withEntitlementsPlist,
  withGradleProperties,
  withInfoPlist,
  withMainApplication,
  withXcodeProject,
} = require("expo/config-plugins");

const swiftSource = `import Foundation
import HealthKit
import React

@objc(TrackioHealthKit)
class TrackioHealthKit: NSObject {
  private let store = HKHealthStore()

  @objc static func requiresMainQueueSetup() -> Bool { false }

  private func readTypes() -> Set<HKObjectType> {
    var set = Set<HKObjectType>()
    let ids: [HKQuantityTypeIdentifier] = [
      .stepCount,
      .restingHeartRate,
      .heartRate,
      .heartRateVariabilitySDNN,
      .activeEnergyBurned,
      .vo2Max,
      .oxygenSaturation,
      .bodyTemperature,
    ]
    for id in ids {
      if let qt = HKObjectType.quantityType(forIdentifier: id) { set.insert(qt) }
    }
    if let sleep = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) { set.insert(sleep) }
    set.insert(HKObjectType.workoutType())
    return set
  }

  @objc func isAvailable(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    resolve(HKHealthStore.isHealthDataAvailable())
  }

  @objc func requestPermission(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    guard HKHealthStore.isHealthDataAvailable() else {
      resolve(false)
      return
    }
    store.requestAuthorization(toShare: [], read: readTypes()) { ok, _ in
      resolve(ok)
    }
  }

  @objc func readDay(
    _ startMs: Double,
    endMs: Double,
    sleepStartMs: Double,
    sleepEndMs: Double,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    guard HKHealthStore.isHealthDataAvailable() else {
      resolve(nil)
      return
    }
    let start = Date(timeIntervalSince1970: startMs / 1000.0)
    let end = Date(timeIntervalSince1970: endMs / 1000.0)
    let sleepStart = Date(timeIntervalSince1970: sleepStartMs / 1000.0)
    let sleepEnd = Date(timeIntervalSince1970: sleepEndMs / 1000.0)

    let group = DispatchGroup()
    var stepsCount: Double? = nil
    var restingHr: Double? = nil
    var avgHr: Double? = nil
    var hrvMs: Double? = nil
    var activeKcal: Double? = nil
    var vo2Max: Double? = nil
    var spo2Pct: Double? = nil
    var bodyTempC: Double? = nil
    var deepMin: Double = 0
    var remMin: Double = 0
    var lightMin: Double = 0
    var awakeMin: Double = 0
    var sleepIntervals: [[String: Double]] = []
    var workoutsList: [[String: Any]] = []

    func queryAvg(_ id: HKQuantityTypeIdentifier, unit: HKUnit, assign: @escaping (Double) -> Void) {
      guard let qt = HKObjectType.quantityType(forIdentifier: id) else { return }
      group.enter()
      let pred = HKQuery.predicateForSamples(withStart: start, end: end, options: .strictStartDate)
      let q = HKStatisticsQuery(quantityType: qt, quantitySamplePredicate: pred, options: .discreteAverage) { _, stats, _ in
        if let val = stats?.averageQuantity()?.doubleValue(for: unit) { assign(val) }
        group.leave()
      }
      store.execute(q)
    }

    let bpm = HKUnit.count().unitDivided(by: HKUnit.minute())
    queryAvg(.restingHeartRate, unit: bpm) { restingHr = $0 }
    queryAvg(.heartRate, unit: bpm) { avgHr = $0 }
    queryAvg(.heartRateVariabilitySDNN, unit: HKUnit.secondUnit(with: .milli)) { hrvMs = $0 }
    queryAvg(.vo2Max, unit: HKUnit.literUnit(with: .milli).unitDivided(by: HKUnit.gramUnit(with: .kilo).unitMultiplied(by: HKUnit.minute()))) { vo2Max = $0 }
    queryAvg(.oxygenSaturation, unit: HKUnit.percent()) { spo2Pct = $0 * 100.0 }
    queryAvg(.bodyTemperature, unit: HKUnit.degreeCelsius()) { bodyTempC = $0 }

    if let activeType = HKObjectType.quantityType(forIdentifier: .activeEnergyBurned) {
      group.enter()
      let pred = HKQuery.predicateForSamples(withStart: start, end: end, options: .strictStartDate)
      let q = HKStatisticsQuery(quantityType: activeType, quantitySamplePredicate: pred, options: .cumulativeSum) { _, stats, _ in
        if let sum = stats?.sumQuantity() {
          activeKcal = sum.doubleValue(for: HKUnit.kilocalorie())
        }
        group.leave()
      }
      store.execute(q)
    }

    if let stepType = HKObjectType.quantityType(forIdentifier: .stepCount) {
      group.enter()
      let pred = HKQuery.predicateForSamples(withStart: start, end: end, options: .strictStartDate)
      let q = HKStatisticsQuery(quantityType: stepType, quantitySamplePredicate: pred, options: .cumulativeSum) { _, stats, _ in
        if let sum = stats?.sumQuantity() {
          stepsCount = sum.doubleValue(for: HKUnit.count())
        }
        group.leave()
      }
      store.execute(q)
    }

    if let sleepType = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) {
      group.enter()
      let pred = HKQuery.predicateForSamples(withStart: sleepStart, end: sleepEnd, options: [])
      let q = HKSampleQuery(sampleType: sleepType, predicate: pred, limit: HKObjectQueryNoLimit, sortDescriptors: nil) { _, samples, _ in
        let asleepValues: Set<Int>
        if #available(iOS 16.0, *) {
          asleepValues = [
            HKCategoryValueSleepAnalysis.asleepUnspecified.rawValue,
            HKCategoryValueSleepAnalysis.asleepCore.rawValue,
            HKCategoryValueSleepAnalysis.asleepDeep.rawValue,
            HKCategoryValueSleepAnalysis.asleepREM.rawValue,
          ]
        } else {
          asleepValues = [HKCategoryValueSleepAnalysis.asleep.rawValue]
        }
        for case let s as HKCategorySample in samples ?? [] {
          let mins = s.endDate.timeIntervalSince(s.startDate) / 60.0
          if #available(iOS 16.0, *) {
            switch s.value {
            case HKCategoryValueSleepAnalysis.asleepDeep.rawValue: deepMin += mins
            case HKCategoryValueSleepAnalysis.asleepREM.rawValue: remMin += mins
            case HKCategoryValueSleepAnalysis.asleepCore.rawValue: lightMin += mins
            case HKCategoryValueSleepAnalysis.awake.rawValue: awakeMin += mins
            default: break
            }
          }
          if asleepValues.contains(s.value) {
            sleepIntervals.append([
              "startMs": s.startDate.timeIntervalSince1970 * 1000.0,
              "endMs": s.endDate.timeIntervalSince1970 * 1000.0,
            ])
          }
        }
        group.leave()
      }
      store.execute(q)
    }

    group.enter()
    let workoutPred = HKQuery.predicateForSamples(withStart: start, end: end, options: .strictStartDate)
    let wq = HKSampleQuery(sampleType: HKObjectType.workoutType(), predicate: workoutPred, limit: HKObjectQueryNoLimit, sortDescriptors: nil) { _, samples, _ in
      for case let w as HKWorkout in samples ?? [] {
        var row: [String: Any] = [
          "externalId": w.uuid.uuidString,
          "sport": Self.sportName(w.workoutActivityType),
          "startedAt": w.startDate.timeIntervalSince1970 * 1000.0,
          "endedAt": w.endDate.timeIntervalSince1970 * 1000.0,
        ]
        if let dist = w.totalDistance?.doubleValue(for: HKUnit.meter()), dist > 0 {
          row["distanceM"] = dist
        }
        if let kcal = w.totalEnergyBurned?.doubleValue(for: HKUnit.kilocalorie()), kcal > 0 {
          row["kcal"] = kcal
        }
        workoutsList.append(row)
      }
      group.leave()
    }
    store.execute(wq)

    group.notify(queue: .main) {
      var tracker: [String: Any] = [:]
      if let v = restingHr { tracker["restingHr"] = v }
      if let v = avgHr { tracker["avgHr"] = v }
      if let v = hrvMs { tracker["hrvMs"] = v }
      if let v = activeKcal { tracker["activeKcal"] = v }
      if let v = vo2Max { tracker["vo2Max"] = v }
      if let v = spo2Pct { tracker["spo2Pct"] = v }
      if let v = bodyTempC { tracker["bodyTempC"] = v }
      if deepMin > 0 || remMin > 0 || lightMin > 0 || awakeMin > 0 {
        tracker["sleepStages"] = [
          "deepMin": deepMin,
          "remMin": remMin,
          "lightMin": lightMin,
          "awakeMin": awakeMin,
        ]
      }
      var result: [String: Any] = [
        "sleepIntervals": sleepIntervals,
        "workouts": workoutsList,
        "tracker": tracker,
      ]
      if let s = stepsCount { result["steps"] = s }
      resolve(result)
    }
  }

  private static func sportName(_ type: HKWorkoutActivityType) -> String {
    switch type {
    case .running: return "running"
    case .cycling: return "cycling"
    case .swimming: return "swimming"
    case .walking: return "walking"
    case .hiking: return "hiking"
    case .rowing: return "rowing"
    case .elliptical: return "elliptical"
    case .stairClimbing: return "stairClimbing"
    case .highIntensityIntervalTraining: return "hiit"
    case .traditionalStrengthTraining: return "traditionalStrengthTraining"
    case .functionalStrengthTraining: return "functionalStrengthTraining"
    case .yoga: return "yoga"
    case .pilates: return "pilates"
    case .flexibility: return "flexibility"
    case .soccer: return "soccer"
    case .basketball: return "basketball"
    case .volleyball: return "volleyball"
    case .tennis: return "tennis"
    case .badminton: return "badminton"
    case .climbing: return "climbing"
    case .boxing: return "boxing"
    case .martialArts: return "martialArts"
    case .downhillSkiing, .crossCountrySkiing: return "skiing"
    case .snowboarding: return "snowboarding"
    case .skatingSports: return "skating"
    case .socialDance, .cardioDance: return "dance"
    default: return "other"
    }
  }
}
`;

const objcSource = `#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(TrackioHealthKit, NSObject)
RCT_EXTERN_METHOD(isAvailable:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)
RCT_EXTERN_METHOD(requestPermission:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)
RCT_EXTERN_METHOD(readDay:(double)startMs endMs:(double)endMs sleepStartMs:(double)sleepStartMs sleepEndMs:(double)sleepEndMs resolver:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject)
@end
`;

const kotlinModuleSource = (pkg) => `package ${pkg}

import android.content.Intent
import android.net.Uri
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.BodyTemperatureRecord
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.HeartRateVariabilityRmssdRecord
import androidx.health.connect.client.records.OxygenSaturationRecord
import androidx.health.connect.client.records.RestingHeartRateRecord
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.Vo2MaxRecord
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import java.time.Instant

class TrackioHealthConnectModule(private val ctx: ReactApplicationContext) :
  ReactContextBaseJavaModule(ctx) {

  private val scope = CoroutineScope(Dispatchers.IO)
  private val permissions = setOf(
    HealthPermission.getReadPermission(StepsRecord::class),
    HealthPermission.getReadPermission(SleepSessionRecord::class),
    HealthPermission.getReadPermission(ExerciseSessionRecord::class),
  )

  override fun getName(): String = "TrackioHealthConnect"

  @ReactMethod
  fun isAvailable(promise: Promise) {
    val status = HealthConnectClient.getSdkStatus(ctx)
    promise.resolve(status == HealthConnectClient.SDK_AVAILABLE)
  }

  @ReactMethod
  fun hasPermission(promise: Promise) {
    if (HealthConnectClient.getSdkStatus(ctx) != HealthConnectClient.SDK_AVAILABLE) {
      promise.resolve(false)
      return
    }
    scope.launch {
      try {
        val granted = HealthConnectClient.getOrCreate(ctx).permissionController.getGrantedPermissions()
        promise.resolve(granted.containsAll(permissions))
      } catch (_: Throwable) {
        promise.resolve(false)
      }
    }
  }

  @ReactMethod
  fun requestPermission(promise: Promise) {
    try {
      val intent = Intent(HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      ctx.startActivity(intent)
      promise.resolve(true)
    } catch (_: Throwable) {
      try {
        val fallback = Intent(
          Intent.ACTION_VIEW,
          Uri.parse("market://details?id=com.google.android.apps.healthdata"),
        ).apply { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }
        ctx.startActivity(fallback)
      } catch (_: Throwable) {}
      promise.resolve(false)
    }
  }

  @ReactMethod
  fun readDay(
    startMs: Double,
    endMs: Double,
    sleepStartMs: Double,
    sleepEndMs: Double,
    promise: Promise,
  ) {
    if (HealthConnectClient.getSdkStatus(ctx) != HealthConnectClient.SDK_AVAILABLE) {
      promise.resolve(null)
      return
    }
    scope.launch {
      try {
        val client = HealthConnectClient.getOrCreate(ctx)
        val granted = client.permissionController.getGrantedPermissions()
        if (!granted.containsAll(permissions)) {
          promise.resolve(null)
          return@launch
        }

        val dayRange = TimeRangeFilter.between(
          Instant.ofEpochMilli(startMs.toLong()),
          Instant.ofEpochMilli(endMs.toLong()),
        )
        val sleepRange = TimeRangeFilter.between(
          Instant.ofEpochMilli(sleepStartMs.toLong()),
          Instant.ofEpochMilli(sleepEndMs.toLong()),
        )

        val stepsAgg = client.aggregate(
          AggregateRequest(metrics = setOf(StepsRecord.COUNT_TOTAL), timeRangeFilter = dayRange),
        )
        val stepsTotal = stepsAgg[StepsRecord.COUNT_TOTAL]

        val sleepResp = client.readRecords(
          ReadRecordsRequest(SleepSessionRecord::class, timeRangeFilter = sleepRange),
        )
        val sleepIntervals = Arguments.createArray()
        var deepMin = 0.0
        var remMin = 0.0
        var lightMin = 0.0
        var awakeMin = 0.0
        for (session in sleepResp.records) {
          val row = Arguments.createMap()
          row.putDouble("startMs", session.startTime.toEpochMilli().toDouble())
          row.putDouble("endMs", session.endTime.toEpochMilli().toDouble())
          sleepIntervals.pushMap(row)
          for (stage in session.stages) {
            val mins = (stage.endTime.toEpochMilli() - stage.startTime.toEpochMilli()) / 60000.0
            when (stage.stage) {
              SleepSessionRecord.STAGE_TYPE_DEEP -> deepMin += mins
              SleepSessionRecord.STAGE_TYPE_REM -> remMin += mins
              SleepSessionRecord.STAGE_TYPE_LIGHT -> lightMin += mins
              SleepSessionRecord.STAGE_TYPE_AWAKE,
              SleepSessionRecord.STAGE_TYPE_AWAKE_IN_BED -> awakeMin += mins
            }
          }
        }

        val tracker = Arguments.createMap()
        if (deepMin > 0 || remMin > 0 || lightMin > 0 || awakeMin > 0) {
          val stages = Arguments.createMap()
          stages.putDouble("deepMin", deepMin)
          stages.putDouble("remMin", remMin)
          stages.putDouble("lightMin", lightMin)
          stages.putDouble("awakeMin", awakeMin)
          tracker.putMap("sleepStages", stages)
        }
        try {
          val rhr = client.readRecords(ReadRecordsRequest(RestingHeartRateRecord::class, timeRangeFilter = dayRange)).records
          if (rhr.isNotEmpty()) tracker.putDouble("restingHr", rhr.map { it.beatsPerMinute.toDouble() }.average())
        } catch (_: Throwable) {}
        try {
          val hr = client.readRecords(ReadRecordsRequest(HeartRateRecord::class, timeRangeFilter = dayRange)).records.flatMap { it.samples }
          if (hr.isNotEmpty()) tracker.putDouble("avgHr", hr.map { it.beatsPerMinute.toDouble() }.average())
        } catch (_: Throwable) {}
        try {
          val hrv = client.readRecords(ReadRecordsRequest(HeartRateVariabilityRmssdRecord::class, timeRangeFilter = dayRange)).records
          if (hrv.isNotEmpty()) tracker.putDouble("hrvMs", hrv.map { it.heartRateVariabilityMillis }.average())
        } catch (_: Throwable) {}
        try {
          val kcalAgg = client.aggregate(AggregateRequest(metrics = setOf(ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL), timeRangeFilter = dayRange))
          kcalAgg[ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL]?.inKilocalories?.let { tracker.putDouble("activeKcal", it) }
        } catch (_: Throwable) {}
        try {
          val vo2 = client.readRecords(ReadRecordsRequest(Vo2MaxRecord::class, timeRangeFilter = dayRange)).records
          if (vo2.isNotEmpty()) tracker.putDouble("vo2Max", vo2.map { it.vo2MillilitersPerMinuteKilogram }.average())
        } catch (_: Throwable) {}
        try {
          val spo2 = client.readRecords(ReadRecordsRequest(OxygenSaturationRecord::class, timeRangeFilter = dayRange)).records
          if (spo2.isNotEmpty()) tracker.putDouble("spo2Pct", spo2.map { it.percentage.value }.average())
        } catch (_: Throwable) {}
        try {
          val temp = client.readRecords(ReadRecordsRequest(BodyTemperatureRecord::class, timeRangeFilter = dayRange)).records
          if (temp.isNotEmpty()) tracker.putDouble("bodyTempC", temp.map { it.temperature.inCelsius }.average())
        } catch (_: Throwable) {}

        val workoutResp = client.readRecords(
          ReadRecordsRequest(ExerciseSessionRecord::class, timeRangeFilter = dayRange),
        )
        val workouts = Arguments.createArray()
        for (session in workoutResp.records) {
          val row = Arguments.createMap()
          row.putString("externalId", session.metadata.id)
          row.putString("sport", sportName(session.exerciseType))
          if (!session.title.isNullOrBlank()) row.putString("name", session.title)
          row.putDouble("startedAt", session.startTime.toEpochMilli().toDouble())
          row.putDouble("endedAt", session.endTime.toEpochMilli().toDouble())
          workouts.pushMap(row)
        }

        val result = Arguments.createMap()
        if (stepsTotal != null) result.putDouble("steps", stepsTotal.toDouble())
        result.putArray("sleepIntervals", sleepIntervals)
        result.putArray("workouts", workouts)
        result.putMap("tracker", tracker)
        promise.resolve(result)
      } catch (_: Throwable) {
        promise.resolve(null)
      }
    }
  }

  private fun sportName(type: Int): String = when (type) {
    ExerciseSessionRecord.EXERCISE_TYPE_RUNNING,
    ExerciseSessionRecord.EXERCISE_TYPE_RUNNING_TREADMILL -> "running"
    ExerciseSessionRecord.EXERCISE_TYPE_BIKING,
    ExerciseSessionRecord.EXERCISE_TYPE_BIKING_STATIONARY -> "cycling"
    ExerciseSessionRecord.EXERCISE_TYPE_SWIMMING_POOL,
    ExerciseSessionRecord.EXERCISE_TYPE_SWIMMING_OPEN_WATER -> "swimming"
    ExerciseSessionRecord.EXERCISE_TYPE_WALKING -> "walking"
    ExerciseSessionRecord.EXERCISE_TYPE_HIKING -> "hiking"
    ExerciseSessionRecord.EXERCISE_TYPE_ROWING_MACHINE -> "rowing"
    ExerciseSessionRecord.EXERCISE_TYPE_ELLIPTICAL -> "elliptical"
    ExerciseSessionRecord.EXERCISE_TYPE_STAIR_CLIMBING,
    ExerciseSessionRecord.EXERCISE_TYPE_STAIR_CLIMBING_MACHINE -> "stair_climbing"
    ExerciseSessionRecord.EXERCISE_TYPE_HIGH_INTENSITY_INTERVAL_TRAINING -> "hiit"
    ExerciseSessionRecord.EXERCISE_TYPE_STRENGTH_TRAINING,
    ExerciseSessionRecord.EXERCISE_TYPE_WEIGHTLIFTING -> "strength_training"
    ExerciseSessionRecord.EXERCISE_TYPE_CALISTHENICS -> "calisthenics"
    ExerciseSessionRecord.EXERCISE_TYPE_YOGA -> "yoga"
    ExerciseSessionRecord.EXERCISE_TYPE_PILATES -> "pilates"
    ExerciseSessionRecord.EXERCISE_TYPE_STRETCHING -> "stretching"
    ExerciseSessionRecord.EXERCISE_TYPE_SOCCER -> "soccer"
    ExerciseSessionRecord.EXERCISE_TYPE_BASKETBALL -> "basketball"
    ExerciseSessionRecord.EXERCISE_TYPE_VOLLEYBALL -> "volleyball"
    ExerciseSessionRecord.EXERCISE_TYPE_TENNIS -> "tennis"
    ExerciseSessionRecord.EXERCISE_TYPE_BADMINTON -> "badminton"
    ExerciseSessionRecord.EXERCISE_TYPE_ROCK_CLIMBING -> "rock_climbing"
    ExerciseSessionRecord.EXERCISE_TYPE_BOXING -> "boxing"
    ExerciseSessionRecord.EXERCISE_TYPE_MARTIAL_ARTS -> "martial_arts"
    ExerciseSessionRecord.EXERCISE_TYPE_SKIING -> "skiing"
    ExerciseSessionRecord.EXERCISE_TYPE_SNOWBOARDING -> "snowboarding"
    ExerciseSessionRecord.EXERCISE_TYPE_SKATING -> "skating"
    ExerciseSessionRecord.EXERCISE_TYPE_DANCING -> "dancing"
    else -> "other"
  }
}
`;

const kotlinPackageSource = (pkg) => `package ${pkg}

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class TrackioHealthConnectPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(TrackioHealthConnectModule(reactContext))

  override fun createViewManagers(
    reactContext: ReactApplicationContext,
  ): List<ViewManager<*, *>> = emptyList()
}
`;

module.exports = (config) => {
  const pkg = config.android?.package || "io.github.davidflasch2009.trackio";

  let next = withInfoPlist(config, (mod) => {
    mod.modResults.NSHealthShareUsageDescription =
      "Trackio reads your sleep, steps, and workouts from Apple Health.";
    return mod;
  });

  next = withEntitlementsPlist(next, (mod) => {
    mod.modResults["com.apple.developer.healthkit"] = true;
    return mod;
  });

  next = withDangerousMod(next, [
    "ios",
    (mod) => {
      const appDir = path.join(mod.modRequest.platformProjectRoot, mod.modRequest.projectName);
      fs.mkdirSync(appDir, { recursive: true });
      fs.writeFileSync(path.join(appDir, "TrackioHealthKit.swift"), swiftSource);
      fs.writeFileSync(path.join(appDir, "TrackioHealthKit.m"), objcSource);
      return mod;
    },
  ]);

  next = withXcodeProject(next, (mod) => {
    const project = mod.modResults;
    const projectName = mod.modRequest.projectName;
    for (const file of ["TrackioHealthKit.swift", "TrackioHealthKit.m"]) {
      const filePath = `${projectName}/${file}`;
      if (!project.hasFile(filePath)) {
        IOSConfig.XcodeUtils.addBuildSourceFileToGroup({
          filepath: filePath,
          groupName: projectName,
          project,
        });
      }
    }
    return mod;
  });

  next = withAndroidManifest(next, (mod) => {
    const manifest = mod.modResults.manifest;
    manifest["uses-permission"] = manifest["uses-permission"] || [];
    for (const perm of [
      "android.permission.health.READ_STEPS",
      "android.permission.health.READ_SLEEP",
      "android.permission.health.READ_EXERCISE",
      "android.permission.health.READ_HEART_RATE",
      "android.permission.health.READ_RESTING_HEART_RATE",
      "android.permission.health.READ_HEART_RATE_VARIABILITY",
      "android.permission.health.READ_ACTIVE_CALORIES_BURNED",
      "android.permission.health.READ_VO2_MAX",
      "android.permission.health.READ_OXYGEN_SATURATION",
      "android.permission.health.READ_BODY_TEMPERATURE",
    ]) {
      if (!manifest["uses-permission"].some((item) => item.$?.["android:name"] === perm)) {
        manifest["uses-permission"].push({ $: { "android:name": perm } });
      }
    }
    manifest.queries = manifest.queries || [];
    const hasHcQuery = manifest.queries.some((q) =>
      (q.package || []).some((p) => p.$?.["android:name"] === "com.google.android.apps.healthdata"),
    );
    if (!hasHcQuery) {
      manifest.queries.push({
        package: [{ $: { "android:name": "com.google.android.apps.healthdata" } }],
      });
    }
    const app = manifest.application?.[0];
    const mainActivity = app?.activity?.find((act) => act.$?.["android:name"] === ".MainActivity");
    if (mainActivity) {
      mainActivity["intent-filter"] = mainActivity["intent-filter"] || [];
      const rationale = "androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE";
      const hasRationale = mainActivity["intent-filter"].some((f) =>
        (f.action || []).some((a) => a.$?.["android:name"] === rationale),
      );
      if (!hasRationale) {
        mainActivity["intent-filter"].push({
          action: [{ $: { "android:name": rationale } }],
        });
      }
    }
    return mod;
  });

  next = withGradleProperties(next, (mod) => {
    const existing = mod.modResults.find(
      (item) => item.type === "property" && item.key === "android.minSdkVersion",
    );
    if (!existing) {
      mod.modResults.push({ type: "property", key: "android.minSdkVersion", value: "26" });
    } else if (Number(existing.value) < 26) {
      existing.value = "26";
    }
    return mod;
  });

  next = withAppBuildGradle(next, (mod) => {
    const dep = 'implementation("androidx.health.connect:connect-client:1.1.0-alpha11")';
    if (!mod.modResults.contents.includes("androidx.health.connect:connect-client")) {
      mod.modResults.contents = mod.modResults.contents.replace(
        /dependencies\s*\{/,
        (match) => `${match}\n    ${dep}`,
      );
    }
    return mod;
  });

  next = withDangerousMod(next, [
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
      fs.writeFileSync(path.join(dir, "TrackioHealthConnectModule.kt"), kotlinModuleSource(pkg));
      fs.writeFileSync(path.join(dir, "TrackioHealthConnectPackage.kt"), kotlinPackageSource(pkg));
      return mod;
    },
  ]);

  return withMainApplication(next, (mod) => {
    if (!mod.modResults.contents.includes("TrackioHealthConnectPackage")) {
      mod.modResults.contents = mod.modResults.contents.replace(
        /PackageList\(this\)\.packages\.apply\s*\{/,
        (match) => `${match}\n              add(TrackioHealthConnectPackage())`,
      );
    }
    return mod;
  });
};
