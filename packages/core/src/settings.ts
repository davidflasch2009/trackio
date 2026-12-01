import type { Data } from "./diary.ts";
import type { Doc } from "./store.ts";
import { accents } from "./theme.ts";

export type Theme = "auto" | "light" | "dark";
export type Settings = { kind: "settings"; theme: Theme; accent: string };

export const settingsId = "settings";

export const settingsOf = (docs: Doc<Data>[]): Settings =>
  docs.map((doc) => doc.data).find((data) => data.kind === "settings") ?? {
    kind: "settings",
    theme: "auto",
    accent: accents[0],
  };

export const schemeOf = (theme: Theme, systemDark: boolean) =>
  theme === "auto" ? (systemDark ? "dark" : "light") : theme;
