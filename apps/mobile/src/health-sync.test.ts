import type { ExportedConfig } from "expo/config-plugins";
import { expect, test } from "vite-plus/test";
import appJson from "../app.json";
import healthSync from "../health-sync.js";

type GradleProperty = { type: "property"; key: string; value: string };

async function runGradlePropertiesMod(initial: GradleProperty[]) {
  const baseConfig = {
    name: appJson.expo.name,
    slug: appJson.expo.slug,
    android: { package: appJson.expo.android.package },
  };
  const config: ExportedConfig = healthSync(baseConfig);
  const mod = config.mods?.android?.gradleProperties;
  if (!mod) return initial;
  const result = await mod({
    ...config,
    modRawConfig: baseConfig,
    modRequest: {
      projectRoot: "",
      platformProjectRoot: "",
      modName: "gradleProperties",
      platform: "android",
      introspect: false,
    },
    modResults: initial.map((item) => ({ ...item })),
  });
  return result.modResults;
}

test("app.json registers health-sync plugin", () => {
  expect(appJson.expo.plugins).toContain("./health-sync.js");
});

test("health-sync sets android.minSdkVersion to 26 when unset", async () => {
  const props = await runGradlePropertiesMod([]);
  expect(props).toContainEqual({
    type: "property",
    key: "android.minSdkVersion",
    value: "26",
  });
});

test("health-sync raises lower android.minSdkVersion to 26 without duplicating", async () => {
  const props = await runGradlePropertiesMod([
    { type: "property", key: "android.minSdkVersion", value: "24" },
  ]);
  const entries = props.filter(
    (item) => item.type === "property" && item.key === "android.minSdkVersion",
  );
  expect(entries).toEqual([{ type: "property", key: "android.minSdkVersion", value: "26" }]);
});

test("health-sync keeps android.minSdkVersion when already higher than 26", async () => {
  const props = await runGradlePropertiesMod([
    { type: "property", key: "android.minSdkVersion", value: "28" },
  ]);
  const entries = props.filter(
    (item) => item.type === "property" && item.key === "android.minSdkVersion",
  );
  expect(entries).toEqual([{ type: "property", key: "android.minSdkVersion", value: "28" }]);
});
