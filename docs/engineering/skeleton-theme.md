## What it does

`skeleton-theme` turns a picture (a Midjourney compilation, a set of paintings, a moodboard) into a [Skeleton](https://www.skeleton.dev) theme. The whole theme comes from seven **seeds**, one hex per Skeleton color (primary, secondary, tertiary, success, warning, error, surface), each spread into its 50 to 950 shades the way [tints.dev](https://www.tints.dev) spreads it and written in OKLCH.

Every seed is a color the image really contains. A script reads the image's palette as exact hex values, and the [agent](https://www.aihero.dev/ai-coding-dictionary/agent) casts seeds from that list rather than estimating hex codes by eye. Everything but the colors is a Skeleton preset, copied verbatim.

## When to reach for it

Type `/skeleton-theme`, or the agent reaches for it automatically when a task fits:

| Situation | What happens |
| --- | --- |
| A picture you want a theme from | Palette read, seeds proposed, theme written after your verdict |
| Seed colors you already have | The palette step is skipped; seeds go straight to the shades |
| A theme whose seeds need changing | The command in its header prints the colors again |

## Prerequisites

- A project on Skeleton (`@skeletonlabs/skeleton`), whose presets the theme copies.
- `bun` and `uv` on the machine: the shade script runs under `bun`, the palette script under `uv` (Pillow comes with it).

## Casting the seeds

The craft is the cast: which of the image's colors plays which role. Primary and surface carry the theme. Primary is the color you'd name the picture by. Surface is the page itself, light and dark, so it is cast by asking whether you'd want to read a whole page on it; the shade script prints its two backgrounds to judge by. Secondary and tertiary are the next distinct hues; success is a green, warning ideally a yellow, error a red. A color the image lacks (often the red for error) is chosen to sit with the palette and labeled as chosen. You see the cast as a table, each seed beside where it comes from in the picture, before anything is written.

## Common questions

**Why not just pick colors from the picture by eye?**

A hex judged by looking drifts from what the image holds. The palette script gives each color's exact hex, its share of the image, and its lightness and chroma, so the seeds are the image's own colors.

**Can I change one color later?**

Yes. The theme's header records the command and its seeds; change one seed and run it again.

## It's working if

- The seed table names a place in the picture for every color, or says plainly that a color was chosen.
- The new theme looks like the picture in both light and dark mode, on a page background you're glad to read on.
- Changing a seed in the header's command and running it again reproduces the theme's colors with only that color changed.

## Where it fits

A reach-for-it-anytime standalone. Pairs with [gpt-image-2](https://aihero.dev/skills-gpt-image-2) when the reference picture has yet to be made, and with [prototype](https://aihero.dev/skills-prototype) when the question is how the theme sits on a UI that doesn't exist yet. For the map over the whole set, see [ask-matt](https://aihero.dev/skills-ask-matt).
