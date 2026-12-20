import {
  contrastRatio,
  hexColor,
  isStop,
  labelOn,
  oklch,
  type Seed,
  SKELETON_COLORS,
  type SkeletonColor,
  seedStop,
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
// pins one instead. Every color is needed. The color lines are all of
// stdout. What to judge the cast by goes to stderr: the surface's two
// backgrounds, its 50 and 950, then one line per color, its filled button:
// where the seed stands, the 500 that gives, the label on that 500 with its
// contrast, and the 500's contrast against each background.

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

const ratio = (a: string, b: string) => `${contrastRatio(a, b).toFixed(1)}:1`;
for (const name of SKELETON_COLORS) {
  const { hex, stop } = seeds.get(name)!;
  const colors = shades({ hex, stop });
  const label = labelOn(colors, 500);
  console.error(
    `${name}: seed ${hex} ${stop ? `pinned at ${stop}` : `lands on ${seedStop(hex)}`}; ` +
      `500 ${colors[500]}, ${label} label ${ratio(colors[500], colors[label === "dark" ? 950 : 50])}; ` +
      `on the light background ${ratio(colors[500], surface[50])}, on the dark ${ratio(colors[500], surface[950])}`,
  );
}
