import { expect, test } from "vite-plus/test";
import { isNewer } from "./release.ts";

test.each([
  ["v0.2.0", "0.1.0", true],
  ["v0.1.0", "0.1.0", false],
  ["0.10.0", "0.9.0", true],
  ["0.9.0", "0.10.0", false],
  ["1.0.0", "0.99.99", true],
  ["0.2.0-rc.1", "0.2.0", false],
  ["0.2.0", "0.2.0-rc.1", true],
  ["0.2.0-rc.10", "0.2.0-rc.9", true],
  ["0.2.0-rc.1", "0.1.0", true],
  ["v0.1.0", "1.0.0", false],
])("isNewer(%s, %s) is %s", (latest, installed, want) => {
  expect(isNewer(latest, installed)).toBe(want);
});
