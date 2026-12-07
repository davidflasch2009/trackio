import { nextEveningReminderDate } from "@trackio/core/supplements";
import { requireOptionalNativeModule } from "expo";
import type * as ExpoNotifications from "expo-notifications";

let mod: typeof ExpoNotifications | null | undefined;
let permissionReady = false;
let lastMealKey = "";
let lastEveningKey = "";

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

export type SyncSupplementParams = {
  day: string;
  mealDueNames: string[];
  openNames: string[];
  reminderAt: string;
  mealTitle: string;
  eveningTitle: string;
};

const eveningId = "trackio-supp-evening";

export const syncSupplementNotifications = async ({
  day,
  mealDueNames,
  openNames,
  reminderAt,
  mealTitle,
  eveningTitle,
}: SyncSupplementParams) => {
  const n = await load();
  if (!n) return;
  try {
    if (mealDueNames.length === 0 && openNames.length === 0) {
      if (lastEveningKey) {
        await n.cancelScheduledNotificationAsync(eveningId).catch(() => {});
        lastEveningKey = "";
      }
      return;
    }
    if (!(await ensurePermission(n))) return;

    if (mealDueNames.length > 0) {
      const key = `${day}:${mealDueNames.join(",")}`;
      if (key !== lastMealKey) {
        lastMealKey = key;
        await n.scheduleNotificationAsync({
          content: { title: mealTitle, body: mealDueNames.join(", ") },
          trigger: null,
        });
      }
    }

    const eveningAt = nextEveningReminderDate(day, reminderAt, new Date());
    const nextKey =
      eveningAt && openNames.length > 0 ? `${day}:${reminderAt}:${openNames.join(",")}` : "";
    if (nextKey !== lastEveningKey) {
      await n.cancelScheduledNotificationAsync(eveningId).catch(() => {});
      lastEveningKey = nextKey;
      if (eveningAt && openNames.length > 0) {
        await n.scheduleNotificationAsync({
          identifier: eveningId,
          content: { title: eveningTitle, body: openNames.join(", ") },
          trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: eveningAt },
        });
      }
    }
  } catch {}
};
