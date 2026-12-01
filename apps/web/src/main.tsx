import { StrictMode, useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { dayOf, onDay, waterMl } from "@trackio/core/diary";
import { pickLanguage, translator } from "@trackio/core/i18n";
import { store } from "./store.ts";
import "./index.css";

const language = pickLanguage(navigator.languages);
const t = translator(language);
document.documentElement.lang = language;

function App() {
  const docs = useSyncExternalStore(store.subscribe, store.docs);
  const [day] = useState(() => dayOf(new Date()));
  const today = onDay(docs, day);
  const last = today.at(-1);
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-white text-neutral-900 dark:bg-black dark:text-neutral-100">
      <p className="text-sm text-neutral-500">{t("water.title")}</p>
      <p className="text-7xl font-semibold tabular-nums">{waterMl(today)} ml</p>
      <p className="text-neutral-500">{t("water.entries", { count: today.length })}</p>
      <div className="flex gap-3">
        <button
          className="rounded-full bg-neutral-900 px-6 py-3 font-semibold text-white dark:bg-white dark:text-black"
          onClick={() => void store.put({ day, kind: "water", ml: 250 })}
        >
          {t("water.add", { ml: 250 })}
        </button>
        <button
          className="rounded-full bg-neutral-100 px-6 py-3 disabled:opacity-40 dark:bg-neutral-800"
          disabled={!last}
          onClick={() => last && void store.remove(last)}
        >
          {t("water.undo")}
        </button>
      </div>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
