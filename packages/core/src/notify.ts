export type Scheduled = { id: string; at: number; title: string; body: string };

const same = (a: Scheduled, b: Scheduled) =>
  a.id === b.id && a.at === b.at && a.title === b.title && a.body === b.body;

export const notificationPlan = (prev: Scheduled[], next: Scheduled[]) => ({
  cancel: prev.filter((p) => !next.some((n) => same(p, n))).map((p) => p.id),
  schedule: next.filter((n) => !prev.some((p) => same(p, n))),
});
