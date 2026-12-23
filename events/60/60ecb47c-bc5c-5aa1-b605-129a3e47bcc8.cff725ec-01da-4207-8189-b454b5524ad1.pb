
$60ecb47c-bc5c-5aa1-b605-129a3e47bcc8$cff725ec-01da-4207-8189-b454b5524ad1 *$e10a1fbe-3d85-400c-8627-b6b46e2cc40f22222B$9f250cd3-073f-5ff6-8737-17fdf1753aabJžð¯Ù˜Š‚žÊ	v
L
$323199d5-7d06-54bf-855d-16028ab453c1$bffd38b4-3b82-522f-b4a0-68a8ecc6838d
&
$a7d3addc-1bb7-5568-bfcb-bad2c2439ba3²°L
©L# Two sample themes: sci-fi and medieval

## Problem

Once TICKET-8 lands, an Undum game can pick a theme with `?theme=NAME` or `undum.game.theme`. But the only theme on offer is `night`, which just swaps colours. Someone writing a sci-fi or fantasy story still has to design a look from a blank file, and there's nothing that shows how far a theme can go with CSS alone: fonts, borders, a decorated first letter.

## Why now

TICKET-8 deliberately left example themes out of scope ("examples of what this enables, for later issues"). This is that later work. It's also the first real test of the theme settings. If two very different looks can't be built from them without fighting `undum.css`, we want to find out now, before authors start copying themes.

## Who cares

- **Story authors in this fork.** They get two ready-to-use looks and two worked examples to copy.
- **Players.** Sci-fi and medieval stories look the part.
- **The engine.** Nothing changes in it. This is CSS plus docs.

## Where this sits

FEAT-1 builds on TICKET-8 (GitHub #8), which added the theme settings at the top of `undum.css`, the loader in `undum.js` and the `night` sample. **TICKET-8 is merged to `main` (PR #11, `96959fe`) and live on the Pages site, so FEAT-1 can start.** TICKET-6 (PR #10) is also merged: every pull request now runs the `Check games` workflow (`check_story.mjs`, the welcome-page link check and the headless `play_story.mjs` play-through).

One fact from building TICKET-8 that matters here: a `url()` inside a `--setting` resolves against `undum.css`, not the theme file. These themes use no image files, so it only affects gradients (which have no URL), but it is why images in a theme go in ordinary rules.

## The shape

**Output:** two theme files, `scifi` and `medieval`, each usable on any game.

- **Sci-fi (`scifi`), neon noir.** Near-black panels with thin, bright retro lines: cyan and magenta borders and rules, with a soft glow on the title and links. The text is a monospace terminal face in phosphor green or pale cyan. The feel is a matrix or neon-noir terminal. Story text stays readable, and the glow goes only on headings, the title and links.
- **Medieval (`medieval`), illuminated manuscript.** Black ink on cream vellum, with deep red and lapis-blue accents and a thin gold-ochre frame and rules. The first paragraph of each passage opens with an illuminated capital: a large letter in red or blue on a gilded, bordered square. Headings and the title use a book or blackletter-style system font stack.

**Approach (agreed):** CSS only. Each theme sets the TICKET-8 settings and adds a few extra rules of its own. The textures come from CSS gradients, borders and shadows. There are no new image or font files, and nothing is loaded from outside, which keeps faith with the earlier decision to drop the Google font link.

**Out of scope**
- Bundled web fonts or images (the richer option we considered and set aside).
- Changes to `undum.js`, the theme loader, or the TICKET-8 settings. If a theme can't be built without a new setting, that's a finding for TICKET-8, not a quiet change here.
- A theme switcher on the welcome page, and a `--theme` option in `scaffold.mjs` (both open questions on #8).
- Any further themes (steampunk, horror and the rest).

**Done means:** a player who opens any tutorial with `?theme=scifi` or `?theme=medieval` sees a clearly sci-fi or clearly manuscript-style game. It reads comfortably on desktop and phone, every control still works, and the default look is unchanged.

## Decisions already made

- **CSS only, no assets.** The person chose this over bundled fonts or images. It keeps the themes small and easy to copy, and there's no licence to track.
- **Sci-fi look:** dark background with retro bright-coloured lines, matrix or neon noir (from the person).
- **Medieval look:** illuminated manuscript, black on cream vellum, with an illuminated first letter on paragraphs (from the person).
- **Builds on TICKET-8 and doesn't change it.** The themes use only its public contract: the `--â€¦` settings in `undum.css`, `themes/NAME.css`, `?theme=`, and `undum.game.theme`.

## Assumptions

- **Your call: which paragraphs get the illuminated letter.** I recommend the first paragraph of each new passage, not every paragraph. Capitals on every paragraph get busy fast, and on long passages they push the text around. Today's drop capital only appears after an `h1`. The medieval theme would also give one to the first paragraph of each new passage in the story column. If you want every paragraph, it's a one-selector change.
- **Theme names `scifi` and `medieval`.** `scifi` is the name #8 uses as its example. `medieval` beats `fantasy` because the look is specifically a manuscript.
- **Fonts are system stacks with sensible fallbacks.** Sci-fi: `"Courier New", Menlo, Consolas, monospace`. Medieval body: `"Iowan Old Style", Palatino, Georgia, serif`. Medieval headings: a blackletter-ish stack with a serif fallback (`"Old English Text MT", "UnifrakturMaguntia", Palatino, serif`), so pages look right even with no blackletter font installed.
- **Readability beats atmosphere.** Story text and links meet WCAG AA contrast (4.5:1) against their panels, and the glow and gradients stay off body text. The neon look leans on borders and headings, not on glowing paragraphs.
- **Motion respects the player.** Any flicker or scan-line animation in sci-fi is optional decoration, and it switches off under `prefers-reduced-motion`. I'd lean towards no animation at all.
- **Each file keeps the `night.css` header style:** how to use it, how to copy it, and a note on which rules go beyond the settings. That way the files double as worked examples.
- **Docs:** the README's theme section and the `undum-story` API reference list the three samples with a one-line description each. No new docs page.

## Implementer layer

**Single concern:** add two sample themes that use the TICKET-8 theme mechanism.

**Files (6, green zone)**

1. `games/media/css/themes/scifi.css` (new): sets the colour, image and font settings for the neon-noir look as above. Extra rules are allowed for borders and glows on the title card, the panels, the option lists and the toolbar.
2. `games/media/css/themes/medieval.css` (new): sets the settings for vellum, ink and accents, plus extra rules for the illuminated capital (a larger letter on a gilded, bordered square, with a background made from a gradient only) and for a thin manuscript-style frame around the story panel.
3. `README.md`: the theme section names all three samples, each with a preview link of the form `tutorial.en.html?theme=NAME`.
4. `skills/undum-story/references/undum-api.md`: the same list, so the skill can suggest a theme to authors.
5. `PLAN.md`: tasks under `{#look}` with `by:` lines, as the plan convention requires.
6. `skills/undum-story/scripts/play_story.mjs`: add a `--query STRING` option (for example `--query theme=scifi`) that is appended to each page URL. Today it plays only the bare page, so a theme can't be played through automatically. A few lines; no change to its default behaviour or to the CI workflow.

**Contracts a diff review should check**

- Each theme file is plain CSS under `games/media/css/themes/`, named to match `^[a-z0-9-]+$`, with no `url()` that points at a file or an outside host. Gradients are allowed.
- No change to `undum.css`, `undum-mobile.css` or `undum.js`.
- The pages with no theme set (the tutorials and `games/index.html`) look exactly as before.
- Mobile: each theme still works at phone width with `undum-mobile.css` loaded, including the toolbar, the menu and the character panel.

**Risks**

- **Low contrast in the neon theme.** Bright-on-black lines are fine, but text glow and saturated colours can fail AA or tire the eye. Check the numbers, not just the screenshot.
- **The illuminated capital uses `:first-letter`,** which only takes some properties. Floats, backgrounds, borders and padding work in Chrome and Safari, but check Firefox. If a gilded box can't be done there, fall back to a coloured capital with no box.
- **Settings gaps.** If either theme needs to override a hard-coded value in `undum.css`, use an extra rule in the theme and record the gap as a note for #8, not a change to the engine CSS.

**Tests and verification**

- `node skills/undum-story/scripts/check_story.mjs` passes on every game (unchanged files, but it proves nothing broke).
- Headless play-through with the new option: `play_story.mjs games/tutorial.en.html games/tutorial.de.html games/tutorial.ru.html --query theme=scifi` (and `theme=medieval`) with no console errors, plus the same without `--query` to show the default still passes.
- Screenshots at desktop width and at 375px for both themes, at three points: the title card, the first passage and the character panel. Plus one default-look screenshot per tutorial to compare with `main`. Attach them to the pull request.
- Contrast check (DevTools or a contrast calculator) for body text and links on the story panel in both themes, at 4.5:1 or better.
- Manual: in `medieval`, a new passage opens with an illuminated capital, and earlier passages keep theirs after more text is added. In `scifi` with reduced motion turned on, nothing animates.

## After it ships

- **Target:** the GitHub Pages site for this fork (published from `games/` by `pages.yml`).
- **Deployment evidence:** the latest Pages workflow run on `main` includes the merge commit, and `media/css/themes/scifi.css` and `medieval.css` load from the site.
- **Outcome evidence:** `tutorial.en.html?theme=scifi` and `?theme=medieval` on the live site show the new looks, with no console errors.
- **Safety:** nothing to approve. Pages publishes automatically on merge.
  