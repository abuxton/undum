// ---------------------------------------------------------------------------
// {{TITLE_TEXT}} by {{AUTHOR_TEXT}}
//
// STORY MAP (keep this current — check_story.mjs verifies the links exist)
//   start   — Opening scene.                → ending
//   ending  — ENDING
// Qualities: (none yet)
// ---------------------------------------------------------------------------

/* Unique id for this game; saves are stored under id + version. */
undum.game.id = "{{UUID}}";

/* Bump this whenever you change content people may have saved. */
undum.game.version = "1.0";

undum.game.fadeSpeed = 1500;
undum.game.slideUpSpeed = 500;
undum.game.mobileHide = 2000;

/* Optional look: a theme from games/media/css/themes/, e.g. "night",
 * "scifi" or "medieval". scaffold.mjs --theme NAME fills this in. */
// undum.game.theme = "night";

undum.game.situations = {
    start: new undum.SimpleSituation(
        "<h1>{{TITLE}}</h1>\
        <p>Replace this with the opening scene.</p>\
        <p class='transient'><a href='ending'>Continue...</a></p>"
    ),

    ending: new undum.SimpleSituation(
        "<p>Replace this with an ending.</p>\
        <h1>The End</h1>"
    )
};

undum.game.start = "start";

/* Only qualities defined here are shown in the character panel. */
undum.game.qualities = {
};

/* Every quality's `group` must be a key here. */
undum.game.qualityGroups = {
};

undum.game.init = function(character, system) {
    system.setCharacterText("<p></p>");
};
