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

// A Skeleton theme's color lines, from one seed per color spread into
// shades as tints.dev spreads them (theme-colors.ts):
//
//   bun print-theme-colors.ts primary=31759B secondary=F2A83A tertiary=157F8F \
//     success=63947C warning=FFC537 error=C2452D surface=7A746B
//
// Each seed stands at the stop tints.dev picks for it; `primary=31759B@500`
// pins one instead. Every color is needed. The surface's two backgrounds, its
// 50 and 950, go to stderr.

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

const surface = shades(seeds.get("surface")!);
console.error(
  `Surface backgrounds: light ${surface[50]} ${oklch(surface[50])}, dark ${surface[950]} ${oklch(surface[950])}`,
);
