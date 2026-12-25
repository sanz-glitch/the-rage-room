# Recorded sounds go here

The game makes its own smash sounds, so this folder can stay empty.

To use a real recording:

1. Put the file in this folder, for example `glass-1.mp3`.
2. Open `js/content.js` and find `SOUND_FILES` at the bottom.
3. Add a line such as `glass: ['sounds/glass-1.mp3', 'sounds/glass-2.mp3'],`.

With more than one file, the game picks one at random each time.

Every object has its own sound. Its name is the `sound` of that object in `js/content.js`, for example `trophy`, `kettle` or `teddy`. Others you can swap: `wall`, `throw`, `bulb`, `broom`, `shot`, `reload`, `blast`, `splat`, `coins`, `breath`.
