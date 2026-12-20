import { Hsluv } from "hsluv@1.0.1";

// A theme's colors, the way they are made on tints.dev: one seed
// color per Skeleton color, spread into its 50 to 950 shades, written out
// in OKLCH. `shades` is tints.dev's palette (createSwatches in
// github.com/SimeonGriggs/tints.dev) with its defaults: "perceived" mode, no
// hue or saturation tweak, lightness from 100 to 0. The seed keeps its HSLuv
// hue and saturation through every shade and stands at its own stop exactly;
// each other stop takes the HSLuv lightness on the straight line from white
// (stop 0) through the seed to black (stop 1000).

export const STOPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
export type Stop = (typeof STOPS)[number];

// Each stop's color, "#RRGGBB".
export type Shades = Record<Stop, string>;

export type Seed = { hex: string; stop?: Stop };

export const SKELETON_COLORS = ["primary", "secondary", "tertiary", "success", "warning", "error", "surface"] as const;
export type SkeletonColor = (typeof SKELETON_COLORS)[number];

// tints.dev's reference palette, #1E70F6 at 500 in perceived mode, against
// which it picks a seed's stop.
const REFERENCE: Shades = {
  50: "#F0F6FE",
  100: "#E2ECFE",
  200: "#BFD7FC",
  300: "#98BEFB",
  400: "#679FF9",
  500: "#1E70F6",
  600: "#0A62F0",
  700: "#0854CE",
  800: "#0744A7",
  900: "#05347F",
  950: "#042458",
};

export function isStop(value: number): value is Stop {
  return (STOPS as readonly number[]).includes(value);
}

// "#RRGGBB" from "rrggbb" or "#rrggbb", or null.
export function hexColor(value: string): string | null {
  const match = /^#?([0-9a-f]{6})$/i.exec(value.trim());
  return match ? `#${match[1].toUpperCase()}` : null;
}

function rgb(hex: string): [number, number, number] {
  return [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as [number, number, number];
}

function linear(channel: number): number {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

// WCAG's relative luminance, 0 to 1.
export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map(linear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

// The stop whose reference shade is nearest the seed in luminance, as
// tints.dev's "auto" picks it. tints.dev also weighs its white and black
// ends (stops 0 and 1000); here a seed always lands on a shade.
export function seedStop(hex: string): Stop {
  const target = luminance(hex);
  return STOPS.reduce((best, stop) =>
    Math.abs(luminance(REFERENCE[stop]) - target) < Math.abs(luminance(REFERENCE[best]) - target) ? stop : best,
  );
}

function hsluv(hex: string): Hsluv {
  const color = new Hsluv();
  color.hex = hex.toLowerCase();
  color.hexToHsluv();
  return color;
}

export function shades({ hex, stop = seedStop(hex) }: Seed): Shades {
  const seed = hsluv(hex);
  const hue = Number.isNaN(seed.hsluv_h) ? 0 : seed.hsluv_h;
  const lightness = (at: Stop) =>
    at < stop ? 100 + (seed.hsluv_l - 100) * (at / stop) : seed.hsluv_l - seed.hsluv_l * ((at - stop) / (1000 - stop));
  return Object.fromEntries(
    STOPS.map((at) => {
      if (at === stop) return [at, hex];
      const color = new Hsluv();
      color.hsluv_h = hue;
      color.hsluv_s = Math.min(Math.max(seed.hsluv_s, 0), 100);
      color.hsluv_l = Math.min(Math.max(Math.round(lightness(at)), 0), 100);
      color.hsluvToHex();
      return [at, color.hex.toUpperCase()];
    }),
  ) as Shades;
}

// The color in Skeleton's notation, `oklch(62.35% 0.093 236.4deg)`; a gray
// has no hue.
export function oklch(hex: string): string {
  const [r, g, b] = rgb(hex).map(linear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675778 * s;
  const chroma = Math.hypot(a, bb);
  const percent = `${+(lightness * 100).toFixed(2)}%`;
  if (chroma < 0.001) return `oklch(${percent} 0 none)`;
  const hue = ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360;
  return `oklch(${percent} ${+chroma.toFixed(3)} ${+hue.toFixed(2)}deg)`;
}

// The text color a shade carries, its label: the color's own 950 ("dark") or
// 50 ("light"), whichever stands out more, as Skeleton's own themes pair them.
export function labelOn(colors: Shades, stop: Stop): "dark" | "light" {
  return contrastRatio(colors[stop], colors[950]) >= contrastRatio(colors[stop], colors[50]) ? "dark" : "light";
}

// One color's lines of a Skeleton theme: its shades, then the label on each.
export function themeColorLines(name: SkeletonColor, seed: Seed): string[] {
  const colors = shades(seed);
  const tokens = STOPS.map((stop) => `\t--color-${name}-${stop}: ${oklch(colors[stop])};`);
  const contrast = STOPS.map(
    (stop) => `\t--color-${name}-contrast-${stop}: var(--color-${name}-contrast-${labelOn(colors, stop)});`,
  );
  return [
    ...tokens,
    `\t--color-${name}-contrast-dark: var(--color-${name}-950);`,
    `\t--color-${name}-contrast-light: var(--color-${name}-50);`,
    ...contrast,
  ];
}
