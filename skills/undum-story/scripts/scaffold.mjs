#!/usr/bin/env node
// Create a new Undum story from the skill's templates.
//
//   node skills/undum-story/scripts/scaffold.mjs --slug my-story --title "My Story" \
//        --author "Name" [--blurb "..."] [--credit "..."] [--lang en] [--theme NAME] [--root .]
//
// Writes games/<slug>.html and games/media/games/<slug>/<slug>.game.js.
// --theme sets undum.game.theme to one of games/media/css/themes/NAME.css.
// Refuses to overwrite existing files. Exit code 1 on any error.

import { readFileSync, writeFileSync, existsSync, mkdirSync, symlinkSync, readdirSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

const here = dirname(fileURLToPath(import.meta.url));
const assets = join(here, "..", "assets");

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) fail(`unexpected argument: ${a}`);
    const key = a.slice(2);
    const val = argv[i + 1];
    if (val === undefined || val.startsWith("--")) fail(`--${key} needs a value`);
    out[key] = val;
    i++;
  }
  return out;
}

function fail(msg) {
  console.error(`✗ ${msg}`);
  process.exit(1);
}

const escHtml = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
   .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
// For text placed inside a double-quoted JS string that holds HTML.
const escJsHtml = (s) => escHtml(s).replace(/\\/g, "\\\\");
const oneLine = (s) => s.replace(/[\r\n]+/g, " ");

const args = parseArgs(process.argv.slice(2));
for (const req of ["slug", "title", "author"]) {
  if (!args[req]) fail(`--${req} is required`);
}
const slug = args.slug;
if (!/^[a-z0-9][a-z0-9_-]*$/.test(slug)) {
  fail(`--slug must be lowercase letters, digits, '-' or '_' (got "${slug}")`);
}
const lang = args.lang || "en";
const root = resolve(args.root || ".");
const gamesDir = join(root, "games");
if (!existsSync(join(gamesDir, "media", "js", "undum.js"))) {
  // A --root elsewhere with no engine of its own: link the engine in from
  // the repository this skill lives in, so the story plays without copying it.
  const repoMedia = resolve(here, "..", "..", "..", "games", "media");
  if (!existsSync(join(repoMedia, "js", "undum.js"))) {
    fail(`no games/media/js/undum.js under ${root}, and no Undum checkout next to the skill to link from`);
  }
  const mediaDir = join(gamesDir, "media");
  mkdirSync(mediaDir, { recursive: true });
  for (const d of ["js", "css", "img"]) {
    const link = join(mediaDir, d);
    if (!existsSync(link)) symlinkSync(relative(mediaDir, join(repoMedia, d)), link);
  }
  console.log(`ℹ Linked the Undum engine into ${mediaDir}`);
}

let langScript = "";
if (lang !== "en") {
  const langFile = join(gamesDir, "media", "js", "lang", `${lang}.js`);
  if (!existsSync(langFile)) {
    fail(`no interface translation for "${lang}" (expected ${langFile})`);
  }
  langScript = `\n    <script type="text/javascript" src="media/js/lang/${lang}.js"></script>`;
}

const theme = args.theme;
if (theme !== undefined) {
  if (!/^[a-z0-9-]+$/.test(theme)) {
    fail(`--theme must be lowercase letters, digits and hyphens (got "${theme}")`);
  }
  const themesDir = join(gamesDir, "media", "css", "themes");
  if (!existsSync(join(themesDir, `${theme}.css`))) {
    const have = existsSync(themesDir)
      ? readdirSync(themesDir).filter((f) => f.endsWith(".css")).map((f) => f.slice(0, -4))
      : [];
    fail(`no theme "${theme}" (expected ${join(themesDir, theme + ".css")}); themes here: ${have.join(", ") || "none"}`);
  }
}

const htmlOut = join(gamesDir, `${slug}.html`);
const jsDir = join(gamesDir, "media", "games", slug);
const jsOut = join(jsDir, `${slug}.game.js`);
for (const f of [htmlOut, jsOut]) {
  if (existsSync(f)) fail(`${f} already exists; not overwriting`);
}

const title = oneLine(args.title);
const author = oneLine(args.author);
const shortTitle = title.length > 24 ? title.slice(0, 23) + "…" : title;
const vars = {
  LANG: escHtml(lang),
  TITLE: escHtml(title),
  SHORT_TITLE: escHtml(shortTitle),
  AUTHOR: escHtml(author),
  BLURB: escHtml(oneLine(args.blurb || "")),
  CREDIT: args.credit ? " " + escHtml(oneLine(args.credit)) : "",
  YEAR: String(new Date().getFullYear()),
  SLUG: slug,
  LANG_SCRIPT: langScript,
};
const fill = (tpl, v) => tpl.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (k in v ? v[k] : m));

const html = fill(readFileSync(join(assets, "story.html"), "utf8"), vars);
let js = fill(readFileSync(join(assets, "story.game.js"), "utf8"), {
  TITLE: escJsHtml(title),
  AUTHOR: escJsHtml(author),
  TITLE_TEXT: title,
  AUTHOR_TEXT: author,
  UUID: randomUUID(),
});
if (theme !== undefined) {
  const commented = '// undum.game.theme = "night";';
  if (!js.includes(commented)) fail("story.game.js template has no theme line to fill in");
  js = js.replace(commented, `undum.game.theme = "${theme}";`);
}

const leftover = (html + js).match(/\{\{[A-Z_]+\}\}/);
if (leftover) fail(`template placeholder left unfilled: ${leftover[0]}`);

mkdirSync(jsDir, { recursive: true });
writeFileSync(htmlOut, html);
writeFileSync(jsOut, js);
console.log(`✓ Created ${htmlOut}`);
console.log(`✓ Created ${jsOut}`);
if (theme !== undefined) console.log(`ℹ Theme: ${theme}`);
console.log(`ℹ Next: write the story, then run: node skills/undum-story/scripts/check_story.mjs ${relative(process.cwd(), htmlOut)}`);
