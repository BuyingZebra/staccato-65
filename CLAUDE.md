# STACCATO-65

A keyboard that types along. Plain HTML, CSS and JavaScript, no build step, no libraries. `README.md` says how it all works.

## Rules

- Keep the look, sound and feel exactly as they are unless the owner asks.
- `main` is the public site. Finished changes the owner asked for go there once all checks pass, without asking again.
  No branches for ordinary changes.
- Every side project of the owner has, without exception: the version in the footer as "Version: 0.1.4" (that is release 14), the debug
  button beside it, an offline copy, and automatic updating. All four come from `kit/`, which is the same in every
  app: change it here only in a way that suits all of them.
- It has to feel like a real keyboard: a key is down while it is held, and never by itself.
- Nothing that is typed may leave the page or be stored.
- Never set `apple-mobile-web-app-status-bar-style` to `black-translucent`. An iPhone then leaves a strip at the bottom that no page can
  reach, and the end of the keyboard with the debug button fell into it (seen by the owner on 0.2.5). The iPhone reads it when the icon is
  added, so icons from before 0.2.6 keep it: for those, `--lost` in `ui/phone.css` gives up the strip.
- Keep the `staccato65.*` settings working for people who already have them.

## Structure

- Containers: `#stage` fills the screen, `#instrument` stands in it and holds `#sheet` (the text, `#bar` with the
  icons) and `#board` (the pictures, the canvas the keys move on).
- Folders: `kit/` what every app shares, `app/` the parts, `data/` made by scripts, `ui/` the look, `pictures/`.
- Each container has a `data-debug-label`, so that the debug view shows it.
- One job per file, named after its part. A part that others use is an object with a few main functions, such as
  `Board.hold`. Parts use each other's main functions only and never change each other's values.
- `app/edit.js` and `app/layout.js` never touch the page, so their tests need no browser.
- Moved code leaves nothing behind.

## Each release

1. Raise the number in `kit.json` by one.
2. `python kit/stamp.py`
3. All the checks in the README.
