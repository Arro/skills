// The theme lab: a small panel on the project's own page for judging a
// candidate theme before it is written. It is added from the browser, with
// the project's files untouched, and lives until the page is reloaded:
//
//   window.themeLab = {
//     name: "sherbet",
//     stylesheets: ["candidate.css", "choices.css", "https://fonts.googleapis.com/css2?family=Fredoka"],
//     choices: [{ label: "Primary", options: ["Pastel", "Deeper"] }],
//   };
//   document.head.append(
//     Object.assign(document.createElement("script"), { src: "http://127.0.0.1:<port>/theme-lab.js" }),
//   );
//
// stylesheets: the candidate (a whole theme under `html[data-theme]`), the
// choices, and one for each web font. A bare file name is read from beside
// this script. The Theme control turns them all off and on, so the candidate
// is seen against the theme the page wears.
//
// choices: one control each. The first option is the candidate's own. Picking
// another sets data-lab-<label>="<option>" on <html>, both lowercased with
// each run of other characters a hyphen, for a rule in the choices stylesheet
// to read: html[data-theme][data-lab-primary="deeper"] { ... }.
//
// Scheme forces light or dark by rewriting the page's prefers-color-scheme
// media rules, which Skeleton's components and its color-scheme hang off; a
// `color-scheme` style alone leaves those components behind. A page with no
// such rule has its own switch, and gets no Scheme control.
//
// The panel is drawn from the theme's own tokens (spacing, radius, border
// width, fonts, surface colors), so it wears whichever theme is on. Adding the
// script again replaces the panel and keeps what was picked.

(() => {
  const config = window.themeLab ?? {};
  const base = document.currentScript?.src || location.href;
  const root = document.documentElement;
  const STORE = "theme-lab";
  const FILLS = ["primary", "secondary", "tertiary", "success", "warning", "error", "surface"];

  const slug = (text) =>
    String(text)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  const title = (text) => text.charAt(0).toUpperCase() + text.slice(1);

  window.themeLabRemove?.();

  // The candidate, its choices and its fonts.
  const sheets = (config.stylesheets ?? []).map((href) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = new URL(href, base).href;
    document.head.append(link);
    return link;
  });

  // Scheme: the page's prefers-color-scheme media rules, each rewritten to
  // always or never hold, and put back as they were for "system".
  const FEATURE = /\(\s*prefers-color-scheme\s*:\s*(light|dark)\s*\)/g;
  const ALWAYS = "(min-width: 0px)";
  const NEVER = "(max-width: 0px)";
  const originals = new Map();

  function schemeRules() {
    const found = [];
    const walk = (rules) => {
      for (const rule of rules) {
        if (rule instanceof CSSMediaRule) {
          const original = originals.get(rule) ?? rule.media.mediaText;
          if (original.search(FEATURE) !== -1) {
            originals.set(rule, original);
            found.push(rule);
          }
        }
        if (rule.cssRules) walk(rule.cssRules);
      }
    };
    for (const sheet of document.styleSheets) {
      try {
        walk(sheet.cssRules);
      } catch {
        // Another origin's stylesheet: its rules are closed to the page.
      }
    }
    return found;
  }

  function applyScheme(scheme) {
    for (const rule of schemeRules()) {
      const original = originals.get(rule);
      const text =
        scheme === "system" ? original : original.replace(FEATURE, (_, named) => (named === scheme ? ALWAYS : NEVER));
      if (rule.media.mediaText !== text) rule.media.mediaText = text;
    }
  }

  // The controls: the theme, the scheme where the page follows the system's,
  // then each open choice.
  const controls = [
    {
      key: "theme",
      label: "Theme",
      options: [
        ["worn", title(root.dataset.theme || "current")],
        ["candidate", title(config.name || "candidate")],
      ],
      start: "candidate",
    },
  ];
  if (schemeRules().length > 0) {
    controls.push({
      key: "scheme",
      label: "Scheme",
      options: [
        ["system", "System"],
        ["light", "Light"],
        ["dark", "Dark"],
      ],
      start: "system",
    });
  }
  const choices = (config.choices ?? []).map((choice) => ({
    key: slug(choice.label),
    label: choice.label,
    options: choice.options.map((option) => [slug(option), option]),
    start: slug(choice.options[0]),
  }));
  controls.push(...choices);

  // What was picked, kept for this tab so adding the script again restores it.
  const state = { open: "yes" };
  for (const control of controls) state[control.key] = control.start;
  try {
    const stored = JSON.parse(sessionStorage.getItem(STORE) || "{}");
    if (stored.open === "no") state.open = "no";
    for (const control of controls) {
      if (control.options.some(([value]) => value === stored[control.key])) state[control.key] = stored[control.key];
    }
  } catch {
    // No storage, or nothing readable in it: the starting choices stand.
  }

  // The panel, in a shadow root so the page's styles and its own stay apart.
  const host = document.createElement("theme-lab");
  const shadow = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = `
    :host {
      --s: var(--spacing, 0.25rem);
      --edge: var(--default-border-width, 1px);
      --ink: light-dark(var(--color-surface-950, #111), var(--color-surface-50, #f5f5f5));
      --paper: light-dark(var(--color-surface-100, #f5f5f5), var(--color-surface-900, #222));
      --line: light-dark(var(--color-surface-300, #ccc), var(--color-surface-700, #555));
      position: fixed;
      right: calc(var(--s) * 4);
      bottom: calc(var(--s) * 4);
      z-index: 2147483647;
      font-family: var(--typo-base--font-family, system-ui);
      font-size: 1rem;
      line-height: 1.5;
      color: var(--ink);
    }
    * { box-sizing: border-box; margin: 0; }
    [hidden] { display: none !important; }
    button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
    button:focus-visible { outline: var(--default-outline-width, 1px) solid var(--color-primary-500, currentColor); outline-offset: 2px; }
    .open, .panel {
      background: var(--paper);
      border: var(--edge) solid var(--line);
      box-shadow: 0 10px 30px rgb(0 0 0 / 0.25);
    }
    .open { padding: calc(var(--s) * 2) calc(var(--s) * 4); border-radius: var(--radius-base, 0.375rem); }
    .panel {
      display: flex;
      flex-direction: column;
      gap: calc(var(--s) * 4);
      width: calc(var(--s) * 96);
      max-width: calc(100vw - var(--s) * 8);
      max-height: calc(100vh - var(--s) * 8);
      overflow-y: auto;
      padding: calc(var(--s) * 4);
      border-radius: var(--radius-container, 0.75rem);
    }
    header { display: flex; align-items: center; justify-content: space-between; gap: calc(var(--s) * 4); }
    h2 {
      font-family: var(--typo-heading--font-family, inherit);
      font-weight: var(--typo-heading--font-weight, bold);
      font-size: 1.25rem;
    }
    .close { padding: 0 calc(var(--s) * 2); font-size: 1.25rem; line-height: 1; }
    .control { display: flex; flex-direction: column; gap: calc(var(--s) * 2); }
    .control[aria-disabled="true"] { opacity: 0.5; pointer-events: none; }
    .label { font-size: 0.75rem; }
    .options {
      display: flex;
      gap: calc(var(--s) * 2);
      padding: calc(var(--s) * 2);
      border: var(--edge) solid var(--line);
      border-radius: var(--radius-base, 0.375rem);
    }
    .options button {
      flex: 1;
      padding: calc(var(--s) * 1.5) calc(var(--s) * 3);
      border-radius: var(--radius-base, 0.375rem);
      white-space: nowrap;
    }
    .options button[aria-pressed="true"] { background: var(--ink); color: var(--paper); }
    .fills { display: flex; flex-wrap: wrap; gap: calc(var(--s) * 2); padding: 0; list-style: none; }
    .fills li { padding: calc(var(--s) * 1) calc(var(--s) * 2); border-radius: var(--radius-base, 0.375rem); font-size: 0.75rem; }
  `;

  const element = (tag, properties = {}, children = []) => {
    const node = Object.assign(document.createElement(tag), properties);
    node.append(...children);
    return node;
  };

  const opener = element("button", { className: "open", type: "button", textContent: "Theme lab" });
  const closer = element("button", { className: "close", type: "button", textContent: "\u00d7", ariaLabel: "Close" });
  const groups = controls.map((control) => {
    const buttons = control.options.map(([value, name]) => {
      const button = element("button", { type: "button", textContent: name });
      button.addEventListener("click", () => pick({ [control.key]: value }));
      return [value, button];
    });
    const group = element("div", { className: "control", role: "group", ariaLabel: control.label }, [
      element("span", { className: "label", textContent: control.label }),
      element(
        "div",
        { className: "options" },
        buttons.map(([, button]) => button),
      ),
    ]);
    return { control, group, buttons };
  });
  const fills = element(
    "ul",
    { className: "fills", ariaLabel: "Fills" },
    FILLS.map((role) => {
      const chip = element("li", { textContent: role });
      chip.style.background = `var(--color-${role}-500)`;
      chip.style.color = `var(--color-${role}-contrast-500)`;
      return chip;
    }),
  );
  const panel = element("section", { className: "panel", ariaLabel: "Theme lab" }, [
    element("header", {}, [element("h2", { textContent: "Theme lab" }), closer]),
    ...groups.map(({ group }) => group),
    fills,
  ]);
  opener.addEventListener("click", () => pick({ open: "yes" }));
  closer.addEventListener("click", () => pick({ open: "no" }));
  shadow.append(style, opener, panel);
  document.body.append(host);

  function apply() {
    const candidate = state.theme === "candidate";
    for (const link of sheets) link.disabled = !candidate;
    for (const choice of choices) {
      const own = state[choice.key] === choice.start;
      if (candidate && !own) root.setAttribute(`data-lab-${choice.key}`, state[choice.key]);
      else root.removeAttribute(`data-lab-${choice.key}`);
    }
    applyScheme(state.scheme ?? "system");

    opener.hidden = state.open === "yes";
    panel.hidden = state.open !== "yes";
    for (const { control, group, buttons } of groups) {
      const open = candidate || control.key === "theme" || control.key === "scheme";
      group.setAttribute("aria-disabled", String(!open));
      for (const [value, button] of buttons) button.setAttribute("aria-pressed", String(state[control.key] === value));
    }
  }

  function pick(change) {
    Object.assign(state, change);
    try {
      sessionStorage.setItem(STORE, JSON.stringify(state));
    } catch {
      // No storage: the choice still holds until the page is reloaded.
    }
    apply();
  }

  // A dev server swaps its stylesheet in on every edit, with its media rules
  // as written: force the scheme on the new one too.
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node instanceof HTMLLinkElement) {
          node.addEventListener("load", () => applyScheme(state.scheme ?? "system"), { once: true });
        }
      }
    }
    applyScheme(state.scheme ?? "system");
  });
  observer.observe(document.head, { childList: true });

  window.themeLabRemove = () => {
    observer.disconnect();
    applyScheme("system");
    for (const choice of choices) root.removeAttribute(`data-lab-${choice.key}`);
    for (const link of sheets) link.remove();
    host.remove();
    delete window.themeLabRemove;
  };

  apply();
})();
