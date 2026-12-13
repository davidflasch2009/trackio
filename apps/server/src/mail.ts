export type MailMessage = {
  to: string;
  subject: string;
  text: string;
};

export type Mailer = (message: MailMessage) => Promise<void>;

export type MailConfig = {
  provider: "resend" | "brevo";
  apiKey: string;
  from: string;
};

const defaultFrom = "Trackio <noreply@trackio.anien.me>";

export const mailConfigFromEnv = (
  env: Record<string, string | undefined>,
): MailConfig | undefined => {
  const from = env.MAIL_FROM?.trim() || defaultFrom;
  if (env.RESEND_API_KEY?.trim()) {
    return { provider: "resend", apiKey: env.RESEND_API_KEY.trim(), from };
  }
  if (env.BREVO_API_KEY?.trim()) {
    return { provider: "brevo", apiKey: env.BREVO_API_KEY.trim(), from };
  }
  return undefined;
};

const parseSender = (from: string) => {
  const match = /^(.+?)\s*<([^>]+)>$/.exec(from.trim());
  return match
    ? { name: match[1]!.trim(), email: match[2]!.trim() }
    : { name: "Trackio", email: from.trim() };
};

export const createMailer = (
  config: MailConfig,
  request: (url: string, init: RequestInit) => Promise<Response> = fetch,
): Mailer => {
  return async (message) => {
    const res =
      config.provider === "resend"
        ? await request("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              "content-type": "application/json",
              authorization: `Bearer ${config.apiKey}`,
            },
            body: JSON.stringify({
              from: config.from,
              to: [message.to],
              subject: message.subject,
              text: message.text,
            }),
          })
        : await request("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: {
              "content-type": "application/json",
              "api-key": config.apiKey,
            },
            body: JSON.stringify({
              sender: parseSender(config.from),
              to: [{ email: message.to }],
              subject: message.subject,
              textContent: message.text,
            }),
          });
    if (!res.ok) throw new Error(`mail send failed with ${res.status}`);
  };
};
