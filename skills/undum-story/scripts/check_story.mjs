#!/usr/bin/env node
// Static checker for an Undum story.
//
//   node skills/undum-story/scripts/check_story.mjs games/<slug>.html
//
// Loads the page's game script against a stand-in for the Undum API (no
// browser needed) and reports broken or unrecognised links, unknown actions,
// tags and quality groups, missing page elements, unreachable situations and
// missing endings. Exit code 1 if any ERROR is found.
//
// It reads link targets from content strings and from the source text of
// functions, so links assembled at runtime from variables can't be seen.
// Always play the story in a browser as well.

import { readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import vm from "node:vm";

// Undum's own link pattern (games/media/js/undum.js, linkRe).
const LINK_RE = /^([a-z0-9_-]+|\.)(\/([0-9a-z_-]+))?$/;
const REQUIRED_IDS = [
  "content", "title", "character_text_content", "qualities", "ui_library",
  "quality", "quality_group", "progress_bar", "turn_separator", "save", "erase",
];
const SITUATION_OPTS = new Set([
  "enter", "act", "exit", "optionText", "canView", "canChoose", "tags",
  "priority", "frequency", "displayOrder",
  // SimpleSituation only
  "heading", "actions", "choices", "minChoices", "maxChoices",
]);
const QUALITY_TYPES = [
  "QualityDefinition", "IntegerQuality", "NonZeroIntegerQuality",
  "NumericQuality", "WordScaleQuality", "FudgeAdjectivesQuality",
  "OnOffQuality", "YesNoQuality",
];

const findings = [];
const report = (level, where, msg) => findings.push({ level, where, msg });

// ---------------------------------------------------------------- HTML ----

const htmlPath = process.argv[2];
if (!htmlPath) {
  console.error("usage: check_story.mjs games/<slug>.html");
  process.exit(2);
}
if (!existsSync(htmlPath)) {
  console.error(`✗ no such file: ${htmlPath}`);
  process.exit(2);
}
// Blank out comments (keeping offsets) so commented-out markup is ignored.
const html = readFileSync(htmlPath, "utf8").replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, " "));
const htmlDir = dirname(resolve(htmlPath));

const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*(["'])(.*?)\\1`, "is"));
  return m ? m[2] : undefined;
};

// Return the inner HTML of the element whose opening tag starts at `start`,
// by counting nested tags of the same name.
function innerHtml(src, start, tagName) {
  const open = src.indexOf(">", start) + 1;
  const re = new RegExp(`<(/?)${tagName}\\b[^>]*>`, "gi");
  re.lastIndex = open;
  let depth = 1, m;
  while ((m = re.exec(src))) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return src.slice(open, m.index);
  }
  return src.slice(open);
}

// All elements with an id, so the checker can resolve $("#id").html().
const htmlById = new Map();
const htmlSituations = new Map();
for (const m of html.matchAll(/<([a-z][a-z0-9]*)\b([^>]*)>/gi)) {
  const [tag, tagName, attrs] = m;
  const id = attr(tag, "id");
  if (!id) continue;
  const inner = /^(hr|br|img|input|meta|link)$/i.test(tagName)
    ? "" : innerHtml(html, m.index, tagName);
  htmlById.set(id, inner);
  const cls = (attr(tag, "class") || "").split(/\s+/);
  if (tagName.toLowerCase() === "div" && cls.includes("situation")) {
    htmlSituations.set(id, {
      content: inner,
      tags: (attr(attrs, "data-tags") || "").split(/[\s,]+/).filter(Boolean),
      choices: (attr(attrs, "data-choices") || "").split(/[\s,]+/).filter(Boolean),
      heading: attr(attrs, "data-heading"),
      optionText: attr(attrs, "data-option-text"),
      dynamic: !!(attr(attrs, "data-can-view") || attr(attrs, "data-can-choose")),
    });
  }
}

for (const id of REQUIRED_IDS) {
  if (!htmlById.has(id)) {
    report("ERROR", "page", `missing element id="${id}" (copy it from assets/story.html)`);
  }
}

const scripts = [...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*(["'])(.*?)\1/gi)].map((m) => m[2]);
for (const s of scripts) {
  if (/^https?:/i.test(s)) continue;
  if (!existsSync(join(htmlDir, s))) report("ERROR", "page", `script not found: ${s}`);
}
if (!scripts.some((s) => /jquery[^/]*\.js$/i.test(s))) report("ERROR", "page", "jQuery is not loaded");
if (!scripts.some((s) => /(^|\/)undum\.js$/.test(s))) report("ERROR", "page", "undum.js is not loaded");
let gameScripts = scripts.filter((s) => !/^https?:|jquery|(^|\/)undum\.js$|\/lang\//i.test(s));
if (gameScripts.length > 1) gameScripts = gameScripts.filter((s) => /\.game\.js$/.test(s));
if (gameScripts.length !== 1) {
  report("ERROR", "page", `expected exactly one game script, found ${gameScripts.length}: ${gameScripts.join(", ") || "none"}`);
  finish();
}
const gamePath = join(htmlDir, gameScripts[0]);
if (!existsSync(gamePath)) finish();
const gameSrc = readFileSync(gamePath, "utf8");
const gameRel = gameScripts[0];

// ------------------------------------------------------ source scanning ----

gameSrc.split("\n").forEach((line, i) => {
  if (/\\[ \t]+$/.test(line)) {
    report("ERROR", `${gameRel}:${i + 1}`, "whitespace after a line-continuation backslash (syntax error)");
  }
});
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/.*$/gm, "$1");
const codeOnly = stripComments(gameSrc);
if (/Math\.random\s*\(/.test(codeOnly)) {
  report("WARN", gameRel, "uses Math.random(); saved games replay clicks, so use system.rnd instead");
}
if (/new\s+Date\s*\(|Date\.now\s*\(/.test(codeOnly)) {
  report("WARN", gameRel, "uses Date; results will differ when a save is replayed (system.time is replay-safe)");
}

// ------------------------------------------------- run against a mock ----

function mockConstructor(kind) {
  return function (...args) {
    this.__kind = kind;
    this.__args = args;
    if (kind === "SimpleSituation") { this.content = args[0]; this.opts = args[1] || {}; }
    else if (kind === "Situation") { this.opts = args[0] || {}; }
    else { this.title = args[0]; this.opts = (kind === "WordScaleQuality" ? args[2] : args[1]) || {}; }
  };
}
const jq = new Proxy(function () {}, {
  get: (t, p) => (p === Symbol.toPrimitive ? () => "" : jq),
  apply: () => jq,
});
// language tables are created on first use, as a lang/*.js file expects.
const language = new Proxy({}, { get: (t, p) => (typeof p === "string" ? (t[p] ??= {}) : t[p]) });
const undum = { game: {}, language };
for (const k of ["Situation", "SimpleSituation", "QualityGroup", ...QUALITY_TYPES]) {
  undum[k] = mockConstructor(k);
}
const context = vm.createContext({ undum, $: jq, jQuery: jq, console });
vm.runInContext(
  `String.prototype.l = function () { return String(this); };  // Undum's localize helper
   Function.prototype.inherits = function (Parent) {
     this.prototype = Object.create(Parent.prototype);
     this.prototype.constructor = this;
   };
   undum.Situation.prototype = {}; undum.SimpleSituation.prototype = Object.create(undum.Situation.prototype);`,
  context,
);
try {
  vm.runInContext(gameSrc, context, { filename: gameRel });
} catch (e) {
  const where = (e.stack || "").split("\n").find((l) => l.includes(gameRel)) || gameRel;
  report("ERROR", where.trim(), `game script failed to load: ${e.message}`);
  finish();
}
const game = undum.game;

if (!game.id) report("ERROR", gameRel, "undum.game.id is not set");
if (!game.version) report("ERROR", gameRel, "undum.game.version is not set");
if (typeof game.init !== "function") report("WARN", gameRel, "undum.game.init is not defined");
// A bad theme quietly falls back to the default look in the browser, so say so here.
if (game.theme !== undefined) {
  if (typeof game.theme !== "string" || !/^[a-z0-9-]+$/.test(game.theme)) {
    report("ERROR", gameRel, `undum.game.theme "${game.theme}" is not a valid name (lowercase letters, digits, hyphens); Undum will ignore it`);
  } else {
    const cssHref = (html.match(/<link\b[^>]*href=["']([^"']*undum\.css)["']/i) || [])[1];
    if (!cssHref) {
      report("WARN", htmlPath, "no undum.css link found, so the theme can't load");
    } else {
      const themeFile = join(htmlDir, dirname(cssHref), "themes", `${game.theme}.css`);
      if (!existsSync(themeFile)) {
        report("ERROR", gameRel, `undum.game.theme "${game.theme}": no theme file at ${themeFile}; the game would use the default look`);
      }
    }
  }
}
const jsSituations = game.situations || {};
if (!game.situations) report("ERROR", gameRel, "undum.game.situations is not defined");

// ------------------------------------------------------ build situations ----

const fnSrc = (f) => (typeof f === "function" ? f.toString() : "");
const sits = new Map(); // id -> { kind, texts[], actions: Set|null, tags[], choices[], customAct, dynamic }

for (const [id, s] of Object.entries(jsSituations)) {
  if (htmlSituations.has(id)) report("ERROR", id, "defined in both the HTML page and the game file");
  if (!s || !s.__kind) {
    report("WARN", id, "isn't an undum.Situation or SimpleSituation, so it can't be checked");
    sits.set(id, { kind: "custom", texts: [], actions: null, tags: [], choices: [], customAct: true, dynamic: true });
    continue;
  }
  const o = s.opts || {};
  for (const k of Object.keys(o)) {
    if (!SITUATION_OPTS.has(k)) report("WARN", id, `unknown option "${k}" (ignored by Undum; typo?)`);
  }
  if (!LINK_RE.test(id) || id === ".") {
    report("ERROR", id, "situation id must be lowercase letters, digits, '-' or '_', or links to it won't work");
  }
  const texts = [];
  const actions = s.__kind === "SimpleSituation" ? new Set() : null;
  if (s.__kind === "SimpleSituation") {
    texts.push({ text: typeof s.content === "function" ? fnSrc(s.content) : String(s.content ?? ""), owner: id });
    for (const [a, r] of Object.entries(o.actions || {})) {
      actions.add(a);
      if (!/^[0-9a-z_-]+$/.test(a)) report("ERROR", id, `action "${a}" must be lowercase letters, digits, '-' or '_'`);
      texts.push({ text: typeof r === "function" ? fnSrc(r) : String(r), owner: id });
    }
  }
  for (const k of ["enter", "act", "exit", "heading", "optionText"]) {
    if (o[k] !== undefined) texts.push({ text: typeof o[k] === "function" ? fnSrc(o[k]) : String(o[k]), owner: id });
  }
  const toList = (v) => (Array.isArray(v) ? v : String(v ?? "").split(/[\s,]+/)).filter(Boolean);
  sits.set(id, {
    kind: s.__kind,
    texts,
    actions,
    tags: toList(o.tags),
    choices: toList(o.choices),
    customAct: s.__kind === "Situation" && typeof o.act === "function",
    dynamic: !!(o.canView || o.canChoose),
  });
}
for (const [id, h] of htmlSituations) {
  if (sits.has(id)) continue;
  sits.set(id, {
    kind: "html", texts: [{ text: h.content, owner: id }], actions: new Set(),
    tags: h.tags, choices: h.choices, customAct: false, dynamic: h.dynamic,
  });
}

// Pull in HTML snippets a situation reads with $("#id").html().
for (const [id, s] of sits) {
  for (const t of [...s.texts]) {
    for (const m of t.text.matchAll(/\$\(\s*["']#([\w-]+)["']\s*\)\s*\.html\(\s*\)/g)) {
      const snip = htmlById.get(m[1]);
      if (snip === undefined) report("ERROR", id, `reads $("#${m[1]}").html() but the page has no element with that id`);
      else s.texts.push({ text: snip, owner: id });
    }
  }
}

if (!game.start) report("ERROR", gameRel, "undum.game.start is not set");
else if (!sits.has(game.start)) report("ERROR", gameRel, `start situation "${game.start}" does not exist`);

// ------------------------------------------------------------ links ----

const tagIndex = new Map();
for (const [id, s] of sits) for (const t of s.tags) {
  if (!tagIndex.has(t)) tagIndex.set(t, []);
  tagIndex.get(t).push(id);
}
const edges = new Map([...sits.keys()].map((id) => [id, new Set()]));

function checkTarget(from, code, how) {
  const m = code.match(LINK_RE);
  if (!m) return false;
  const sitId = m[1] === "." ? from : m[1];
  const action = m[3];
  if (!sits.has(sitId)) {
    report("ERROR", from, `${how} "${code}" goes to a situation that does not exist`);
    return true;
  }
  if (sitId !== from) edges.get(from).add(sitId);
  if (action) {
    const target = sits.get(sitId);
    if (target.kind === "html") report("ERROR", from, `${how} "${code}": situations defined in HTML have no actions`);
    else if (target.actions && !target.actions.has(action)) report("ERROR", from, `${how} "${code}": "${sitId}" has no action "${action}"`);
    else if (!target.actions && !target.customAct) report("WARN", from, `${how} "${code}": "${sitId}" has no act function`);
  }
  return true;
}

function scanLinks(from, text) {
  for (const m of text.matchAll(/<a\b([^>]*)>/gi)) {
    const a = m[1].replace(/\\(['"])/g, "$1");
    const href = attr(a, "href");
    if (href === undefined) continue;
    const cls = (attr(a, "class") || "").split(/\s+/);
    if (cls.includes("raw")) continue;
    if (checkTarget(from, href, "link")) continue;
    const looksExternal = /^[a-z][a-z0-9+.-]*:|^#|^\/|\.[a-z0-9]{2,5}($|[?#])/i.test(href);
    if (!looksExternal) {
      report("ERROR", from, `link "${href}" won't be treated as a story link (ids must match ${LINK_RE}); it will open as a web page`);
    }
  }
  for (const m of text.matchAll(/doLink\(\s*(["'])(.*?)\1/g)) {
    if (!checkTarget(from, m[2], "doLink")) report("ERROR", from, `doLink("${m[2]}") is not a valid Undum link`);
  }
  // Tags or ids passed to getSituationIdChoices / writeChoices in code.
  for (const m of text.matchAll(/(?:getSituationIdChoices|writeChoices)\(\s*(\[[^\]]*\]|(["']).*?\2)/g)) {
    for (const lit of m[1].matchAll(/(["'])(.*?)\1/g)) addChoice(from, lit[2]);
  }
}

function addChoice(from, item) {
  if (item.startsWith("#")) {
    const ids = tagIndex.get(item.slice(1));
    if (!ids) report("ERROR", from, `choices tag "${item}" matches no situation (tags are written without '#')`);
    else ids.forEach((t) => t !== from && edges.get(from).add(t));
  } else if (!sits.has(item)) {
    report("ERROR", from, `choices entry "${item}" is not a situation`);
  } else if (item !== from) {
    edges.get(from).add(item);
  }
}

for (const [id, s] of sits) {
  for (const t of s.texts) scanLinks(id, t.text);
  for (const c of s.choices) addChoice(id, c);
}

// Links in character text are reachable from anywhere; "./x" there is ambiguous.
for (const f of [game.init, game.enter, game.exit, game.afterEnter, game.beforeAction, game.afterAction]) {
  const src = fnSrc(f);
  for (const m of src.matchAll(/<a\b([^>]*)>/gi)) {
    const href = attr(m[1].replace(/\\(['"])/g, "$1"), "href");
    if (href && href.startsWith("./")) report("WARN", "global", `link "${href}" in global code runs in whatever situation is current`);
  }
}

// ------------------------------------------------------------ qualities ----

const qualities = game.qualities || {};
const groups = game.qualityGroups || {};
for (const [q, def] of Object.entries(qualities)) {
  const g = def && def.opts && def.opts.group;
  if (g && !groups[g]) report("ERROR", `quality ${q}`, `group "${g}" is not defined in undum.game.qualityGroups`);
}
const allCode = stripComments(gameSrc);
const used = new Set();
for (const m of allCode.matchAll(/(?:setQuality|animateQuality)\(\s*(["'])(.*?)\1/g)) used.add(m[2]);
for (const m of allCode.matchAll(/character\.qualities\.([A-Za-z_$][\w$]*)/g)) used.add(m[1]);
for (const q of used) {
  if (!qualities[q]) report("WARN", `quality ${q}`, "is set or read but has no definition, so it never shows in the character panel");
}

// ------------------------------------------------------------ the graph ----

if (game.start && sits.has(game.start)) {
  const seen = new Set([game.start]);
  const queue = [game.start];
  while (queue.length) for (const n of edges.get(queue.shift())) if (!seen.has(n)) { seen.add(n); queue.push(n); }
  for (const id of sits.keys()) {
    if (!seen.has(id)) report("WARN", id, "can't be reached from the start (unless a link is built at runtime)");
  }
  const endings = [...sits.keys()].filter((id) => seen.has(id) && edges.get(id).size === 0);
  if (endings.length === 0) report("WARN", "story", "no reachable ending (a situation with no links out)");
  report("INFO", "story", `${sits.size} situations (${htmlSituations.size} from HTML), ${seen.size} reachable, ` +
    `${[...sits.values()].reduce((n, s) => n + (s.actions ? s.actions.size : 0), 0)} actions, ` +
    `${Object.keys(qualities).length} qualities`);
  report("INFO", "story", `endings: ${endings.join(", ") || "none"}`);
}

finish();

function finish() {
  const order = { ERROR: 0, WARN: 1, INFO: 2 };
  const icon = { ERROR: "✗", WARN: "⚠", INFO: "ℹ" };
  findings.sort((a, b) => order[a.level] - order[b.level]);
  for (const f of findings) console.log(`${icon[f.level]} ${f.level.padEnd(5)} ${f.where}: ${f.msg}`);
  const errors = findings.filter((f) => f.level === "ERROR").length;
  const warns = findings.filter((f) => f.level === "WARN").length;
  console.log(errors ? `✗ ${errors} error(s), ${warns} warning(s)` : `✓ no errors, ${warns} warning(s)`);
  process.exit(errors ? 1 : 0);
}
