type Plural = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
type Message = string | Plural;

const en = {
  close: "Close",
  "day.today": "Today",
  "day.calendar": "Calendar",
  "month.previous": "Previous month",
  "month.next": "Next month",
  "kcal.left": "kcal left of {goal}",
  "macro.protein": "Protein",
  "macro.carbs": "Carbs",
  "macro.fat": "Fat",
  "meal.breakfast": "Breakfast",
  "meal.lunch": "Lunch",
  "meal.dinner": "Dinner",
  "meal.snacks": "Snacks",
  "meal.add": "Add to {meal}",
  "meal.empty": "Nothing logged yet",
  "food.search": "Search food or type a barcode",
  "food.scan": "Scan barcode",
  "food.recent": "Foods you log show up here.",
  "water.title": "Water",
  "water.of": "of {l} l",
  "water.add": "+{ml} ml",
  "water.undo": "Undo",
  "water.entries": { one: "{count} glass", other: "{count} glasses" },
  "weight.title": "Weight",
  "week.title": "Week, avg {kcal} kcal",
  "profile.title": "Profile",
  "theme.title": "Appearance",
  "theme.auto": "Auto",
  "theme.light": "Light",
  "theme.dark": "Dark",
  "accent.title": "Color",
  "accent.custom": "Custom color",
} satisfies Record<string, Message>;

export type Key = keyof typeof en;

const de: Record<Key, Message> = {
  close: "Schließen",
  "day.today": "Heute",
  "day.calendar": "Kalender",
  "month.previous": "Voriger Monat",
  "month.next": "Nächster Monat",
  "kcal.left": "kcal übrig von {goal}",
  "macro.protein": "Eiweiß",
  "macro.carbs": "Kohlenhydrate",
  "macro.fat": "Fett",
  "meal.breakfast": "Frühstück",
  "meal.lunch": "Mittagessen",
  "meal.dinner": "Abendessen",
  "meal.snacks": "Snacks",
  "meal.add": "{meal} eintragen",
  "meal.empty": "Noch nichts eingetragen",
  "food.search": "Lebensmittel suchen oder Barcode eingeben",
  "food.scan": "Barcode scannen",
  "food.recent": "Was du einträgst, erscheint hier.",
  "water.title": "Wasser",
  "water.of": "von {l} l",
  "water.add": "+{ml} ml",
  "water.undo": "Rückgängig",
  "water.entries": { one: "{count} Glas", other: "{count} Gläser" },
  "weight.title": "Gewicht",
  "week.title": "Woche, Ø {kcal} kcal",
  "profile.title": "Profil",
  "theme.title": "Darstellung",
  "theme.auto": "Automatisch",
  "theme.light": "Hell",
  "theme.dark": "Dunkel",
  "accent.title": "Farbe",
  "accent.custom": "Eigene Farbe",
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

export const dayFormat = (language: Language, options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat(language, options);
  return (day: string) => format.format(new Date(`${day}T00:00`));
};
