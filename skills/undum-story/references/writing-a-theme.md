# Writing an Undum theme

Read this only when a story needs a look that none of the existing themes
gives. Picking an existing theme is one line (`undum.game.theme = "NAME";`, or
`scaffold.mjs --theme NAME`). A new theme is a shared file that every game
in the repository can use, so ask the person before writing one, and agree
the look in words first (colours, fonts, one or two signature details).

## What a theme is

One CSS file, `games/media/css/themes/NAME.css`, where NAME is lowercase
letters, digits and hyphens. The loader in `undum.js` adds it after
`undum.css` and `undum-mobile.css`, so the theme wins.

A theme has two parts:

1. **Settings.** A `:root { ... }` block that overrides CSS custom
   properties. Every setting, with the default look, is listed at the top of
   `games/media/css/undum.css`. Leave out any you want to keep.
2. **Extra rules.** Ordinary CSS after the settings, for anything the settings
   don't cover: borders, glows, a decorated capital, toolbar colours.

Start by copying a sample:

| Sample | Shows |
|---|---|
| `night.css` | Settings only, the simplest start |
| `scifi.css` | Borders and glows as extra rules, a monospace face |
| `medieval.css` | Gradients for textures, a double frame, a decorated capital in a bundled font |

Never edit `undum.css`, `undum-mobile.css` or `undum.js` for a theme. If a
look truly needs an engine change, stop and tell the person.

## Traps, each found the hard way

- **One image per `--...-image` setting.** `undum.css` uses each one inside a
  `background` shorthand with a colour, for example
  `background: var(--text-panel-bg) var(--text-panel-image) repeat left top`.
  A comma-separated list of gradients is invalid there, so the browser drops
  the whole background and the panel goes transparent. Use a single
  gradient, or `none`.
- **Images tile.** The title and panel images repeat (the title from
  `-1.1em`), which suits the original paper textures. A gradient there shows
  seams unless the theme adds
  `#title, #content_wrapper, #content { background-repeat: no-repeat; background-position: 0 0; }`.
- **`url()` paths.** Inside a `--setting`, Chrome reads a `url()` relative to
  `undum.css`, not the theme file, so the path comes out wrong. Put image and
  font files in a folder named after the theme (`themes/NAME/`) and refer to
  them from ordinary rules or `@font-face`, where the path is relative to the
  theme file.
- **The phone toolbar and menu.** In `undum-mobile.css` they are drawn with
  images. If the theme sets `--toolbar-image` to `none`, give `#toolbar` and
  `#menu` a `background-color`, or the menu is see-through.
- **Hover colours.** Buttons use `--accent`, and `--accent-light` on hover.
  On a light theme the hover colour can leave the button text unreadable; if
  so, override `.buttons button:hover` with a darker colour.
- **Glow and shadow.** Keep `text-shadow` glows to the title, headings and
  links. On story text they blur letters and lower contrast.
- **Movement.** Don't animate the theme. Undum already respects
  `prefers-reduced-motion` for its own effects.
- **The decorated capital.** The first paragraph of each passage follows the
  `<hr>` Undum inserts between turns, so `#content > hr + p::first-letter`
  finds it (plus `#content h1 + p::first-letter` for passages that open with
  a heading). The letter stays real text, so screen readers still read the
  word. Don't replace it with an image or a canvas.
- **Fonts.** Load nothing from outside (no Google Fonts): the fork keeps
  every game working offline and private. A bundled font needs its licence
  read first. A font file is distributed by committing it, so the person must
  agree to the licence position. Keep the file unchanged and credit it in the
  theme file's header and in the README's License section. Give a fallback
  in `font-family` so the theme still works if the font doesn't load.

## Checking a theme

1. **Settings and contrast**, no browser needed:

   ```bash
   node skills/undum-story/scripts/check_theme.mjs NAME
   ```

   It reports the contrast of each text colour against its background (4.5:1
   is the minimum; below it is an ERROR), image lists that empty a
   background, and `url()` inside settings. It only sees the settings: a
   WARN about the hover colour is fine if the theme overrides the hover rule.

2. **Play-through in the theme**, which also fails on any missing file, such
   as a wrong font or image path:

   ```bash
   node skills/undum-story/scripts/play_story.mjs games/tutorial.en.html --query theme=NAME
   ```

3. **Look at it** at desktop width and at 375px (a phone), on the title card,
   a passage and the character panel, and open the phone menu. If the theme
   decorates the first letter or adds a font, check Firefox as well as
   Chrome: `firefox --headless --screenshot out.png URL` works for a quick
   look.

4. Add the theme to the table in the README's "Themes" section and to the
   list in `references/undum-api.md`.
