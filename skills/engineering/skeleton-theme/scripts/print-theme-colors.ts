import {
  hexColor,
  isStop,
  oklch,
  type Seed,
  SKELETON_COLORS,
  type SkeletonColor,
  shades,
  themeColorLines,
} from "./theme-colors";

// A Skeleton theme's colour lines, from one seed per colour spread into
// shades as tints.dev spreads them (theme-colors.ts):
//
//   bun print-theme-colors.ts primary=31759B secondary=F2A83A tertiary=157F8F \
//     success=63947C warning=FFC537 error=C2452D surface=7A746B
//
// Each seed stands at the stop tints.dev picks for it; `primary=31759B@500`
// pins one instead. Every colour is needed. A surface that does not run from
// near white to near black is reported on stderr.

function seed(arg: string): [SkeletonColor, Seed] {
  const match = /^(\w+)=#?([0-9a-f]{6})(?:@(\d+))?$/i.exec(arg);
  const name = match?.[1] as SkeletonColor | undefined;
  const hex = match && hexColor(match[2]);
  const stop = match?.[3] === undefined ? undefined : Number(match[3]);
  if (!name || !SKELETON_COLORS.includes(name) || !hex || (stop !== undefined && !isStop(stop))) {
    throw new Error(`Not a seed: ${arg} (expected <${SKELETON_COLORS.join("|")}>=<rrggbb>[@<stop>])`);
  }
  return [name, { hex, stop: stop as Seed["stop"] }];
}

const seeds = new Map(process.argv.slice(2).map(seed));
const missing = SKELETON_COLORS.filter((name) => !seeds.has(name));
if (missing.length) throw new Error(`No seed for ${missing.join(", ")}.`);

console.log(SKELETON_COLORS.flatMap((name) => themeColorLines(name, seeds.get(name)!)).join("\n"));

// [lightness 0 to 100, chroma] of an `oklch(…)` string.
function lightnessAndChroma(color: string): [number, number] {
  const [, lightness, chroma] = /oklch\(([\d.]+)% ([\d.]+)/.exec(color)!;
  return [Number(lightness), Number(chroma)];
}

const surface = shades(seeds.get("surface")!);
const [lightestLightness, lightestChroma] = lightnessAndChroma(oklch(surface[50]));
const [darkestLightness, darkestChroma] = lightnessAndChroma(oklch(surface[950]));
if (lightestLightness < 95 || darkestLightness > 20 || lightestChroma > 0.01 || darkestChroma > 0.01) {
  console.error(
    `Surface is coloured: 50 is ${oklch(surface[50])}, 950 is ${oklch(surface[950])} ` +
      "(near white and near black want 50 at 95% or lighter, 950 at 20% or darker, both at chroma 0.01 or less).",
  );
}
