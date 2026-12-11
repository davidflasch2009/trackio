const repo = "https://github.com/davidflasch2009/trackio/issues/new";
const bodyLimit = 6000;

const errorText = (error: Error) => {
  const head = `${error.name}: ${error.message}`;
  const stack = error.stack ?? "";
  return stack.startsWith(head) ? stack : `${head}\n${stack}`;
};

export const crashText = (error: unknown) =>
  (error instanceof Error ? errorText(error) : String(error)).trim().slice(0, 3000);

export const issueUrl = ({
  description,
  crash,
  device,
}: {
  description: string;
  crash?: string | undefined;
  device: string;
}) => {
  const text = description.trim();
  const title = crash
    ? `crash: ${crash.split("\n")[0]?.slice(0, 80)}`
    : `bug: ${text.split("\n")[0]?.slice(0, 80) || "report from the app"}`;
  const body = [text, crash && `### Crash\n\n\`\`\`\n${crash}\n\`\`\``, `### Device\n\n${device}`]
    .filter(Boolean)
    .join("\n\n")
    .slice(0, bodyLimit);
  return `${repo}?${new URLSearchParams({ title, body, labels: "bug" })}`;
};
