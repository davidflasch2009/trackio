export const accents = [
  "#1f9d55",
  "#0a84ff",
  "#5e5ce6",
  "#bf5af2",
  "#ff375f",
  "#ff9f0a",
  "#30b0c7",
  "#8e8e93",
] as const;

export const palettes = {
  light: { bg: "#ffffff", surface: "#f3f4f2", line: "#e4e6e2", ink: "#17181a", dim: "#707276" },
  dark: { bg: "#000000", surface: "#151617", line: "#2a2c2e", ink: "#f4f5f3", dim: "#9a9ca0" },
};

export const colors = {
  protein: "#e5604f",
  carbs: "#e6a23c",
  fat: "#4f7be5",
  water: "#3a8ee6",
  danger: "#d93b3b",
};

// Font sizes are 15 px × 1.25ⁿ, line heights sit on a 4 px grid.
export const type = {
  caption: [12, 16],
  body: [15, 24],
  title: [19, 28],
  heading: [23, 32],
  number: [29, 36],
  day: [46, 48],
  hero: [57, 64],
} as const;

export const fit = (text: string, chars: number) => Math.min(1, chars / text.length);

export const mix = (a: string, b: string, t: number) =>
  "#" +
  [1, 3, 5]
    .map((i) =>
      Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
