import type { Data } from "./diary.ts";
import type { Doc } from "./store.ts";
import { extras, type Extra } from "./nutrients.ts";
import { accents } from "./theme.ts";
import { metric, type Units } from "./units.ts";

export type Theme = "auto" | "light" | "dark";
export type Settings = {
  kind: "settings";
  theme: Theme;
  accent: string;
  hidden: Extra[];
  units: Units;
};

export const settingsId = "settings";

export const settingsOf = (docs: Doc<Data>[]): Settings => {
  const saved = docs.map((doc) => doc.data).find((data) => data.kind === "settings");
  return {
    kind: "settings",
    theme: "auto",
    accent: accents[0],
    hidden: [],
    ...saved,
    units: { ...metric, ...saved?.units },
  };
};

export const shownExtras = ({ hidden }: Settings) => extras.filter((n) => !hidden.includes(n));

export const schemeOf = (theme: Theme, systemDark: boolean) =>
  theme === "auto" ? (systemDark ? "dark" : "light") : theme;
