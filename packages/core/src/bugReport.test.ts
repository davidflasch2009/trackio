import { expect, test } from "vite-plus/test";
import { crashText, issueUrl } from "./bugReport.ts";

test("a bug report opens a prefilled issue with the description, crash and device", () => {
  const crash = crashText(new TypeError("x is undefined"));
  expect(crash.startsWith("TypeError: x is undefined")).toBe(true);
  expect(crash.split("TypeError: x is undefined")).toHaveLength(2);
  const url = new URL(
    issueUrl({ description: " Save does nothing \nsteps", crash, device: "web · Firefox" }),
  );
  expect(url.origin + url.pathname).toBe("https://github.com/davidflasch2009/trackio/issues/new");
  expect(url.searchParams.get("title")).toBe("crash: TypeError: x is undefined");
  expect(url.searchParams.get("labels")).toBe("bug");
  const body = url.searchParams.get("body") ?? "";
  expect(body.startsWith("Save does nothing \nsteps\n\n### Crash")).toBe(true);
  expect(body.endsWith("### Device\n\nweb · Firefox")).toBe(true);
  expect(new URL(issueUrl({ description: "", device: "ios 27" })).searchParams.get("title")).toBe(
    "bug: report from the app",
  );
  expect(
    new URL(issueUrl({ description: "x".repeat(9000), device: "d" })).searchParams.get("body"),
  ).toHaveLength(6000);
});
