export const accents = [
  "#1f9d55",
  "#0a84ff",
  "#5e5ce6",
  "#bf5af2",
  "#ff9f0a",
  "#30b0c7",
  "#8e8e93",
] as const;

export const palettes = {
  light: { bg: "#ffffff", surface: "#f3f4f2", line: "#e4e6e2", ink: "#17181a", dim: "#707276" },
  dark: { bg: "#000000", surface: "#151617", line: "#2a2c2e", ink: "#f4f5f3", dim: "#9a9ca0" },
};

export const colors = {
  protein: "#9166e0",
  carbs: "#e6a23c",
  fat: "#4f7be5",
  water: "#3a8ee6",
  danger: "#d93b3b",
  burned: "#ef7d3c",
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

export type Hsl = [hue: number, saturation: number, lightness: number];

export const hslMax: Hsl = [360, 100, 100];

export const hex = ([h, s, l]: Hsl) => {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const channel = (n: number) => {
    const k = (n + h / 30) % 12;
    const v = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(v * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return "#" + channel(0) + channel(8) + channel(4);
};

export const hslOf = (color: string): Hsl => {
  const channel = (i: number) => parseInt(color.slice(i, i + 2), 16) / 255;
  const [r, g, b] = [channel(1), channel(3), channel(5)];
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  const l = max - d / 2;
  const s = d && d / (1 - Math.abs(2 * l - 1));
  const h = !d ? 0 : max === r ? (g - b) / d + 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round((h * 60) % 360), Math.round(s * 100), Math.round(l * 100)];
};

const gradient = (stops: Hsl[]) => `linear-gradient(to right, ${stops.map(hex).join(", ")})`;

export const channels = ["hue", "saturation", "lightness"] as const;

export const tracks = ([h, s, l]: Hsl) => ({
  hue: gradient([0, 60, 120, 180, 240, 300, 360].map((x): Hsl => [x, s, l])),
  saturation: gradient([
    [h, 0, l],
    [h, 100, l],
  ]),
  lightness: gradient([
    [h, s, 0],
    [h, s, 50],
    [h, s, 100],
  ]),
});

export const held = (state: Hsl, color: string) => (hex(state) === color ? state : hslOf(color));
