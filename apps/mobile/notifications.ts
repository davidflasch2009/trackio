import { notificationPlan, type Notice } from "@trackio/core/supplements";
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

export const syncSupplementNotifications = (
  notices: (now: number) => Notice[],
  titles: { [K in Notice["kind"]]: string },
) => (syncing = syncing.then(() => sync(notices(Date.now()), titles)));

const sync = async (next: Notice[], titles: { [K in Notice["kind"]]: string }) => {
  const n = await load();
  if (!n) return;
  try {
    const prev = (await n.getAllScheduledNotificationsAsync()).flatMap(
      ({ identifier, content }): Notice[] => {
        if (!identifier.startsWith("trackio-supp-")) return [];
        const { at, kind, names } = content.data ?? {};
        return [
          {
            id: identifier,
            at: Number(at),
            kind: kind === "meal" ? "meal" : "evening",
            names: Array.isArray(names) ? names.map(String) : [],
          },
        ];
      },
    );
    const { cancel, schedule } = notificationPlan(prev, next);
    await Promise.all(cancel.map((id) => n.cancelScheduledNotificationAsync(id)));
    if (schedule.length === 0 || !(await ensurePermission(n))) return;
    await Promise.all(
      schedule.map((notice) =>
        n.scheduleNotificationAsync({
          identifier: notice.id,
          content: { title: titles[notice.kind], body: notice.names.join(", "), data: notice },
          trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: notice.at },
        }),
      ),
    );
  } catch {}
};
