---
name: undum-story
description: >-
  Write a playable Undum hypertext story from a premise, an outline, or an
  existing short story, and check that it runs. Produces games/SLUG.html and
  games/media/games/SLUG/SLUG.game.js in an Undum checkout, modelled on the
  bundled tutorial. Use this whenever someone wants to create, adapt, extend,
  branch, or fix an interactive story, choose-your-own-adventure, gamebook,
  or hypertext fiction in an Undum repository. Use it even when the word
  "Undum" isn't said, for example "turn this short story into a game", "add
  an ending to the lighthouse story", or "make a CYOA from this fable".
---

# undum-story

Undum is a client-side JavaScript library for hypertext interactive fiction.
A story is one HTML page plus one `*.game.js` file. The player clicks links
woven into the prose. Each click either moves the story to a new
**situation** (a scene) or performs an **action** within the current one.
What the player reads builds up into a transcript, so the finished playthrough
should read like a story, not a menu.

Your job is to turn the person's material into a game that runs, reads well,
and passes the checks below.

## Where things live

All paths are relative to the repository root, the folder containing `games/` and
`skills/`.

Games go where Undum's documentation puts them, in `games/`. **Story
material stays out of git by default.** `.gitignore` ignores every page in
`games/` and every folder in `games/media/games/` except the bundled tutorial.
Source texts go in `source/`, which is ignored too, apart from its
`.gitkeep`. So neither a source text nor a generated game ends up in a commit
by accident. Commit a game only if the person asks you to publish it, using
`git add -f` on its files.

| Path | What it is |
|---|---|
| `source/` | Texts to adapt (Markdown, notes and so on). Read them; never edit them. Ignored by git. |
| `games/<slug>.html` | The page for the story. Created from `assets/story.html`. Ignored by git. |
| `games/media/games/<slug>/<slug>.game.js` | The story itself. Created from `assets/story.game.js`. Ignored by git. |
| `games/media/games/<slug>/` | Images or other media for this story only. |
| `games/media/js/undum.js`, `games/media/css/**` | The engine and shared styles. **Don't edit these** for a story. If a story seems to need an engine change, stop and tell the person. A story's look comes from a theme in `games/media/css/themes/` (see step 1); a new theme is a shared file, so ask first and follow `references/writing-a-theme.md`. |
| `games/tutorial.en.html`, `games/media/games/tutorial/` | Working reference. Read them when unsure how something looks in practice. |

`<slug>` is lowercase with hyphens, for example `the-lighthouse-keeper`.

## Workflow

### 1. Pin down the source and the shape

Get these settled before writing. Ask only about what the conversation hasn't
already answered.

- **Source.** Is it a premise you'll write from scratch, or an existing text to
  adapt? For an existing text, ask who holds the rights unless the person
  already said. Public-domain works or the person's own writing are fine.
  Record the original author and source in the page's credits either way.
- **What to adapt.** A source file may hold more than the story: front matter,
  tags, links to other notes, a "Connections" footer. Adapt only the story
  text. If a file holds several stories or scenes, make one game for each unless
  the person says otherwise.
- **Length.** Size the game to the source; don't pad it. As a rough guide,
  plan one situation for every 150–300 words of source. A 2,000-word story
  gives about 8–15 situations, and a 300-word scene about 5–7. Aim for 2–4
  endings and at most 3 qualities (tracked character stats such as courage
  or gold). Go bigger only if asked.
- **Tone and audience.** Copy the original's voice when adapting.
- **Look.** Pick a theme to suit the story, from the files in
  `games/media/css/themes/`, and suggest one rather than asking cold. The
  samples suit:
  - `scifi`: science fiction, cyberpunk, space, technology (neon terminal).
  - `medieval`: fantasy, fairy tale, legend, historical (illuminated
    manuscript with engraved initials).
  - `night`: dark, quiet or night-time stories (dark panels, colours only).
  - no theme: the default Undum look (parchment and red), which suits most
    other stories.

  Anyone can preview another theme with `?theme=NAME` on the page address.
  If none fits and the person wants a new look, that's a shared file: agree
  it with them first and follow `references/writing-a-theme.md`.

### 2. Map the story before writing prose

Write a short story map, either in your reply or as a comment block at the top of the
game file. Show the person the map before you write the full story unless they asked you to
just go. The map lists:

- each situation id, with one line saying what happens there
- the links out of each situation: which go to another situation and which are
  actions in the same scene
- the qualities, with their starting values and what changes them
- the endings, and what leads to each

Design principles, with reasons, are in `references/adapting-a-story.md`.
Read it before you build the map. The key points:

- Branch, then bring the paths back together. Branches that never rejoin
  multiply the number of scenes you have to write.
- When adapting, keep the original plot as one complete path through the
  game. Add choices at the points where a character actually decides
  something.
- Use **actions** for looking at or examining things without moving the story on.
  Use **situations** when something changes.

### 3. Scaffold the files

```bash
node skills/undum-story/scripts/scaffold.mjs \
  --slug the-lighthouse-keeper \
  --title "The Lighthouse Keeper" \
  --author "Jane Doe" \
  --blurb "One short paragraph for the info panel." \
  [--credit "Adapted from 'X' by Y (1902), public domain."] \
  [--lang en] \
  [--theme medieval]
```

This copies both templates, fills in the title, author, blurb and credit,
generates a unique `undum.game.id`, and refuses to overwrite existing files.
`--theme` sets `undum.game.theme`; it refuses a name with no theme file and
lists the themes there are. Leave it out for the default look. To change the
theme later, edit that line in the game file.
Run it from the repository root. It writes into this repository's
`games/` by default. To build a game somewhere else, pass `--root DIR`. If
`DIR` has no engine, `scaffold.mjs` symlinks `games/media/{js,css,img}` into
it.

### 4. Write the game

Fill in `undum.game.situations`, `qualities`, `qualityGroups` and `init` in
the generated game file. The full API, link syntax and CSS classes are in
`references/undum-api.md`. Read it the first time you write a game in a
session.

Rules that cost the most time when broken:

- **Situation ids and action names must be lowercase**: `a-z`, `0-9`, `_`
  and `-` only. Undum only recognises a link as a story link if its `href` matches
  `^([a-z0-9_-]+|\.)(\/[0-9a-z_-]+)?$`. Anything else, such as `Cellar` or
  `go to cellar`, becomes an ordinary web link that leaves the game.
- **Link syntax**: `href='cellar'` moves to a situation. `href='./look-around'`
  performs an action in the current situation. `href='cellar/open-door'` moves, then
  performs an action there.
- **Quote style**: write JavaScript strings in double quotes and HTML attributes in single
  quotes, as the tutorial does. To continue a string onto the next line, end the line with
  `\`, and make sure nothing follows the backslash, not even a space.
- **Randomness**: use `system.rnd` (for example `system.rnd.randomInt(1, 6)`).
  Never use `Math.random()` or `Date`. Undum saves a game as the list of clicks
  and replays it on load, so anything not reproducible breaks loading a save.
- **Qualities**: change them with `system.setQuality(...)` or
  `system.animateQuality(...)`, not by assigning to them directly. Direct
  assignment is fine only in `init`. Every quality's `group` must exist in
  `undum.game.qualityGroups`.
- **Endings**: an ending is a situation with no links out. Close it with a
  heading such as `<h1>The End</h1>` so the player knows the story is over.
  If the story changes the character text along the way, set it again in
  each ending's `enter`. Otherwise the panel keeps whatever an earlier scene
  said.
- **`once` hides a link, it doesn't enforce a rule.** The engine records
  `once` clicks in the save and hides those links again when the save loads,
  but saves made with an older engine don't carry that record. Use `once` to
  avoid repeated description. To stop the player doing something twice, track
  it with a quality or `character.sandbox` and check it with `canView`.

### 5. Check the structure

```bash
node skills/undum-story/scripts/check_story.mjs games/<slug>.html
```

The checker runs the game file against a stand-in for Undum, without a browser,
and reports:

- broken links and links Undum won't recognise
- unknown actions, tags or qualities
- missing page elements
- situations the player can't reach
- whether the story has endings
- a theme name that is invalid or has no theme file (the browser would
  quietly fall back to the default look)

Fix every **ERROR**. Read each **WARN** and either fix it or say why it's
intended. It cannot judge prose, and it cannot follow links that code builds
at runtime, so step 6 is still needed.

### 6. Play it in a browser

Start with the automatic play-through. It needs Node 22+ and Chrome, and
clicks through the story in a headless browser until it reaches endings:

```bash
node skills/undum-story/scripts/play_story.mjs games/<slug>.html --walks 8
```

It lists the endings it reached and fails on any script error or missing
file (an image path, say). Endings it never reached may need more walks, or
may be unreachable: check the story map. It can't judge the prose or test
saving, so still play it yourself:

Saving only works when the page is served over http, not opened as a file:

```bash
cd games && python3 -m http.server 8765 --bind 127.0.0.1
```

Port 8000 (the repo's usual one) is often taken by another program, so any
free port will do. Open `http://127.0.0.1:8765/<slug>.html`. Play through to
every ending and watch the browser console for errors. Save partway, reload,
and check that the game resumes in the same place. Stop the server when you
are done.

If you have browser tools, you don't need to click every link by hand. Run
this in the page to follow a route through the story; it uses Undum's own
click handlers:

```js
const play = async (hrefs) => { for (const h of hrefs) {
  const a = $("#content a").filter(function(){ return $(this).attr("href") === h; });
  if (!a.length) return "missing " + h;
  a.last().click(); await new Promise(r => setTimeout(r, 2200)); } return "ok"; };
$("#title").click(); await new Promise(r => setTimeout(r, 2500));
await play(["descend", "./look", "deed", "hour"]);   // one route, from the story map
```

Use one route per ending, and check that options gated by `canView` appear or
stay hidden as the map says. To start again, clear the `undum_*` keys in
`localStorage` and reload. Don't use the Erase button, which may open a
confirmation dialog. Without browser tools, give the person the URL and the
routes to try.

### 7. Changing a story later

If you change the content after people may have saved a game, bump
`undum.game.version`. Saves are keyed by id and version, so the bump stops
Undum replaying an old click history into a changed story.

## When you're done

Report the files created, the story map (situations, endings and qualities), the
theme (or the default look), the checker result, and what you played through in the browser. Say what you
couldn't check.
