# undum

## Run the story engine {#engine}
tech: undum.js on jQuery 2.1.3, pure client-side JS
files: [games/media/js/undum.js, games/media/js/jquery-2.1.3.min.js]
- [x] Show story passages and clickable choices {#engine-situations}
  tech: Situation / SimpleSituation, undum.js:155-345
- [x] Track and display the character's stats {#engine-qualities}
  tech: QualityDefinition family + System.setQuality, undum.js:376-995
- [x] Save and load a game in the browser {#engine-save}
  tech: saveGame / loadGame over localStorage, undum.js:42, 1772-1787
- [x] Offer choices picked automatically by tag {#engine-implicit}
  tech: System.getSituationIdChoices, undum.js:781
- [x] Roll dice with repeatable results {#engine-random}
  tech: Random(seed), undum.js:2100
- [x] Disable a link after it is clicked once {#engine-once}
  tech: `once` class handling in augmentLinks, undum.js:1690-1695
- [x] Fix the engine bugs authors trip over {#engine-bugfix}
  tech: speed settings, once links after load, AssertionError name, eval -> new Function; GitHub #2, Until TICKET-4
  by: claude
- [x] Run on a current jQuery {#engine-jquery}
  tech: jQuery 2.1.3 -> 3.7.1, drop deprecated APIs; GitHub #3, Until TICKET-5 (after TICKET-4)
  by: claude

## Translate the game interface {#i18n}
tech: per-language string tables in undum.language, chosen from <html lang>
needs: [engine]
files: [games/media/js/lang/**]
- [x] Show the interface in English {#i18n-en}
  tech: built-in table, undum.js:2289-2290
- [x] Show the interface in German, French and Russian {#i18n-de-fr-ru}
  tech: lang/de.js, lang/fr.js, lang/ru.js

## Style the game page {#look}
tech: CSS + background images, mobile stylesheet
links: [engine]
files: [games/media/css/**, games/media/img/**]
- [x] Lay out the page on desktop {#look-desktop}
  tech: undum.css
- [x] Lay out the page on phones {#look-mobile}
  tech: undum-mobile.css + isMobileDevice, undum.js:57
- [x] Let players zoom, use the keyboard and turn off motion {#look-a11y}
  tech: viewport, IE leftovers, optional font, focus styles, prefers-reduced-motion; GitHub #2, Until TICKET-4
  by: claude
- [x] Let each game pick a visual theme {#look-themes}
  tech: CSS custom properties for colours/images/fonts, themes/NAME.css, chosen by ?theme= or undum.game.theme; one sample theme; GitHub #8, Until TICKET-8
  by: claude
- [x] Offer sample sci-fi and medieval themes {#look-sample-themes}
  tech: themes/scifi.css (neon noir) + themes/medieval.css (illuminated manuscript), CSS only; GitHub #12, Until FEAT-1 (plan PLAN-1, job FEAT-1.2)
  by: claude
- [x] Draw the medieval capitals in an engraved initials font {#look-arabesque-capital}
  tech: themes/medieval/arabesque-initialen.ttf (Dieter Steffmann, freeware, unchanged) via @font-face in medieval.css; red vines, gold letter; GitHub #14, Until TICKET-9
  by: claude
- [x] Let the story skill choose and set a theme {#look-skill-themes}
  tech: undum-story SKILL.md step 1 picks a theme by genre; scaffold.mjs --theme; check_story.mjs errors on a missing theme; check_theme.mjs contrast/settings checker; references/writing-a-theme.md; GitHub #16, Until TICKET-10
  by: claude

## Write and play stories {#stories}
tech: one HTML page + one *.game.js per story
needs: [engine]
links: [i18n, look, serve]
files: [games/*.html, games/media/games/**]
- [x] Play the tutorial in English, German and Russian {#stories-tutorial}
  tech: tutorial.{en,de,ru}.html + media/games/tutorial/tutorial.game.{en,de,ru}.js
- [ ] Write our first own story {#stories-first}
  tech: copy tutorial.en.html + tutorial.game.en.js to <name>.html / <name>.game.js

## Turn a premise or short story into a game {#story-skill}
tech: Claude skill skills/undum-story (SKILL.md + references + checker script)
needs: [engine]
links: [stories, docs, serve]
files: [skills/**, source/.gitkeep, .gitignore]
- [x] Write the undum-story skill {#story-skill-write}
  tech: skills/undum-story/SKILL.md, scripts/scaffold.mjs, scripts/check_story.mjs (passes on all 3 tutorials); Until TICKET-2.1
  by: claude
- [x] Test the skill on a short story the owner picks {#story-skill-test}
  tech: *.md -> 2 games (5 endings played in Chrome, save/load OK, no console errors); Until TICKET-2.2
  by: claude

- [x] Write generated games into games/ and keep them out of git {#story-skill-games-dir}
  tech: Until TICKET-3.1; .gitignore keeps only the tutorial tracked under games/
  by: claude

## Serve games locally for testing {#serve}
tech: tiny web server on :8000 so localStorage saves work
links: [stories]
files: [test_webservers/**, .github/workflows/**, games/index.html]
- [x] Start a local server with Ruby {#serve-ruby}
  tech: test_webservers/serve.rb (WEBrick, DocumentRoot ../games)
- [x] Serve games with one command and check them on every pull request {#serve-ci}
  tech: python3 -m http.server docs, serve.rb optional, Node-only GitHub Action running check_story.mjs; GitHub #4, Until TICKET-6
  by: claude
- [x] Publish the tutorials on the web with a welcome page {#serve-pages}
  tech: GitHub Pages via Actions from tracked games/, games/index.html styled with undum.css; GitHub #6, Until TICKET-7
  by: claude

## Explain how to write a story {#docs}
kind: knowledge
tech: Markdown guide + API reference rendered by a Jinja2 script
links: [engine]
files: [docs/**, README.md, CREDITS, LICENSE]
- [x] Write the guide and API reference pages {#docs-pages}
  tech: docs/src/*.md (introduction, creating, files, HTML, API, implicit, i18n, index)
- [ ] Build the reference site locally {#docs-build}
  tech: python docs/make.py -> docs/out/doc (gitignored; not present; needs Markdown + Jinja2)

## decisions
- 2026-12-23 — Backfilled this plan from the code and git history (claude). Six components; every [x] cites the source file that implements it.
- 2026-12-23 — This fork is an independent story-writing workstream. New work is stories under {#stories}; the engine, translations, styles and docs are inherited and treated as done. We don't take work from or send work to the original project.
- 2026-12-23 — The git history ends 2018-10-11 (1bf4118). Nothing was in progress, so no task is marked [~].
- 2026-12-23 — The README is out of date: "Getting Started" says games/tutorial.html, which no longer exists. The tutorial is now tutorial.en.html, .de.html and .ru.html. We use the actual files, not the README.
- 2026-12-23 — The repo has no automated tests. Stories are checked by playing them in a browser through {#serve}.
- 2026-12-23 — Until (untl) runs the work and the CI/CD workflow (Tickets, Jobs, claims). agenttrail monitors agent activity through this file. Tasks tracked in Until also appear here.
- 2026-12-23 — Added the {#story-skill} component. It owns skills/**, which no other component claims. {#stories} will rely on it, and it already has a second task (the test run). Tracked in Until as TICKET-2.
- 2026-12-23 — Story inputs go in source/, which is git-ignored except for a .gitkeep.
- 2026-12-23 — Themes ({#look-themes}) only override CSS settings declared at the top of undum.css; theme images go in ordinary rules, because Chrome resolves url() in a --setting against undum.css, not the theme file. scaffold.mjs gets no --theme option: one line in the game file does it (claude).
- 2026-12-23 — Superseded the earlier dest/ folder: generated games go in games/, matching Undum's docs. .gitignore ignores every page and story folder in games/ except the tutorial, so new games never land in a commit unless published on purpose with git add -f (Until TICKET-3).
- 2026-12-23 — {#docs-build} is unchecked: docs/out/doc is gitignored and absent, so there's no evidence the site has been built here.
- 2026-12-23 — Engine modernisation is now in scope, in this fork only. Plan: fix bugs and markup first (TICKET-4, #2), then jQuery 3.7.1 (TICKET-5, #3), then serving and CI (TICKET-6, #4). No build step, no frameworks, and game files that use $ must keep working. Work is tracked in both Until and GitHub issues, which are now enabled on the fork.
- 2026-12-23 — TICKET-4 design:
  - Game-level speed settings (undum.game.fadeSpeed, slideUpSpeed, mobileHide) are copied over system.options at startup, so existing game files work as written.
  - `once` is recorded in each saved click, and the replay hides those links again; old saves without the flag still load.
  - The Google Tangerine font link is removed from the pages. The CSS font stack keeps Tangerine first, so it is used if installed, and the README explains how to load it again.
- 2026-12-23 — undum.com is down, so the fork hosts the tutorials on GitHub Pages (TICKET-7, #6). An Actions workflow publishes games/ from a clean checkout, so only tracked files go out; local stories stay unpublished. games/index.html is a static page in Undum's look (undum.css, no engine), so it needs no JavaScript and no save state.
- 2026-12-23 — TICKET-6: the headless play-through is skills/undum-story/scripts/play_story.mjs, driving Chrome over the DevTools protocol with Node 22's built-in WebSocket, so CI and authors need no npm packages. It lives in the skill beside check_story.mjs so story authors use the same check as CI. It found a real bug on its first run: the Russian tutorial's woodcut images had the wrong path.
- 2026-12-23 — FEAT-1 (PLAN-1): two sample themes, `scifi` (dark neon noir, bright retro lines) and `medieval` (illuminated manuscript, black on cream vellum, illuminated first letter). CSS only: no bundled fonts or images, nothing loaded from outside. Lands as a task under {#look}, not a new component, and waits on TICKET-8's theme mechanism being merged.
- 2026-12-23 — FEAT-1 found two gaps in the theme settings, handled inside the theme files and noted on #8 rather than changing undum.css: (1) each --...-image setting takes one image or gradient only, because undum.css uses it in a background shorthand with a colour, where a list is invalid and the whole background is dropped; (2) undum.css tiles the title and panel images (the title from -1.1em), so a gradient there needs background-repeat: no-repeat in the theme. The illuminated capital goes on the first paragraph of each passage (#content > hr + p), as the accepted plan recommended.
- 2026-12-23 — TICKET-9: the medieval theme bundles one font file, Arabesque Initialen (Dieter Steffmann, freeware), for its capitals. This relaxes FEAT-1's "no font files" rule for this theme only. The owner accepted the licence position (all rights reserved in the file; freeware listing; Steffmann's published replies granting free use) and chose red vines with a gold letter. The font is credited in medieval.css and the README's License section as an exception to MIT.
- 2026-12-23 — TICKET-10: scaffold.mjs now takes --theme NAME, reversing TICKET-8's "no --theme option" decision, because the owner wants the story skill to choose and set a theme. No separate theme-making skill for now: theme writing is a reference (writing-a-theme.md) plus check_theme.mjs inside undum-story, read only when a new look is wanted; revisit if themes start being made for most stories.
