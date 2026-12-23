#!/usr/bin/env node
// Play an Undum game in headless Chrome and fail on runtime errors.
//
//   node skills/undum-story/scripts/play_story.mjs games/tutorial.en.html [more pages...]
//        [--walks N] [--max-steps N] [--query STRING] [--chrome PATH]
//
// For each page it serves the page's folder on a local port, opens the page
// in a fresh headless Chrome tab, clicks "begin", then follows story links,
// preferring ones not yet taken, until it reaches an ending (a situation with
// no story links). It repeats this --walks times. It reports the endings
// reached, and fails (exit 1) on any uncaught exception or console error, or
// if no walk reaches an ending.
//
// Needs Node 22+ (built-in WebSocket) and Chrome or Chromium. No npm packages.
// Set CHROME or pass --chrome if Chrome isn't found automatically.
// --query adds a query string to every page, for example --query theme=scifi
// to play the games in a theme.

import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(name);
  if (i === -1) return dflt;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const walks = Number(opt("--walks", 6));
const maxSteps = Number(opt("--max-steps", 250));
const chromeArg = opt("--chrome", process.env.CHROME);
const query = (opt("--query", "") || "").replace(/^\?/, "");
const pages = args;
if (!pages.length || pages.some((p) => p.startsWith("--"))) {
  console.error("usage: play_story.mjs PAGE.html [PAGE.html...] [--walks N] [--max-steps N] [--query STRING] [--chrome PATH]");
  process.exit(2);
}

function findChrome() {
  const candidates = [
    chromeArg,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  ].filter(Boolean);
  return candidates.find((c) => existsSync(c));
}

// --- a tiny static server for one folder --------------------------------
const MIME = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".gif": "image/gif", ".svg": "image/svg+xml", ".ico": "image/x-icon",
  ".woff": "font/woff", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".ogg": "audio/ogg",
};
function serve(root) {
  const server = createServer(async (req, res) => {
    const rel = decodeURIComponent(new URL(req.url, "http://x").pathname);
    // Browsers ask for a favicon unprompted; a game needn't have one.
    if (rel === "/favicon.ico") { res.writeHead(204).end(); return; }
    const file = path.join(root, path.normalize(rel).replace(/^(\.\.[/\\])+/, ""));
    if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { "content-type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream" });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

// --- Chrome over the DevTools protocol -----------------------------------
async function launchChrome(chrome) {
  const profile = await mkdtemp(path.join(tmpdir(), "undum-play-"));
  const proc = spawn(chrome, [
    "--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`,
    "--no-first-run", "--no-default-browser-check", "--disable-gpu",
    ...(process.env.CI ? ["--no-sandbox"] : []), "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe"] });
  const wsUrl = await new Promise((resolve, reject) => {
    let buf = "";
    const t = setTimeout(() => reject(new Error("Chrome did not start: " + buf.slice(-500))), 20000);
    proc.stderr.on("data", (d) => {
      buf += d;
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) { clearTimeout(t); resolve(m[1]); }
    });
    proc.on("exit", (code) => reject(new Error(`Chrome exited (${code}): ${buf.slice(-500)}`)));
  });
  return { proc, profile, port: new URL(wsUrl).port };
}

function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map(), listeners = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    } else if (msg.method) {
      listeners.forEach((fn) => fn(msg));
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id;
    pending.set(n, { resolve, reject });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  const once = (method) => new Promise((resolve) => {
    const fn = (m) => { if (m.method === method) { listeners.splice(listeners.indexOf(fn), 1); resolve(m); } };
    listeners.push(fn);
  });
  return new Promise((resolve, reject) => {
    ws.onopen = () => resolve({ ws, send, once, on: (fn) => listeners.push(fn) });
    ws.onerror = () => reject(new Error("could not connect to Chrome"));
  });
}

// Runs inside the page: one walk from "begin" to an ending.
const WALK = (maxSteps, seenJson) => `(async () => {
  const linkRe = /^([a-z0-9_-]+|\\.)(\\/([0-9a-z_-]+))?$/;
  const seen = ${seenJson};
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 100 && !(window.jQuery && document.readyState === "complete"); i++) await sleep(50);
  const $ = window.jQuery;
  if (!$) return { error: "jQuery did not load" };
  $.fx.off = true;
  await sleep(100);
  $("#title").trigger("click");
  await sleep(50);
  const path = [];
  for (let step = 0; step < ${maxSteps}; step++) {
    const links = $("#content a").filter((i, a) =>
      !$(a).hasClass("raw") && linkRe.test(a.getAttribute("href") || "")).get();
    if (!links.length) {
      const h = $("#content h1, #content h2").last().text().trim();
      return { ending: path[path.length - 1] || "(start)", heading: h, steps: step, seen };
    }
    const score = (a) => (seen[a.getAttribute("href")] || 0) + Math.random();
    links.sort((x, y) => score(x) - score(y));
    const href = links[0].getAttribute("href");
    seen[href] = (seen[href] || 0) + 1;
    path.push(href);
    links[0].click();
    await sleep(20);
  }
  return { loop: true, steps: ${maxSteps}, seen };
})()`;

async function playPage(port, pageFile) {
  const abs = path.resolve(pageFile);
  if (!existsSync(abs)) return { page: pageFile, failures: [`no such file: ${pageFile}`] };
  const server = await serve(path.dirname(abs));
  const url = `http://127.0.0.1:${server.address().port}/${path.basename(abs)}`;
  const failures = [], endings = {};
  let seen = {}, loops = 0;
  try {
    const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
    const cdp = await connect(target.webSocketDebuggerUrl);
    cdp.on((m) => {
      if (m.method === "Runtime.exceptionThrown") {
        const d = m.params.exceptionDetails;
        failures.push(`exception: ${d.exception?.description?.split("\n")[0] || d.text}`);
      } else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") {
        failures.push(`console.error: ${m.params.args.map((a) => a.value ?? a.description).join(" ")}`);
      } else if (m.method === "Log.entryAdded" && m.params.entry.level === "error") {
        failures.push(`browser: ${m.params.entry.text} ${m.params.entry.url || ""}`.trim());
      }
    });
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Log.enable");
    for (let w = 0; w < walks; w++) {
      await cdp.send("Runtime.evaluate", { expression: "localStorage.clear()" }).catch(() => {});
      const loaded = cdp.once("Page.loadEventFired");
      await cdp.send("Page.navigate", { url: `${url}?${query ? query + "&" : ""}walk=${w}` });
      await loaded;
      const r = await cdp.send("Runtime.evaluate", {
        expression: WALK(maxSteps, JSON.stringify(seen)), awaitPromise: true, returnByValue: true,
      });
      const v = r.result.value || {};
      if (r.exceptionDetails) failures.push(`walk ${w}: ${r.exceptionDetails.exception?.description?.split("\n")[0]}`);
      if (v.error) failures.push(`walk ${w}: ${v.error}`);
      if (v.seen) seen = v.seen;
      if (v.loop) loops++;
      if (v.ending) {
        const key = `${v.heading || "(no heading)"} <- ${v.ending}`;
        endings[key] = (endings[key] || 0) + 1;
      }
    }
    await cdp.send("Runtime.evaluate", { expression: "localStorage.clear()" }).catch(() => {});
    cdp.ws.close();
    await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`).catch(() => {});
  } finally {
    server.close();
  }
  if (!Object.keys(endings).length) failures.push(`no ending reached in ${walks} walk(s)`);
  return { page: pageFile, endings, loops, links: Object.keys(seen).length, failures };
}

const chrome = findChrome();
if (!chrome) {
  console.error("✗ Chrome not found. Set CHROME=/path/to/chrome or pass --chrome PATH.");
  process.exit(2);
}
const { proc, profile, port } = await launchChrome(chrome);
let failed = 0;
try {
  for (const page of pages) {
    const r = await playPage(port, page);
    console.log(`\n${r.page}${query ? "?" + query : ""}`);
    for (const [e, n] of Object.entries(r.endings || {})) console.log(`  ending ×${n}: ${e}`);
    if (r.loops) console.log(`  ⚠ ${r.loops} walk(s) hit --max-steps without an ending`);
    if (r.links !== undefined) console.log(`  ${r.links} distinct links taken`);
    const uniq = [...new Set(r.failures)];
    uniq.forEach((f) => console.log(`  ✗ ${f}`));
    if (uniq.length) failed++;
    else console.log("  ✓ no runtime errors");
  }
} finally {
  proc.kill();
  await new Promise((r) => setTimeout(r, 300));
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
console.log(failed ? `\n✗ ${failed} page(s) failed` : "\n✓ all pages played without errors");
process.exit(failed ? 1 : 0);
