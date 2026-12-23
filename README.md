# Undum

**Play the tutorials online at <https://blog.abcdevelopment.co.uk/undum/>.**
The original site, undum.com, is no longer available, so this fork
publishes the tutorials with GitHub Pages. Every push to `main` that
changes `games/` updates the site (see `.github/workflows/pages.yml`).
Only committed files are published; stories you keep locally in
`games/` stay private.

Undum is a game framework for building a sophisticated form of
hypertext interactive fiction.

If that means nothing to you, then let's go back a few steps. Remember
those Choose Your Own Adventure, or Fighting Fantasy books? Where you
got to choose what your character does next? Well if you think of that
in a web-page you have hypertext interactive fiction, or HIF. Instead
of turning to a particular page, you click a link, and the next bit of
content appears.

The problem is that those kinds of games are pretty limited. Every
time the player does something, the story could go in different
directions. So the author has to either write masses of branches, or
else the decisions you make as a player have to be relatively short
lived. If you played CYOA books you'll know that the wrong move either
ended the story pretty quickly, or else it didn't really matter what
you did because you'd end up at the same place.

To beat this limitation, Undum allows you to make the output
dynamic. It allows you to keep track of what has happened to the
character (any kinds of data, in fact), and to then change the text
that gets output accordingly. Effectively it is like writing a CYOA
page that is different each time you read it. This allows for far
richer and more rewarding game design.

Undum is a pure client client-side library. It consists of a HTML file
and three Javascript files. The HTML file uses a nice bit of styling,
so there's a bunch of CSS and images in the default package too, but
that can be replaced if you want. To create your own game, you edit
the HTML file a little (mainly just changing the title and author),
and edit one of the Javascript files.

Because the game is written in Javascript, you get the full power of a
dynamic and efficient programming language. This isn't a CYOA
scripting system with limited functionality. You can take control of
anything you want. Or you can just keep things simple using a bunch of
simple functions provided by Undum.


## Compatibility

Undum is designed for HTML5 and CSS3 browsers. It has been tested on
Firefox 3.6, Chrome 5, and Safari 5. Older browsers may work okay too,
but some of the animation won't work, the styles may render poorly,
and saving and loading of games is unlikely to work. Anyone who wants
to hack around with it and make it work more widely is welcome. Just
fork this project on Github.

The local storage system on some browsers does not work when loading a
page from your hard drive. To test your game when developing it, you
may want to start up a simple local webserver. I have found that
Chrome seems to reliably provide local storage for local
development. It also has excellent Javascript debugging tools.


## Getting Started

1. Download Undum. Use the 'download zip' link in the right column of
   this page.

2. Unzip Undum somewhere on your hard-drive.

3. Serve the `games` folder and open the tutorial. Saving only works over
   http, not when the page is opened as a file:

   ```bash
   cd games && python3 -m http.server 8000 --bind 127.0.0.1
   ```

   Then open <http://127.0.0.1:8000/tutorial.en.html> (German and Russian
   versions are `tutorial.de.html` and `tutorial.ru.html`) and play through it.
   To try a game on your phone or another computer, or to check a game
   automatically, see [Serving and Checking Games](#serving-and-checking-games).

4. Copy games/tutorial.en.html to a file that reflects your game name.

5. Edit your HTML file and add the title, author and description of
   the game you want to write. At the bottom of the file change the
   name of `tutorial.game.js` to something else (by convention
   *your-game-name*`.game.js`.

6. Copy `tutorial.game.js` to the file name you chose in the last
   step. Open it and begin creating your game.


The default stylesheet uses the Tangerine font for the decorative title when it is
installed, and falls back to a standard serif otherwise. The pages no longer
fetch it from Google, so games work offline and make no outside requests. To
load it from Google again, add this line to your page's `<head>`:

```html
<link href="https://fonts.googleapis.com/css?family=Tangerine" rel="stylesheet">
```

## Themes

A theme changes how a game looks: colours, fonts and background
images. The layout stays the same. Undum ships three sample themes,
all CSS with no image files (`medieval` brings one font for its capitals):

| Theme | Look | Preview |
|---|---|---|
| `night` | A dark look, made from colours only | [tutorial.en.html?theme=night](https://blog.abcdevelopment.co.uk/undum/tutorial.en.html?theme=night) |
| `scifi` | Neon-noir terminal: near-black panels, cyan and magenta lines, a monospace face, glow on headings and links | [tutorial.en.html?theme=scifi](https://blog.abcdevelopment.co.uk/undum/tutorial.en.html?theme=scifi) |
| `medieval` | Illuminated manuscript: black ink on cream vellum, red and lapis accents, a gold frame, and an engraved initial on a tile of red vines opening each passage | [tutorial.en.html?theme=medieval](https://blog.abcdevelopment.co.uk/undum/tutorial.en.html?theme=medieval) |

To try a theme on any game, add `?theme=NAME` to the page address, for
example `tutorial.en.html?theme=scifi`.

To give your game a theme, set it in your game file, next to the speed
settings:

```javascript
undum.game.theme = "night";
```

The `undum-story` skill's `scaffold.mjs --theme NAME` writes that line
for a new game, and its `check_story.mjs` reports a theme name with no
theme file.

The address wins over the game file, so you can preview other themes
on a game that already has one. A theme name is lowercase letters,
digits and hyphens. Any other name is ignored, and a missing theme file
leaves the default look, so a typo never breaks the game. The page
stays hidden until the theme has loaded, so players don't see the
default look flash up first.

To write a theme, copy one of the samples (`night.css` is the simplest;
`scifi.css` and `medieval.css` show extra rules for borders, glows and a
decorated capital) from `games/media/css/themes/` to
`games/media/css/themes/YOURNAME.css` and change the values. Each value
is a CSS custom property (a named setting such as `--page-bg` or
`--link`). They are all listed, with the default look, at the top of
`games/media/css/undum.css`; leave out any you want to keep. The main
ones are:

| Setting | What it colours |
|---|---|
| `--page-bg`, `--page-image` | The page behind everything |
| `--title-bg`, `--title-image` | The title card's frame |
| `--text-panel-bg`, `--text-panel-image` | The story text and the title label |
| `--tools-bg`, `--tools-image` | The side panels |
| `--ink`, `--heading-ink`, `--title-ink` | Story text, headings, the title |
| `--link`, `--accent` | Links; option borders, buttons and bars |
| `--body-font`, `--title-font` | The text font and the decorative title font |

A theme can add ordinary CSS rules too. Use them for your own images:
write `body { background-image: url("mytheme/sky.jpg"); }` rather than
putting the `url()` in a `--...-image` setting. Chrome reads a `url()`
inside a setting relative to `undum.css`, not your theme file, so the
path comes out wrong. Gradients are fine in a setting, but only one per
setting: `undum.css` uses each image setting in a `background` shorthand
with a colour, where a comma-separated list is invalid and the whole
background disappears.

To check a new theme's colours, run
`node skills/undum-story/scripts/check_theme.mjs YOURNAME`: it reports the
contrast of each text colour against its background, and image settings
that would empty a background. The skill's
`references/writing-a-theme.md` lists the other traps.

To check a game in a theme automatically, pass the theme to the
play-through: `node skills/undum-story/scripts/play_story.mjs
games/tutorial.en.html --query theme=scifi`.

Reference documentation, including full API details, is at
[http://idmillington.github.io/undum/](http://idmillington.github.io/undum/),
and is also included in the repository.

The source code for all the files is also heavily commented, so if you
get stuck, go in and read it.


## Deploying

To deploy your game, just upload your HTML file and the `media` folder
to your webserver. You can serve several games with the same look and
feel from the same directory. You need a different HTML file for each
game, and each one should load the correct `.game.js` file at the
end. Add any media you need for your game (images, audio, video), and
the remaining files will be reused.

For example, if you had 3 games: `episode1`, `episode2`, and
`christmas-special`. You'd have a directory structure:

    episode1.html
    episode2.html
    christmas-special.html
    media/
        css/ ...
        img/ ...
        js/
            jquery-3.7.1.min.js
            undum.js
        games/
            episode1/
                episode1.game.js
                ... media for episode 1 ...
            episode2/
                episode2.game.js
                ... media for episode 1 ...
            christmas-special/
                christmas-special.game.js
                ... media for christmas special ...

This assumes you use the same directory lay out that I do. You are
welcome to change things around, of course, as long as you work and
change the references.


## Undum

The name `undum` came from a little project that preceded this code
base. In 2008 I put together a simple browser based game. It was
narrative, but used the grind-based mechanics of games such as
Farmville and Mafia Wars. Because of the grinding, I called it
Carborundum, which I found I couldn't type at speed, so it became
Undum. The code has changed out of all recognition since them, as the
grind-based game moved to Flash. But the name stuck for the Javascript
framework.


## Serving and Checking Games

### Serve locally

Games must be served over http for saving to work. From the repository
root, one command does it (Python 3 comes with macOS and most Linux
systems; on Windows use `python`):

```bash
cd games && python3 -m http.server 8000 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8000/>. Stop the server with Ctrl+C.
`test_webservers/serve.rb` still works but is optional: it needs the
WEBrick gem, which Ruby hasn't shipped since 3.0 (`gem install webrick`).

### Try it on other devices

To play on a phone, tablet or second computer on the same network, serve
on all interfaces instead:

```bash
cd games && python3 -m http.server 8000 --bind 0.0.0.0
```

Find your machine's address (macOS: `ipconfig getifaddr en0`, Linux:
`hostname -I`, Windows: `ipconfig`) and open `http://ADDRESS:8000/` on the
other device. A `.local` name such as `http://my-laptop.local:8000/` also
works on most networks and survives the address changing.

- Both devices must be on the same network; guest Wi-Fi usually keeps
  devices apart. Allow Python through your firewall if asked.
- **Everything in `games/` is visible to anyone on that network,**
  including stories you never commit. Don't leave it running on shared or
  public Wi-Fi.
- Saves live in each browser, per address: a save made at `127.0.0.1`
  won't appear at the network address or on another device.

### Check a game

Two scripts in `skills/undum-story/scripts/` need only Node 22 or newer,
with no `npm install`:

```bash
# Structure: broken links, unknown situations, unreachable scenes, endings.
node skills/undum-story/scripts/check_story.mjs games/tutorial.en.html

# Play: clicks through to the endings in headless Chrome and fails on any
# script error or missing file. Needs Chrome or Chromium installed.
node skills/undum-story/scripts/play_story.mjs games/tutorial.en.html --walks 6
```

Both exit non-zero on failure. The `Check games` GitHub workflow
(`.github/workflows/check-games.yml`) runs both on every committed game,
and checks the links on `games/index.html`, for each pull request and
each push to `main`.

## License

The code, documentation, styles, design and images are all distributed
under the MIT license. This permits you to modify and use them, even
for commercial use. A copy of the MIT license is found in the LICENSE
file.

The one exception is the font in
`games/media/css/themes/medieval/arabesque-initialen.ttf`, which the
`medieval` theme uses for its decorated capitals. It is "Arabesque
Initialen", initials of about 1900 digitised by Dieter Steffmann
(2002, http://www.steffmann.de). It is not covered by the MIT license:
it is freeware, included unchanged, with thanks to Dieter Steffmann, who
offers his digitised fonts for free use.
