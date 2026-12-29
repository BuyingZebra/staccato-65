# STACCATO-65

A keyboard that types along. Plain HTML, CSS and JavaScript, no build step, no libraries. `README.md` says how it all works.

## Rules

- Keep the look, sound and feel exactly as they are unless the owner asks.
- Explain a proposed change in plain words first. Show it as a private preview before it goes public.
- `main` is the public site. Do not push to it without a yes. No branches for ordinary changes.
- Nothing that is typed may leave the page or be stored.
- Keep the `staccato65.*` settings working for people who already have them.

## Structure

- Containers: `#stage` fills the screen, `#instrument` stands in it and holds `#sheet` (the text, `#bar` with the
  icons) and `#board` (the pictures, the canvas the keys move on).
- One job per file, named after its part. A part that others use is an object with a few main functions, such as
  `Board.hold`. Parts use each other's main functions only and never change each other's values.
- `edit.js` and `layout.js` never touch the page, so their tests need no browser.
- Moved code leaves nothing behind.

## Each release

1. Raise the number in the footer of `index.html`.
2. `python stamp.py`
3. All the checks in the README.
