const parse = (version: string) => {
  const [main = "", ...pre] = version.replace(/^v/, "").split("-");
  return { parts: main.split(".").map(Number), pre: pre.join("-") };
};

const compareIds = (a: string, b: string) => {
  const x = a.split(".");
  const y = b.split(".");
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const p = x[i] ?? "";
    const q = y[i] ?? "";
    if (p === q) continue;
    if (!p || !q) return p ? 1 : -1;
    const n = Number(p) - Number(q);
    return Number.isNaN(n) ? p.localeCompare(q) : n;
  }
  return 0;
};

export const isNewer = (latest: string, installed: string) => {
  const a = parse(latest);
  const b = parse(installed);
  for (let i = 0; i < 3; i++) {
    const d = (a.parts[i] ?? 0) - (b.parts[i] ?? 0);
    if (d) return d > 0;
  }
  if (a.pre === b.pre) return false;
  if (!a.pre || !b.pre) return !a.pre;
  return compareIds(a.pre, b.pre) > 0;
};

export type Release = { version: string; url: string };

export const latestRelease = async (): Promise<Release | null> => {
  const res = await fetch(
    "https://api.github.com/repos/davidflasch2009/trackio/releases?per_page=1",
  );
  if (!res.ok) return null;
  const body: unknown = await res.json();
  const release: unknown = Array.isArray(body) ? body[0] : null;
  if (
    !release ||
    typeof release !== "object" ||
    !("tag_name" in release) ||
    typeof release.tag_name !== "string" ||
    !("html_url" in release) ||
    typeof release.html_url !== "string"
  )
    return null;
  return { version: release.tag_name.replace(/^v/, ""), url: release.html_url };
};
