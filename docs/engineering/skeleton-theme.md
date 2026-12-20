## What it does

`skeleton-theme` turns a picture (a Midjourney style, a set of paintings, a moodboard) into a [Skeleton](https://www.skeleton.dev) theme: its colors and its **form**, meaning its type, corners, edges and spacing. The colors come from seven **seeds**, one hex per Skeleton color (primary, secondary, tertiary, success, warning, error, surface), each spread into its 50 to 950 shades the way [tints.dev](https://www.tints.dev) spreads it and written in OKLCH. The form is read off how the picture is drawn: how its shapes end, how heavy its line is, how full it is, what its lettering looks like.

Every seed is a color the image really contains. A script reads the image's colors as exact hex values, and the [agent](https://www.aihero.dev/ai-coding-dictionary/agent) casts seeds from that list rather than estimating hex codes by eye. Whatever the picture has no opinion on is Skeleton's `cerberus` preset, copied verbatim, so the theme your project wears today lends the new one nothing.

## When to reach for it

Type `/skeleton-theme`, or the agent reaches for it automatically when a task fits:

| Situation | What happens |
| --- | --- |
| A picture you want a theme from | Colors and form read, both proposed, theme written after your verdict |
| A Midjourney style code | The style's page is opened, and its grid of sample images becomes the picture |
| Seed colors you already have | The picture is skipped; seeds go straight to the shades, and the form stays your current theme's |
| A theme whose seeds need changing | The command in its header prints the colors again |

## Prerequisites

- A project on Skeleton (`@skeletonlabs/skeleton`), whose presets the theme copies.
- `bun` and `uv` on the machine: the shade script runs under `bun`, the two image scripts under `uv` (Pillow comes with it).
- To see the theme on your own page before anything is written: the project's dev server running, and an agent that can drive a browser.

## Casting the seeds

The craft is the cast: which of the image's colors plays which role. Primary and surface carry the theme. Primary is the color you'd name the picture by. Surface is the page itself, light and dark, so it is cast by asking whether you'd want to read a whole page on it; the shade script prints its two backgrounds to judge by. Secondary and tertiary are the next distinct hues; success is a green, warning ideally a yellow, error a red. A color the image lacks (often the red for error) is chosen to sit with the palette and labeled as chosen.

The palette script lists the image's colors twice: by share of the image, then as accents by hue, so the small yellow or green a role needs still shows in a picture that is mostly pink. A second script says where each seed sits in the picture, and draws a sheet that lights one color at a time, so every seed comes with an area of the picture you can check. A color that shows only where two others meet is a blend, and is labeled as chosen.

A seed can be **pinned** so that it is the filled button itself. Left unpinned, a light seed gives a deeper mid-tone button that neither dark nor light text reads well on, and a yellow turns brown; in a pastel picture every seed is pinned. The shade script prints each button's contrast with its label and with both page backgrounds, so the trade is in numbers. Where a pinned button is still faint on the light page, the proposal sets one of the picture's **deeper** colors of the same hue beside it, and you choose between them.

## Setting the form

| Read off the picture | Sets |
| --- | --- |
| Its lettering, period, medium and mood | The heading and body fonts |
| How its shapes end | The corner radius of buttons, inputs and cards |
| How heavy its line is | The width of borders, rings and outlines |
| How full it is | The spacing, which zooms the whole layout |

A value the picture has no opinion on stays the base's. A theme names a font and loads nothing, so each font is one your project can load, and loading it is part of writing the theme.

## The verdict

You see the cast and the form as two tables before anything is written: each seed beside where it comes from in the picture, each form value beside what in the picture argues for it. With a dev server running and a browser to hand, the candidate also goes on your project's real page, with a **lab** beside it: a small panel that switches the page between the theme it wears and the candidate, between light and dark, and between the options of any choice the proposal leaves open (a deeper pink against the pastel one, two spacings). Your files stay untouched. The real page wears your own markup, so what you judge is the theme, and an open choice is settled by looking at it, where a table asks you to imagine it. The lab is drawn from the theme's own spacing, corners and fonts, so it wears whichever theme is on.

After your verdict the theme is written and wired in beside the ones you have. Your project goes on wearing its current theme until you say to switch.

## Common questions

**Why does it start from cerberus and not the theme my project wears now?**

A worn theme carries quirks you stop seeing (a wavy link underline, pure black text), and a copy would carry them into every new theme. Name a base to override it. With seed colors and no picture, the base is your current theme, since its form is what the new one keeps.

**Why not just pick colors from the picture by eye?**

A hex judged by looking drifts from what the image holds. The palette script gives each color's exact hex, its share of the image, and its lightness, chroma and hue, so the seeds are the image's own colors.

**Where is the lab, and why did it go?**

It is added to the page in the browser the agent drives, so it shows there and in no other window, and a reload drops it. Nothing of it is in your project. Ask, and it goes back on the page with what you had picked.

**Can I change one color later?**

Yes. The theme's header records the command and its seeds; change one seed and run it again.

## It's working if

- The seed table names an area of the picture for every color, or says plainly that a color was chosen.
- The form table gives a reason from the picture for every value it changes.
- Where a dev server is running, you have switched your own page between its current theme and the candidate, light and dark, before any file is written.
- The new theme looks like the picture in both light and dark mode, in the fonts it names, on a page background you're glad to read on.
- Changing a seed in the header's command and running it again reproduces the theme's colors with only that color changed.

## Where it fits

A reach-for-it-anytime standalone. Pairs with [gpt-image-2](https://aihero.dev/skills-gpt-image-2) when the reference picture has yet to be made, and with [prototype](https://aihero.dev/skills-prototype) when the question is how the theme sits on a UI that doesn't exist yet. For the map over the whole set, see [ask-matt](https://aihero.dev/skills-ask-matt).
