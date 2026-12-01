type Plural = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
type Message = string | Plural;

const en = {
  "water.title": "Water today",
  "water.add": "+{ml} ml",
  "water.undo": "Undo",
  "water.entries": { one: "{count} glass", other: "{count} glasses" },
} satisfies Record<string, Message>;

export type Key = keyof typeof en;

const de: Record<Key, Message> = {
  "water.title": "Wasser heute",
  "water.add": "+{ml} ml",
  "water.undo": "Rückgängig",
  "water.entries": { one: "{count} Glas", other: "{count} Gläser" },
};

const messages = { en, de };

export type Language = keyof typeof messages;

export const pickLanguage = (tags: readonly string[]): Language =>
  tags.map((tag) => tag.split("-")[0]).find((base) => base === "de" || base === "en") ?? "en";

export function translator(language: Language) {
  const plural = new Intl.PluralRules(language);
  const number = new Intl.NumberFormat(language);
  return (key: Key, vars: Record<string, number | string> = {}) => {
    const message: Message = messages[language][key];
    const text =
      typeof message === "string"
        ? message
        : (message[plural.select(Number(vars.count))] ?? message.other);
    return text.replace(/\{(\w+)\}/g, (_, name: string) => {
      const value = vars[name];
      return typeof value === "number" ? number.format(value) : (value ?? `{${name}}`);
    });
  };
}
