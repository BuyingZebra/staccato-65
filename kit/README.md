# The kit

What every app has in common. The same folder goes into each app, unchanged: what differs is in the app's own `kit.json`.

- `footer.js`: the footer, with "Version: 0.1.4" and the debug button.
- `debug.js`, `Debug`: a coloured box with a name around every part of the screen.
- `offline.js`, `Offline`: the app works without a connection.
- `update.js`, `Update`: the app takes a new release by itself.
- `kit.css`: how the footer and the debug view look.
- `stamp.py`: run before each release.

## Adding it to an app

1. Copy this folder in.
2. Add `kit.json`: `name` (never the same for two apps), `version` (a plain number), and `files`, everything the app needs offline.
3. In the page: `kit/kit.css`, and with `defer` `kit/debug.js`, `kit/update.js` and `kit/footer.js`. At the bottom
   `<footer id="footer"><span id="version"></span></footer>`.
4. Give each container a name: `data-debug-label="Board"`. The outermost one also gets `data-debug-outer`.
5. Say when the app must not be interrupted: `Update.waitWhile(()=>timer.running)`.
6. `python kit/stamp.py`, which also makes `sw.js`.

## Versions

`version` in `kit.json` is a plain number that goes up by one with every release: 14, 15, 16. The footer shows it with
its figures apart, as "Version: 0.1.4". So 100 is 1.0.0, and 241 is 2.4.1.
