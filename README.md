# STACCATO-65

A keyboard that types along with you: https://buyingzebra.github.io/staccato-65/

Click into the box and type. The keys on the page go down and up with yours. They can also be pressed with
the mouse or a finger. Nothing that is typed leaves the page or is stored,
only the choice of light or dark, and of sound on or off.

The board is 65% (67 keys, US). It has no `` ` `` and no F keys, so a real one presses fn with esc, or fn with a
number. It is drawn at life size, 19.05 mm from key to key, on a screen of 96 pixels to the inch.

## How it works

Plain HTML, CSS and JavaScript, with nothing to build. GitHub Pages serves the `main` branch as it is.
Before each release raise the number in the footer of `index.html`, which is how open pages know to update (`update.js`), then run `python stamp.py`, or browsers may mix the new page with old files for a while.

- `index.html`, `style.css`: the box, the board, and the page's own gradient and soft shadow.
- `keyboard.js`: typing. A press plays through three pictures of the key, each a little deeper, on a canvas.
  It draws only while a key moves.
- `sound.js`, `takes.js`: the sound of the keys. Real key presses, made darker, with a dense low body under them.
  `takes.js` is made by `sound/make.py`, not by hand. The recordings are from
  [Keyboard Soundpack #1](https://opengameart.org/content/keyboard-soundpack-1-typing-and-single-keystrokes)
  by Unicae Games (CC0, free for any use). Thank you!
- `keys.js`: the keys and their places. Made by `scene/build.py`, not by hand.
- `pictures/`: the board at rest (clear background), and with all keys down at three depths. The `dark-` set is
  the same, evenly turned down to 79%, with only the lettering lit.
- `tests/typing_check.py`: types on the page in a real browser (needs Playwright). `SHOTS=folder` also saves pictures.

## Changing the board

The board is one 3D scene, rendered by hand. The page never does any 3D work.

1. `scene/layout.py`: keys, sizes, colours, openings in the case. `scene/scene.py`: shapes, materials, light.
2. Look first, about 30 seconds: `python scene/scene.py look 1700 10` makes `scene/work/look.png`.
3. Then all 13 pictures, about 15 to 25 minutes: `python scene/scene.py all 2400 20`.
4. The lettering for the dark set, about 5 minutes: `python scene/scene.py letters 2400 8`.
5. The ambient occlusion, about 15 minutes: `python scene/scene.py ao 2400 8`. Its strength is set in `build.py`.
6. `python scene/build.py` makes `pictures/`, `keys.js` and `icon.png`.

Needs Blender 5 as a Python module (`pip install bpy`), numpy and Pillow.

## Thanks

The soft stepped keys are inspired by the Knob 1, a concept by Benjamin Fryc, and the colours by the NuPhy Halo65.
This project is not connected to either. The lettering is Inter (`scene/Inter-OFL.txt`).
