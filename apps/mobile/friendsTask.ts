import { friendNotices, type Noticed } from "@trackio/core/friends";
import { requireOptionalNativeModule } from "expo";
import * as SecureStore from "expo-secure-store";
import { notifyNow } from "./notifications";
import { account } from "./store";
import { t } from "./ui";

const task = "friends-check";
const noticedKey = "friendsNoticed";
const available =
  !!requireOptionalNativeModule("ExpoBackgroundTask") &&
  !!requireOptionalNativeModule("ExpoTaskManager");

const noticed = (): Noticed | null => {
  try {
    const parsed: unknown = JSON.parse(SecureStore.getItem(noticedKey) ?? "null");
    return typeof parsed === "object" &&
      parsed !== null &&
      "at" in parsed &&
      typeof parsed.at === "number" &&
      "requests" in parsed &&
      Array.isArray(parsed.requests)
      ? { at: parsed.at, requests: parsed.requests.filter((id) => typeof id === "string") }
      : null;
  } catch {
    return null;
  }
};

export const checkFriends = async (quiet = false) => {
  if (!account) return;
  await account.ready;
  if (!account.state().session) return;
  const [inbox, { incoming }] = await Promise.all([account.inbox(), account.friends()]);
  const { notes, requests, next } = friendNotices(quiet ? null : noticed(), inbox, incoming);
  await Promise.all([
    ...notes.map(({ name, cheer, text }) =>
      notifyNow(name, cheer ? t(`cheer.${cheer}` as const) : (text ?? "")),
    ),
    ...requests.map(({ name }) => notifyNow(t("friends.title"), t("push.request", { name }))),
  ]);
  await SecureStore.setItemAsync(noticedKey, JSON.stringify(next));
};

if (available)
  void Promise.all([import("expo-task-manager"), import("expo-background-task")]).then(
    ([TaskManager, BackgroundTask]) =>
      TaskManager.defineTask(task, async () => {
        try {
          await checkFriends();
          return BackgroundTask.BackgroundTaskResult.Success;
        } catch {
          return BackgroundTask.BackgroundTaskResult.Failed;
        }
      }),
  );

export const watchFriends = async (on: boolean) => {
  if (!available) return;
  const BackgroundTask = await import("expo-background-task");
  if (on) await BackgroundTask.registerTaskAsync(task, { minimumInterval: 15 });
  else await BackgroundTask.unregisterTaskAsync(task).catch(() => {});
};
