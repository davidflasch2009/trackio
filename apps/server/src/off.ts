import type { Food } from "@trackio/core/diary";
import { offProductParams } from "@trackio/core/food";

export type OffConfig = {
  userId: string;
  password: string;
  appName: string;
  appVersion: string;
  appUuid: string;
  url: string;
};

export type OffWriter = (code: string, food: Food) => Promise<void>;

const defaultUrl = "https://world.openfoodfacts.org/cgi/product_jqm2.pl";
const defaultAppName = "Trackio";
const defaultAppVersion = "1.0";

export const offConfigFromEnv = (
  env: Record<string, string | undefined>,
): OffConfig | undefined => {
  const userId = env.OFF_USER_ID?.trim();
  const password = env.OFF_PASSWORD?.trim();
  const appUuid = env.OFF_APP_UUID?.trim();
  if (!userId || !password || !appUuid) return undefined;
  return {
    userId,
    password,
    appName: env.OFF_APP_NAME?.trim() || defaultAppName,
    appVersion: env.OFF_APP_VERSION?.trim() || defaultAppVersion,
    appUuid,
    url: env.OFF_URL?.trim() || defaultUrl,
  };
};

export const createOffWriter = (
  config: OffConfig,
  request: (url: string, init: RequestInit) => Promise<Response> = fetch,
): OffWriter => {
  return async (code, food) => {
    const params = new URLSearchParams({
      user_id: config.userId,
      password: config.password,
      app_name: config.appName,
      app_version: config.appVersion,
      app_uuid: config.appUuid,
      ...offProductParams(code, food),
    });
    const res = await request(config.url, {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        "user-agent": `${config.appName}/${config.appVersion} (https://github.com/davidflasch2009/trackio)`,
      },
      body: params.toString(),
    });
    if (!res.ok) throw new Error(`open food facts write failed with ${res.status}`);
    const body: unknown = await res.json().catch(() => null);
    if (
      typeof body !== "object" ||
      body === null ||
      !("status" in body) ||
      Number(body.status) !== 1
    ) {
      throw new Error("open food facts rejected product write");
    }
  };
};
