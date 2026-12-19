---
name: skeleton-theme
description: Make a Skeleton theme from a picture (a Midjourney compilation, a set of paintings, a moodboard) or from seed colours. Use when the user wants a new Skeleton theme, theme colours read off an image, or a theme's colours regenerated from its seeds.
---

# Skeleton theme

A theme here is a Skeleton preset copied verbatim with only its colours changed. Each of Skeleton's seven colours (primary, secondary, tertiary, success, warning, error, surface) comes from one **seed** hex, spread into the 50 to 950 shades the way tints.dev spreads it and written in OKLCH. Choosing the seeds is the craft; the scripts do the arithmetic.

Scripts live in this skill's `scripts/` folder; run them with absolute paths from the project:

- `uv run scripts/image-palette.py <image> [count]`: the colours the image is made of, most of the image first, each as an exact hex with its share and OKLCH lightness and chroma.
- `bun scripts/print-theme-colors.ts primary=31759B secondary=F2A83A … surface=7A746B`: the theme's colour lines. A seed stands at the stop tints.dev picks for its lightness; `primary=31759B@500` pins it. Every colour needs a seed. It warns on stderr when the surface is coloured.

## 1. Find the base

The project uses Skeleton (`@skeletonlabs/skeleton` in `package.json`). Settle three things:

- **Name**: one lowercase word, the user's choice. Ask if they gave none.
- **Base**: the preset the user names, else the theme the project wears now (its `data-theme`, and the theme import in its global CSS), else `cerberus`. Skeleton's presets are `node_modules/@skeletonlabs/skeleton/src/themes/<name>.css`; a theme of the project's own is its own file.
- **Command**: if the project has its own seed command (mudge has `pnpm run theme:colors`, which its tests parse out of each theme's header), use it in place of `print-theme-colors.ts` throughout.

## 2. Read the picture

Look at the image, and run `image-palette.py` on it. Every seed is a hex from that palette or one the user gives: the palette holds the image's real colours, where a hex judged by eye drifts. When the image lacks a colour a role needs (often a red for error), choose one that sits with the palette and say it was chosen, not found.

## 3. Cast the seeds

- **primary**: the image's signature colour, the one you'd name the picture by.
- **secondary**, **tertiary**: the next two distinct hues.
- **success**, **warning**, **error**: keep their meaning (a green, a gold or yellow, a red), taken from the image's own greens, golds and reds where it has them.
- **surface**: a near-neutral from the image (a warm stone grey, a sand grey), so its shades run from near white at 50 to near black at 950. A coloured surface is for when the user asks for one; otherwise, when the script warns, pick a greyer seed.
- **Pin `@500`** on a seed that should itself be the filled button and brand colour. Unpinned, a light seed lands on 200 or 300, and its 500 comes out darker than the seed.

Propose the cast as a table: role, hex, where in the image it comes from. Wait for the user's verdict before writing the file.

## 4. Write the theme

1. Copy the base file into the folder holding the project's own themes (`app/themes/` in a Next app), as `<name>.css`, and rename its selector to `[data-theme='<name>']`.
2. Replace the base's run of `--color-<primary…surface>-*` lines with the command's output, exactly as printed.
3. Set `--color-root-bg-light` to `var(--color-surface-50)`, so the light page wears the surface.
4. Set `--typo-anchor--color-light` and `--typo-anchor--color-dark` to primary shades that reach 4.5:1 against surface 50 and surface 950 (usually 600 or 700 in light, 400 in dark). `shades` and `contrastRatio` in `scripts/theme-colors.ts` compute it.
5. Open the file with a comment: what the picture is, in a few words; the base it copies; any colour chosen rather than found; and the command with its seeds, so the colours can be printed again.
6. Wire it in the way the project wires its other themes: the CSS import, and any list, setting or test that names them.

Done when the project's tests pass, its colour lines are the command's output byte for byte, and a page wearing the theme has been seen in light and dark (dev server and browser, where the project has them).
