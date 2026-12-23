#!/usr/bin/env node
// Check an Undum theme's settings without a browser.
//
//   node skills/undum-story/scripts/check_theme.mjs NAME [--root .]
//
// Reads games/media/css/themes/NAME.css over the defaults at the top of
// games/media/css/undum.css and reports:
//   - text contrast against its background, as WCAG ratios (4.5:1 is the
//     minimum for normal text; below it is an ERROR)
//   - --...-image settings holding a list of images (undum.css uses each in
//     a background shorthand with a colour, where a list is invalid and the
//     whole background disappears): ERROR
//   - url() inside a --setting (Chrome reads its path relative to undum.css,
//     not the theme file): WARN
//
// It only sees the settings. Extra rules in the theme (borders, a hover
// colour, a decorated capital) can change what players see, so still look at
// the theme in a browser. Exit code 1 if there is any ERROR.

import { readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";

const args = process.argv.slice(2);
const rootAt = args.indexOf("--root");
const root = resolve(rootAt >= 0 ? args[rootAt + 1] : ".");
const name = args.find((a, i) => !a.startsWith("--") && (rootAt < 0 || i !== rootAt + 1));
if (!name || !/^[a-z0-9-]+$/.test(name)) {
  console.error("usage: check_theme.mjs NAME [--root .]   (NAME: lowercase letters, digits, hyphens)");
  process.exit(1);
}
const cssDir = join(root, "games", "media", "css");
const themeFile = join(cssDir, "themes", `${name}.css`);
for (const f of [join(cssDir, "undum.css"), themeFile]) {
  if (!existsSync(f)) {
    console.error(`✗ no such file: ${f}`);
    process.exit(1);
  }
}

// Custom properties from every :root block, comments removed.
function settings(file) {
  const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const out = {};
  for (const block of css.matchAll(/:root\s*\{([^}]*)\}/g)) {
    for (const m of block[1].matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) out[m[1]] = m[2].trim();
  }
  return out;
}
const defaults = settings(join(cssDir, "undum.css"));
const own = settings(themeFile);
const s = { ...defaults, ...own };

let errors = 0, warns = 0;
const report = (level, msg) => {
  if (level === "ERROR") errors++;
  if (level === "WARN") warns++;
  console.log(`${level === "ERROR" ? "✗" : level === "WARN" ? "⚠" : "✓"} ${level === "OK" ? "" : level + " "}${msg}`);
};

// A top-level comma (outside brackets) means a list of values.
const hasTopLevelComma = (v) => {
  let depth = 0;
  for (const ch of v) {
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    else if (ch === "," && depth === 0) return true;
  }
  return false;
};
for (const [k, v] of Object.entries(own)) {
  if (/-image$/.test(k) && k !== "--toolbar-button-image" && hasTopLevelComma(v)) {
    report("ERROR", `${k} holds a list of images; use one image or gradient (a list empties the whole background)`);
  }
  if (/url\(/i.test(v) && !/url\(\s*["']?data:/i.test(v)) {
    report("WARN", `${k} uses url(); its path is read relative to undum.css, not ${name}.css. Put images in an ordinary rule instead`);
  }
}

// Colours: #rgb, #rrggbb, #rrggbbaa, rgb(), rgba(), and a few names.
const NAMED = { white: [255, 255, 255, 1], black: [0, 0, 0, 1], transparent: [0, 0, 0, 0] };
function colour(v) {
  if (!v) return null;
  v = v.trim().toLowerCase();
  if (NAMED[v]) return NAMED[v];
  let m = v.match(/^#([0-9a-f]{3,8})$/);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
    if (h.length !== 6 && h.length !== 8) return null;
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
  }
  m = v.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    if (p.length >= 3 && p.slice(0, 3).every((x) => !isNaN(x))) return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  }
  return null;
}
const over = (fg, bg) => fg.slice(0, 3).map((c, i) => c * fg[3] + bg[i] * (1 - fg[3])).concat(1);
const lum = (c) => {
  const [r, g, b] = c.slice(0, 3).map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

// [what, text setting, background setting, level when below 4.5]
const PAIRS = [
  ["story text", "--ink", "--text-panel-bg", "ERROR"],
  ["first line of a passage", "--ink-strong", "--text-panel-bg", "ERROR"],
  ["headings", "--heading-ink", "--text-panel-bg", "ERROR"],
  ["links in the story", "--link", "--text-panel-bg", "ERROR"],
  ["title card text", "--title-ink", "--text-panel-bg", "ERROR"],
  ["\"click to begin\"", "--muted-ink", "--text-panel-bg", "ERROR"],
  ["side-panel text", "--ink", "--tools-bg", "ERROR"],
  ["side-panel links", "--link", "--tools-bg", "ERROR"],
  ["small print under the story", "--legal-ink", "--page-bg", "ERROR"],
  ["Save/Erase buttons", "--button-ink", "--accent", "ERROR"],
  ["buttons on hover", "--button-ink", "--accent-light", "WARN"],
];
console.log(`Theme "${name}": contrast of its settings (4.5:1 minimum for normal text)`);
for (const [what, fgKey, bgKey, level] of PAIRS) {
  const bg = colour(s[bgKey]);
  let fg = colour(s[fgKey]);
  if (!bg || bg[3] < 1 || !fg) {
    report("WARN", `${what}: can't work out ${!fg ? fgKey : bgKey} (${!fg ? s[fgKey] : s[bgKey]}); check it in a browser`);
    continue;
  }
  if (fg[3] < 1) fg = over(fg, bg);
  const r = ratio(fg, bg);
  const line = `${what}: ${r.toFixed(2)}:1 (${fgKey} on ${bgKey})`;
  if (r >= 4.5) report("OK", line);
  else report(level, level === "WARN" ? `${line}; fine only if the theme overrides the hover rule` : line);
}
if (!own["--toolbar-image"] || own["--toolbar-image"] === "none") {
  console.log("ℹ The phone toolbar and menu are drawn with images by default; if the theme sets them to none, give #toolbar and #menu a background-color in an ordinary rule.");
}
console.log(errors ? `✗ ${errors} error(s), ${warns} warning(s)` : `✓ no errors, ${warns} warning(s)`);
process.exit(errors ? 1 : 0);
