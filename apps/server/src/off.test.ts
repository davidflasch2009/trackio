import { expect, test } from "vite-plus/test";
import { createOffWriter, offConfigFromEnv } from "./off.ts";

test("offConfigFromEnv requires user, password and app uuid, with defaults for name, version and url", () => {
  expect(offConfigFromEnv({})).toBeUndefined();
  expect(offConfigFromEnv({ OFF_USER_ID: "u", OFF_PASSWORD: "p" })).toBeUndefined();
  expect(
    offConfigFromEnv({
      OFF_USER_ID: " trackio ",
      OFF_PASSWORD: " secret ",
      OFF_APP_UUID: " uuid-1 ",
    }),
  ).toEqual({
    userId: "trackio",
    password: "secret",
    appName: "Trackio",
    appVersion: "1.0",
    appUuid: "uuid-1",
    url: "https://world.openfoodfacts.org/cgi/product_jqm2.pl",
  });
  expect(
    offConfigFromEnv({
      OFF_USER_ID: "u",
      OFF_PASSWORD: "p",
      OFF_APP_UUID: "id",
      OFF_APP_NAME: "Custom",
      OFF_APP_VERSION: "2.3",
      OFF_URL: "https://world.openfoodfacts.net/cgi/product_jqm2.pl",
    }),
  ).toEqual({
    userId: "u",
    password: "p",
    appName: "Custom",
    appVersion: "2.3",
    appUuid: "id",
    url: "https://world.openfoodfacts.net/cgi/product_jqm2.pl",
  });
});

test("createOffWriter posts form-encoded credentials, app metadata and nutriments, and rejects error answers", async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const replies: Response[] = [
    Response.json({ status: 1, status_verbose: "fields saved" }),
    Response.json({ status: 0, status_verbose: "bad credentials" }),
    new Response(null, { status: 500 }),
  ];
  const write = createOffWriter(
    {
      userId: "trackio",
      password: "secret",
      appName: "Trackio",
      appVersion: "1.0",
      appUuid: "uuid-1",
      url: "https://world.openfoodfacts.org/cgi/product_jqm2.pl",
    },
    async (url, init) => {
      calls.push({ url, init });
      return replies.shift() ?? new Response(null, { status: 500 });
    },
  );

  const food = {
    name: "Haferdrink",
    per100g: { kcal: 46, protein: 1, carbs: 7, fat: 1.5, iron: 0.4 },
    source: "barcode:40084107",
  };
  await write("40084107", food);
  expect(calls[0]?.url).toBe("https://world.openfoodfacts.org/cgi/product_jqm2.pl");
  expect(calls[0]?.init.method).toBe("POST");
  expect(calls[0]?.init.headers).toMatchObject({
    "content-type": "application/x-www-form-urlencoded",
    "user-agent": "Trackio/1.0 (https://github.com/davidflasch2009/trackio)",
  });
  const body = calls[0]?.init.body;
  const sent = new URLSearchParams(typeof body === "string" ? body : "");
  expect(Object.fromEntries(sent)).toEqual({
    user_id: "trackio",
    password: "secret",
    app_name: "Trackio",
    app_version: "1.0",
    app_uuid: "uuid-1",
    code: "40084107",
    product_name: "Haferdrink",
    nutrition_data_per: "100g",
    "nutriment_energy-kcal": "46",
    "nutriment_energy-kcal_unit": "kcal",
    nutriment_proteins: "1",
    nutriment_proteins_unit: "g",
    nutriment_carbohydrates: "7",
    nutriment_carbohydrates_unit: "g",
    nutriment_fat: "1.5",
    nutriment_fat_unit: "g",
    nutriment_iron: "0.4",
    nutriment_iron_unit: "mg",
  });

  await expect(write("40084107", food)).rejects.toThrow(/rejected/);
  await expect(write("40084107", food)).rejects.toThrow(/500/);
});
