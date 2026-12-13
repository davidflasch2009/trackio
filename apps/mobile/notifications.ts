import { notificationPlan, type Scheduled } from "@trackio/core/notify";
import { requireOptionalNativeModule } from "expo";
import type * as ExpoNotifications from "expo-notifications";

let mod: typeof ExpoNotifications | null | undefined;
let permissionReady = false;

const load = async (): Promise<typeof ExpoNotifications | null> => {
  if (mod !== undefined) return mod;
  if (!requireOptionalNativeModule("ExpoPushTokenManager")) {
    mod = null;
    return null;
  }
  try {
    const loaded = await import("expo-notifications");
    loaded.setNotificationHandler({
      handleNotification: async () => ({
        shouldPlaySound: false,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
    mod = loaded;
  } catch {
    mod = null;
  }
  return mod;
};

const ensurePermission = async (n: typeof ExpoNotifications) => {
  if (permissionReady) return true;
  const current = await n.getPermissionsAsync();
  if (current.granted) {
    permissionReady = true;
    return true;
  }
  const asked = await n.requestPermissionsAsync();
  permissionReady = asked.granted;
  return permissionReady;
};

let syncing = Promise.resolve();

export const syncNotifications = (prefix: string, notices: (now: number) => Scheduled[]) =>
  (syncing = syncing.then(() => sync(prefix, notices(Date.now()))));

const sync = async (prefix: string, next: Scheduled[]) => {
  const n = await load();
  if (!n) return;
  try {
    const prev = (await n.getAllScheduledNotificationsAsync()).flatMap(
      ({ identifier, content }): Scheduled[] =>
        identifier.startsWith(prefix)
          ? [
              {
                id: identifier,
                at: Number(content.data?.at),
                title: content.title ?? "",
                body: content.body ?? "",
              },
            ]
          : [],
    );
    const { cancel, schedule } = notificationPlan(prev, next);
    await Promise.all(cancel.map((id) => n.cancelScheduledNotificationAsync(id)));
    if (schedule.length === 0 || !(await ensurePermission(n))) return;
    await Promise.all(
      schedule.map(({ id, at, title, body }) =>
        n.scheduleNotificationAsync({
          identifier: id,
          content: { title, body, data: { at } },
          trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: at },
        }),
      ),
    );
  } catch {}
};

export const notifyNow = async (title: string, body: string) => {
  const n = await load();
  if (!n || !(await ensurePermission(n))) return;
  await n.scheduleNotificationAsync({ content: { title, body }, trigger: null }).catch(() => {});
};
