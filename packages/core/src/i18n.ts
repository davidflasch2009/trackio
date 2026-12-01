type Plural = { one?: string; other: string };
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
  "food.search": "Search food",
  "food.scan": "Scan barcode",
  "food.recent": "Foods you log show up here.",
  "food.new": "New food",
  "food.name": "Name",
  "food.per100g": "Per 100 g",
  "food.kcal": "{kcal} kcal",
  "food.grams": "Amount in g",
  "food.add": "Add",
  "food.save": "Save",
  "food.delete": "Delete",
  "water.title": "Water",
  "water.of": "of {l} l",
  "water.add": "+{ml} ml",
  "water.undo": "Undo",
  "water.entries": { one: "{count} glass", other: "{count} glasses" },
  "weight.title": "Weight",
  "weight.kg": "Weight in kg on {day}",
  "weight.empty": "Log your weight to see its history here.",
  "weight.month": "Month",
  "weight.halfYear": "6 months",
  "weight.year": "Year",
  "week.title": "Week, avg {kcal} kcal",
  "profile.title": "Profile",
  "body.title": "Body",
  "body.height": "Height in cm",
  "body.born": "Year of birth",
  "sex.female": "Female",
  "sex.male": "Male",
  "activity.title": "Activity",
  "activity.low": "Low",
  "activity.light": "Light",
  "activity.medium": "Medium",
  "activity.high": "High",
  "aim.title": "Aim",
  "aim.lose": "Lose",
  "aim.keep": "Keep",
  "aim.gain": "Gain",
  "goals.title": "Daily goals",
  "goals.hint":
    "Suggested from your body and latest weight. Type a value to override it; leave it empty for the suggestion.",
  "goals.missing": "Add height, year of birth, sex and your weight to get suggestions.",
  "goals.kcal": "Calories in kcal",
  "goals.protein": "Protein in g",
  "goals.carbs": "Carbs in g",
  "goals.fat": "Fat in g",
  "goals.waterMl": "Water in ml",
  "theme.title": "Appearance",
  "theme.auto": "Auto",
  "theme.light": "Light",
  "theme.dark": "Dark",
  "accent.title": "Color",
  "accent.custom": "Custom color",
  "account.title": "Account",
  "account.intro":
    "Sign up to sync your diary across devices. Without an account it stays on this device.",
  "account.email": "Email",
  "account.password": "Password",
  "account.logIn": "Log in",
  "account.signUp": "Sign up",
  "account.synced": "Synced {time}",
  "account.logOut": "Log out",
  "account.delete": "Delete account",
  "account.cancel": "Cancel",
  "account.deleteConfirm": "Enter your password to delete the account and all its data.",
  "account.wrong": "Wrong email or password.",
  "account.taken": "This email already has an account.",
  "account.invalid": "Check the email; the password needs 8 characters.",
  "account.offline": "No connection to the server.",
  "account.failed": "Something went wrong. Try again.",
  "account.unsynced": "Some changes are not synced yet. Go online and try again.",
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
  "food.search": "Lebensmittel suchen",
  "food.scan": "Barcode scannen",
  "food.recent": "Was du einträgst, erscheint hier.",
  "food.new": "Neues Lebensmittel",
  "food.name": "Name",
  "food.per100g": "Pro 100 g",
  "food.kcal": "{kcal} kcal",
  "food.grams": "Menge in g",
  "food.add": "Eintragen",
  "food.save": "Speichern",
  "food.delete": "Löschen",
  "water.title": "Wasser",
  "water.of": "von {l} l",
  "water.add": "+{ml} ml",
  "water.undo": "Rückgängig",
  "water.entries": { one: "{count} Glas", other: "{count} Gläser" },
  "weight.title": "Gewicht",
  "weight.kg": "Gewicht in kg am {day}",
  "weight.empty": "Trag dein Gewicht ein, um hier den Verlauf zu sehen.",
  "weight.month": "Monat",
  "weight.halfYear": "6 Monate",
  "weight.year": "Jahr",
  "week.title": "Woche, Ø {kcal} kcal",
  "profile.title": "Profil",
  "body.title": "Körperdaten",
  "body.height": "Größe in cm",
  "body.born": "Geburtsjahr",
  "sex.female": "Weiblich",
  "sex.male": "Männlich",
  "activity.title": "Aktivität",
  "activity.low": "Wenig",
  "activity.light": "Leicht",
  "activity.medium": "Mittel",
  "activity.high": "Hoch",
  "aim.title": "Ziel",
  "aim.lose": "Abnehmen",
  "aim.keep": "Halten",
  "aim.gain": "Zunehmen",
  "goals.title": "Tagesziele",
  "goals.hint":
    "Vorschlag aus Körperdaten und letztem Gewicht. Gib einen Wert ein, um ihn zu überschreiben; leer bleibt der Vorschlag.",
  "goals.missing":
    "Trag Größe, Geburtsjahr, Geschlecht und Gewicht ein, um Vorschläge zu bekommen.",
  "goals.kcal": "Kalorien in kcal",
  "goals.protein": "Eiweiß in g",
  "goals.carbs": "Kohlenhydrate in g",
  "goals.fat": "Fett in g",
  "goals.waterMl": "Wasser in ml",
  "theme.title": "Darstellung",
  "theme.auto": "Automatisch",
  "theme.light": "Hell",
  "theme.dark": "Dunkel",
  "accent.title": "Farbe",
  "accent.custom": "Eigene Farbe",
  "account.title": "Konto",
  "account.intro":
    "Registriere dich, um dein Tagebuch zwischen Geräten zu synchronisieren. Ohne Konto bleibt es auf diesem Gerät.",
  "account.email": "E-Mail",
  "account.password": "Passwort",
  "account.logIn": "Anmelden",
  "account.signUp": "Registrieren",
  "account.synced": "Synchronisiert {time}",
  "account.logOut": "Abmelden",
  "account.delete": "Konto löschen",
  "account.cancel": "Abbrechen",
  "account.deleteConfirm": "Gib dein Passwort ein, um das Konto und alle Daten zu löschen.",
  "account.wrong": "E-Mail oder Passwort falsch.",
  "account.taken": "Für diese E-Mail gibt es schon ein Konto.",
  "account.invalid": "Prüfe die E-Mail; das Passwort braucht 8 Zeichen.",
  "account.offline": "Keine Verbindung zum Server.",
  "account.failed": "Etwas ist schiefgelaufen. Versuch es nochmal.",
  "account.unsynced":
    "Manche Änderungen sind noch nicht synchronisiert. Geh online und versuch es nochmal.",
};

const messages = { en, de };

export type Language = keyof typeof messages;

export const pickLanguage = (tags: readonly string[]): Language =>
  tags.map((tag) => tag.split("-")[0]).find((base) => base === "de" || base === "en") ?? "en";

export function translator(language: Language) {
  const number = new Intl.NumberFormat(language);
  return (key: Key, vars: Record<string, number | string> = {}) => {
    const message: Message = messages[language][key];
    const text =
      typeof message === "string" ? message : (vars.count === 1 && message.one) || message.other;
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
