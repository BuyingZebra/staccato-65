# STACCATO-65

A keyboard that types along with you: https://buyingzebra.github.io/staccato-65/

Click into the box and type. The keys on the page go down and up with yours. They can also be pressed with
the mouse or a finger. Nothing that is typed leaves the page or is stored,
only the choice of light or dark, and of sound on or off.

The board is 65% (67 keys, US). It has no `` ` `` and no F keys, so a real one presses fn with esc, or fn with a
number. It is drawn at life size, 19.05 mm from key to key, on a screen of 96 pixels to the inch.

## How it works

Plain HTML, CSS and JavaScript, with nothing to build. GitHub Pages serves the `main` branch as it is.
Every part has its own file.

- `index.html`: the page. `kit.json`: its name, version and files.
- `kit/`: the footer, the debug view, the offline copy and automatic updating, the same in every app. See `kit/README.md`.
  `sw.js` is made by it.
- `ui/style.css`, `ui/phone.css`: how it looks, and how it is laid out on a phone.
- `data/keys.js`: the keys and their places. Made by `scene/build.py`, not by hand.
- `data/takes.js`: the sound of the keys. Real key presses, made darker, with a dense low body under them. Made by
  `sound/make.py`, not by hand. The recordings are from
  [Keyboard Soundpack #1](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes)
  by Unicae Games (CC0, free for any use). Thank you!
- `app/screen.js`: on which side the camera is, when a phone lies on its side.
- `app/layout.js`, `Layout`: which keys of the board stand in for real ones that it does not have.
- `app/edit.js`, `Edit`: the text, the caret, the selection and undo, as plain values.
- `app/sound.js`, `Sound`: plays the keys.
- `app/board.js`, `Board`: the pictures and how the keys move. A press plays through three pictures of the key, each a
  little deeper, on a canvas. It draws only while a key moves.
- `app/sheet.js`, `Sheet`: draws the text, the caret and the selection. It is no text field, so that a phone brings no
  keyboard, menus or suggestions of its own.
- `app/commands.js`, `Commands`: what each key does. The board and a real keyboard share it.
- `app/input.js`: the real keyboard.
- `app/touch.js`: a finger or the mouse on the board.
- `app/settings.js`: light or dark, sound on or off. `app/report.js` says how the sound is doing, only when asked for:
  five quick taps on the speaker, or `?sound` at the end of the address.
- `pictures/`: the board at rest (clear background), and with all keys down at three depths. The `dark-` set is
  the same, evenly turned down to 79%, with only the lettering lit.

## Four live keys

`live/` is a trial, opened by 3D in the middle of the footer: four keys that the phone draws itself with three.js, in place of
pictures. It is not part of the offline copy and the app uses nothing of it.

- `scene/live.py`: works out in Blender how much light reaches each spot of the keys and the case, in colour, with all keys up and
  with each key at five depths, and writes `live/light.webp`, `ground.webp`, `letters.png` and `shapes.bin`. Shapes, colours and lamps are those of the board.
- `live/keys.js`: moves the keys and blends that light along. What the plastic mirrors is worked out live, for the eye's own angle. If two keys
  are down, their effects on the light are added up, which is nearly right.
- `live/page.js`: fingers, mouse and keyboard, and how often a second it draws.
- `live/three.js`: [three.js](https://threejs.org) 0.188 (MIT, see `three-LICENSE.txt`), only the parts used, made smaller with esbuild.

## The keys

As on a real keyboard: hold shift, ctrl or fn, and press the other key. No key stays down by itself.

- ctrl with A, C, X, V, Z, Y: select all, copy, cut, paste, undo, redo. Ctrl with shift and Z also redoes.
- ctrl with an arrow, backspace or del: by the word. Shift with a key that moves the caret: select.
- ins: write over what is there. Shift with ins pastes, ctrl with ins copies.
- page up, page down: start and end of the text. Fn with left or right: start and end of the row.
- fn with esc: the `` ` ``. Esc: let go of the selection.
- On the sheet: tap to put the caret, drag to select, two taps for a word, three for everything.
- On a Mac, cmd takes the place of ctrl, and option that of ctrl for words. Accents made with two keys do not work.

## Each release

1. Raise the number in `kit.json` by one. Release 14 shows as 0.1.4.
2. `python kit/stamp.py` marks every file with its content. A device takes a release only if every file fits its mark.
3. `node --test tests/*.test.mjs` takes a second and needs no browser.
4. In a real browser (needs Playwright): `python tests/typing_check.py` types on the page (`SHOTS=folder` also saves
   pictures), `tests/sheet_check.py` tries what every key does, `tests/faults_check.py` breaks things around it, `tests/update_check.py` goes offline and updates,
   `tests/kit_check.py` opens the debug view, `tests/live_check.py` presses and turns the four live keys.

## Changing the board

The board is one 3D scene, rendered by hand. The page never does any 3D work.

1. `scene/layout.py`: keys, sizes, colours, openings in the case. `scene/scene.py`: shapes, materials, light.
2. Look first, about 30 seconds: `python scene/scene.py look 1700 10` makes `scene/work/look.png`.
3. Then all 13 pictures, about 15 to 25 minutes: `python scene/scene.py all 2400 20`.
4. The lettering for the dark set, about 5 minutes: `python scene/scene.py letters 2400 8`.
5. The ambient occlusion, about 15 minutes: `python scene/scene.py ao 2400 8`. Its strength is set in `build.py`.
6. `python scene/build.py` makes `pictures/`, `data/keys.js` and `icon.png`.

Needs Blender 5 as a Python module (`pip install bpy`), numpy and Pillow.

## Thanks

The soft stepped keys are inspired by the Knob 1, a concept by Benjamin Fryc, and the colours by the NuPhy Halo65.
This project is not connected to either. The lettering is Inter (`scene/Inter-OFL.txt`).
