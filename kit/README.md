# The kit

What every app has in common. The same folder goes into each app, unchanged: what differs is in the app's own `kit.json`.

- `footer.js`: the footer, with "Version: 1.0.0" and the debug button.
- `debug.js`, `Debug`: a coloured box with a name around every part of the screen.
- `offline.js`, `Offline`: the app works without a connection.
- `update.js`, `Update`: the app takes a new release by itself.
- `kit.css`: how the footer and the debug view look.
- `stamp.py`: run before each release.

## Adding it to an app

1. Copy this folder in.
2. Add `kit.json`: `name` (never the same for two apps), `version`, and `files`, everything the app needs offline.
3. In the page: `kit/kit.css`, and with `defer` `kit/debug.js`, `kit/update.js` and `kit/footer.js`. At the bottom
   `<footer id="footer"><span id="version"></span></footer>`.
4. Give each container a name: `data-debug-label="Board"`. The outermost one also gets `data-debug-outer`.
5. Say when the app must not be interrupted: `Update.waitWhile(()=>timer.running)`.
6. `python kit/stamp.py`, which also makes `sw.js`.

## Versions

Raise one number in `kit.json` for every release: the first for a big change, the second for something new,
the third for a repair.
