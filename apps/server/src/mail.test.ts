import { expect, test } from "vite-plus/test";
import { createMailer, mailConfigFromEnv } from "./mail.ts";

test("mailConfigFromEnv picks Resend or Brevo from env", () => {
  expect(mailConfigFromEnv({})).toBeUndefined();
  expect(mailConfigFromEnv({ RESEND_API_KEY: "re_123" })).toEqual({
    provider: "resend",
    apiKey: "re_123",
    from: "Trackio <noreply@trackio.anien.me>",
  });
  expect(
    mailConfigFromEnv({ BREVO_API_KEY: "xkeysib-1", MAIL_FROM: "App <hi@example.com>" }),
  ).toEqual({
    provider: "brevo",
    apiKey: "xkeysib-1",
    from: "App <hi@example.com>",
  });
});

test("createMailer formats Resend and Brevo API payloads", async () => {
  const calls: { url: string; body: string }[] = [];
  const fake = async (url: string, init: RequestInit) => {
    calls.push({ url, body: typeof init.body === "string" ? init.body : "" });
    return new Response("{}", { status: 200 });
  };

  const resend = createMailer(
    { provider: "resend", apiKey: "re_key", from: "Trackio <no-reply@example.com>" },
    fake,
  );
  await resend({ to: "u@example.com", subject: "Reset", text: "Code: 123" });
  expect(calls[0]?.url).toBe("https://api.resend.com/emails");
  expect(JSON.parse(calls[0]?.body ?? "")).toEqual({
    from: "Trackio <no-reply@example.com>",
    to: ["u@example.com"],
    subject: "Reset",
    text: "Code: 123",
  });

  const brevo = createMailer(
    { provider: "brevo", apiKey: "br_key", from: "Trackio <no-reply@example.com>" },
    fake,
  );
  await brevo({ to: "u@example.com", subject: "Confirm", text: "Link" });
  expect(calls[1]?.url).toBe("https://api.brevo.com/v3/smtp/email");
  expect(JSON.parse(calls[1]?.body ?? "")).toEqual({
    sender: { name: "Trackio", email: "no-reply@example.com" },
    to: [{ email: "u@example.com" }],
    subject: "Confirm",
    textContent: "Link",
  });
});
