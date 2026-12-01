import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { step } from "@trackio/core/count";
import "./index.css";

function App() {
  const [count, setCount] = useState(0);
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-white text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      <p className="text-7xl font-semibold tabular-nums">{count}</p>
      <div className="flex gap-3">
        <button
          className="size-14 rounded-full border text-2xl"
          onClick={() => setCount((c) => step(c, -1))}
        >
          −
        </button>
        <button
          className="size-14 rounded-full border text-2xl"
          onClick={() => setCount((c) => step(c, 1))}
        >
          +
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
