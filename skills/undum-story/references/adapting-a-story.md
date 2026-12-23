# Designing and adapting stories for Undum

Read this before writing the story map. Each point gives its reason, so you can
judge cases it doesn't cover.

## What makes Undum different

- **The transcript is the product.** Text stays on the page as the player moves
  on, and the links they didn't take become plain text. Write so that the
  page reads as continuous prose at the end. Put choice prompts such as
  "Where now?" or "Choose:" in `transient` elements so they disappear.
- **Links belong in the sentences.** "You could <a href='door'>try the door</a>
  or <a href='./listen'>listen at it</a>" reads better than a list of
  options. Use a `choices` block only for menus that change with state, such as
  a hub, inventory or topic list.
- **Qualities are seasoning.** Undum's own tutorial says it isn't built for
  heavy stat management. The prose should state anything important. A
  quality is worth adding only when it changes which options appear or what
  text is shown.

## Shaping the branches

Branches multiply. If every choice in a 6-step story leads somewhere
different, you need 64 scenes. Use these patterns instead:

1. **Branch and bottleneck.** Paths split, then meet again at a key scene. What
   happened on the way can be remembered with a quality or a sandbox flag and
   mentioned later ("Your hands are still wet from the river…").
2. **Actions for flavour.** Examining or talking to someone uses `./action`
   links that write text and leave the player where they are. This adds depth
   without adding scenes.
3. **Gated options.** `canView` and `canChoose` show options based on
   earlier choices. This rewards the player without needing a separate path.
4. **Few, distinct endings.** 2–4 endings that differ in meaning, not just
   wording. Each should feel earned by the path that led to it.

A healthy short story map: 8–20 situations, 1–3 bottlenecks, 2–4 endings, and
5–15 actions in total.

## Adapting an existing short story

1. **Find the decision points.** Read the source and mark each place where
   a character makes a choice, or where the story could plausibly have gone
   another way. These become your branch points. Everything between two of
   them becomes one situation, or a few.
2. **Keep the original plot as one complete path.** A reader who makes
   the original character's choices should read something close to the
   original story. The other branches are "what if" paths, and they should
   come back to the original plot or end in an alternative ending.
3. **Keep the author's voice.** Reuse the original sentences wherever the
   player is on the canonical path. On new branches, match the original's
   sentence length, vocabulary and tone, so the additions don't stand out.
4. **Turn description into actions.** Long descriptive paragraphs can become
   optional `./examine` actions, which keeps each scene short and lets the
   player choose how deep to go.
5. **Choose the viewpoint deliberately.** Undum games are usually second
   person ("You open the door"). A third-person original can stay in third
   person if the player is guiding a character rather than being one. Pick one
   and keep to it.
6. **Credit the source.** Put the author, title, year and rights status in
   the page's credits line (`--credit` in `scaffold.mjs`). If the person's
   rights to the text aren't clear, ask before you put it in the repository.

## Writing the map

Use this format for the story map, so it's quick to review and easy to check against the
code:

```
start            — Arrival at the lighthouse.         → stairs, ./look-sea
stairs           — The climb; the lamp is out.         → lamp-room, ./count-steps
lamp-room        — BOTTLENECK. Choose: relight / wait → relight, wait
relight          — Lamp burns; ship turns away.        → end-saved
wait             — Darkness; the ship comes closer.    → end-wreck, end-ghost (if courage>1)
end-saved        — ENDING (canonical)
end-wreck        — ENDING
end-ghost        — ENDING (gated: courage > 1)
Qualities: courage (int, start 1; +1 at ./count-steps)
```

Once the map is agreed, every arrow should be a real link in the game file.
`check_story.mjs` confirms that.
