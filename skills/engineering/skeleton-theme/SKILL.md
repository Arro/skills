---
name: skeleton-theme
description: Make a Skeleton theme from a picture (a Midjourney style, a set of paintings, a moodboard) or from seed colors. Use when the user wants a new Skeleton theme, a theme's colors or form (fonts, corners, borders, spacing) read off an image, or a theme's colors regenerated from its seeds.
---

# Skeleton theme

A theme here is a Skeleton preset copied verbatim with two things changed: its colors and its form.

- **Colors**: each of Skeleton's seven colors (primary, secondary, tertiary, success, warning, error, surface) comes from one **seed** hex, spread into the 50 to 950 shades the way tints.dev spreads it and written in OKLCH. Choosing the seeds is the craft; the scripts do the arithmetic.
- **Form**: everything in the theme that is not a color: its type, corners, edges and spacing. It is read off the picture by eye and set by hand, a dozen lines at most.

Scripts live in this skill's `scripts/` folder; run them with absolute paths from the project:

- `uv run scripts/image-palette.py <image> [count]`: the colors the image is made of, each an exact hex with its share and OKLCH lightness, chroma and hue. First the palette, most of the image first; then the accents, each hue band's share and most chromatic colors, where a small yellow or green shows beside the pink that fills the picture. With `--deeper <hex> …` in place of the count, it lists instead the image's colors of each hex's hue that sit a little **deeper**.
- `uv run scripts/image-where.py <image> <hex> … [--sheet out.png]`: where each color sits in the image. `--sheet` writes a picture to look at, one panel per color with only that color lit.
- `bun scripts/print-theme-colors.ts primary=31759B secondary=F2A83A … surface=7A746B`: the theme's color lines. A seed stands at the stop tints.dev picks for its lightness; `primary=31759B@500` pins it. Every color needs a seed. On stderr it prints what to judge the cast by: the surface's two backgrounds, its 50 and 950, then each color's **fill**, its 500, with the contrast of the label on it and its contrast against each background.
- `scripts/theme-lab.js`: the **lab**, a panel added to the project's open page from the browser, never run from the shell. Its head says how to add it.

## 1. Find the base

The project uses Skeleton (`@skeletonlabs/skeleton` in `package.json`). Settle three things:

- **Name**: one lowercase word, the user's choice. Ask if they gave none.
- **Base**: the preset the user names, else `cerberus`, so the theme the project wears now lends the new one none of its quirks. With seeds and no picture, the base is instead the theme the project wears now (its `data-theme`, and the theme import in its global CSS), whose form the new theme keeps. Skeleton's presets are `node_modules/@skeletonlabs/skeleton/src/themes/<name>.css`; a theme of the project's own is its own file.
- **Command**: if the project has its own seed command (mudge has `pnpm run theme:colors`, which its tests parse out of each theme's header), use it in place of `print-theme-colors.ts` throughout.

## 2. Read the picture

A Midjourney style (an `--sref` code, or a style id `0_<code>`) becomes a picture at `https://www.midjourney.com/styles/0_<code>`: open it in a browser, where the style's eight sample images sit in one grid, and take a screenshot cropped to that grid. Midjourney's image CDN answers direct downloads with a bot challenge, so the page is the way in.

Read the picture twice: once for color, once for form.

**Color**: look at the image, and run `image-palette.py` on it. Every seed is a hex from its palette or its accents, or one the user gives: the script holds the image's real colors, where a hex judged by eye drifts. When the image lacks a color a role needs (often a red for error), choose one that sits with the palette and say it was chosen, not found.

**Form**: look at how the picture is drawn, and answer each in a few words:

- how its shapes end: sharp, soft, or fully round;
- how heavy its line is: hairline, plain, thick, or flat fills with no line;
- how full it is: packed or airy;
- its lettering, where it has any; else the period, medium and mood its drawing suggests.

With seeds and no picture, the form stays the base's unless the user describes one.

## 3. Cast the seeds

Primary and surface carry the theme: cast them first, and spend most of the thought there.

- **primary**: the image's signature color, the one you'd name the picture by. It fills the buttons and marks the brand and the links.
- **surface**: the page itself. Its 50 is the light-mode background and its 950 the dark-mode one, and text and every other color sit on them. Pick the color from the image you'd be glad to look at as a whole page in both modes, one that lets primary stand out; judge it by the two backgrounds the script prints.
- **secondary**, **tertiary**: the next two distinct hues.
- **success** is a green, **warning** ideally a shade of yellow, **error** a red: taken from the image's own greens, yellows and reds where its accents have them.
- **Pin `@500`** on a seed that should itself be the fill. Unpinned, a light seed lands on 200 to 400 and its 500 comes out a deeper mid-tone, whose label can fall under 4.5:1 in either text color; a yellow goes brown. In a pastel picture, pin every seed.

Run the command on the cast and read each fill's line: its label reaches 4.5:1, and a fill under 3:1 against either background is named in the proposal. For a pinned fill under 3:1 against the light background, run `image-palette.py <image> --deeper <hex>` and set one of the picture's deeper colors of that hue beside the seed in the proposal, each with its fill's line, for the user to choose between. Offer the one that keeps the role's hue and its distance from the other roles: a deeper peach closes on the error's red, a deeper yellow turns orange. Where the list has no such color, the proposal says so. Then run `image-where.py --sheet` on the seeds and on each deeper color offered, and look at the sheet.

Done when every seed lights an **area** of the picture you can name off the sheet (a wall, a sky, a band of a rainbow), or is labeled chosen. A seed the sheet lights only as scattered edge pixels is a blend where two of the picture's colors meet: recast it to a color with an area, or label it chosen.

## 4. Set the form

Each answer from the picture sets one part of the form. A part the picture has no opinion on keeps the base's values.

| Part | Tokens | Range | Set by |
| --- | --- | --- | --- |
| **type** | `font-family`, `font-weight` and `letter-spacing` under `--typo-base--` and `--typo-heading--`; `--text-scaling`; the link's `--typo-anchor--text-decoration-line` and `-style` | any face the project can load; scaling 1 to 1.1 | its lettering, period, medium and mood |
| **corners** | `--radius-base` (buttons, inputs, chips), `--radius-container` (cards), `--corner-shape-base`, `--corner-shape-container` | base 0 to `9999rem` (a pill); container 0 to `2rem`, about twice base | how its shapes end |
| **edges** | `--default-border-width`, `--default-ring-width`, `--default-outline-width` | 1px to 3px | how heavy its line is |
| **spacing** | `--spacing` | `0.22rem` compact, `0.25rem`, `0.28rem` roomy | how full it is |

Go as far as the picture goes. Skeleton's own presets hardly move these tokens (nearly all share one radius and a 1px edge), so they show the token names, not the range.

- **Type**: the heading face carries the picture's character; the base face is read all day in tables and labels, so it stays plain. A theme names a font and loads nothing: each face is either one of the presets' system stacks or a web font the project loads the way it loads its others. In a Next app that is `next/font/google`, whose families and weights are listed in `node_modules/next/dist/compiled/@next/font/dist/google/font-data.json`; look the family up there before proposing it.
- **Corners**: `--corner-shape-*` shows only on elements wearing the `corner-shape-base` or `corner-shape-container` class, in browsers that have `corner-shape`. Say in the proposal whether the project wears them.
- **Spacing**: `--spacing` multiplies every numeric spacing and sizing utility (`p-4`, `gap-2`, `w-64`), so it zooms the whole layout: keep to the three steps.

Propose cast and form together, as two tables. Cast: role, hex, where in the image it comes from. Form: token, the base's value, the new value, what in the picture argues for it.

Where the project has a running dev server and you have a browser tool, put the **lab** on the project's real page too, with the project's files untouched. The lab (`scripts/theme-lab.js`) is a small panel that switches the page between the theme it wears and the **candidate**, between light and dark, and between the options of each choice the proposal leaves open. The real page wears the project's own markup, so what the user judges there is the theme.

1. Make the candidate in a scratch folder: `candidate.css`, the theme file as stage 5's steps 1 to 5 make it, under the selector `html[data-theme]`, which outranks the theme the page wears. A web font is named here by its family (`'Fredoka', sans-serif`); the project loads it only in stage 5.
2. Write `choices.css` for each choice left open (a deeper color offered beside a seed, a form value the picture argues two ways): one rule per option other than the candidate's own, `html[data-theme][data-lab-<choice>="<option>"] { … }`, holding the lines that differ. Choice and option are the names the lab shows, lowercased, each run of other characters a hyphen.
3. Copy `theme-lab.js` beside them and serve the folder on a free local port (`python3 -m http.server <port> --bind 127.0.0.1`).
4. On the project's open page, from the browser, set `window.themeLab` and add the script, as the head of `theme-lab.js` shows: the candidate's name, the stylesheets (the two files, and a stylesheet URL for each web font), and the choices, the candidate's own option first.
5. Put screenshots of the page in light and dark, taken with the lab's Scheme control, beside the two tables, and tell the user the lab is on the page to try. The page animates from one theme to the next: read a value or take a screenshot half a second after a switch. A lab with no Scheme control means the project has a light and dark switch of its own: use that.

The lab lives until the page is reloaded; adding the script again restores what was picked. Stop the server once the verdict is in.

Without a dev server or a browser, the tables stand alone.

Wait for the user's verdict before writing a file in the project.

## 5. Write the theme

1. Copy the base file into the folder holding the project's own themes (`app/themes/` in a Next app), as `<name>.css`, and rename its selector to `[data-theme='<name>']`. Where a candidate was shown, copy that in place of the base: it carries steps 2 to 5 as the user saw them, so those steps take in only what the verdict changed. An option picked in the lab is its rule's lines in `choices.css`.
2. Replace the base's run of `--color-<primary…surface>-*` lines with the command's output, exactly as printed.
3. Set `--color-root-bg-light` to `var(--color-surface-50)`, so the light page wears the surface.
4. Set `--typo-anchor--color-light` and `--typo-anchor--color-dark` to primary shades that reach 4.5:1 against surface 50 and surface 950 (usually 600 or 700 in light, 400 in dark). `shades` and `contrastRatio` in `scripts/theme-colors.ts` compute it.
5. Set the form's tokens to the values the verdict settled.
6. Load each web font the form names the way the project loads its fonts, and name it in the theme as that loader exposes it (the CSS variable `next/font` sets, the family of an `@font-face`).
7. Open the file with a comment: what the picture is, in a few words; the base it copies; any color chosen rather than found; each part of the form changed from the base; and the command with its seeds, so the colors can be printed again.
8. Wire it in the way the project wires its other themes: the CSS import, and any list, setting or test that names them. Which theme the project wears is the user's call: its `data-theme` changes when they say so.

Done when the project's tests pass, its color lines are the command's output byte for byte, and a page wearing the theme has been seen in light and dark, its fonts loaded and its radius and border width computed as the theme sets them (dev server and browser, where the project has them). For that look, set `data-theme` from the browser where the project wears another theme, and change the scheme with the project's own light and dark switch, else the browser tool's emulation of the system's scheme: Skeleton's components follow Tailwind's `dark` variant, which a `color-scheme` style on the page leaves where it was.
