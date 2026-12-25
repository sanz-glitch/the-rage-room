# The Rage Room

Smash everything. Nothing you paid for gets broken.

A free 3D browser game for bad days. Pick what made you angry, or write it yourself, and the room fills up with things that belong to that reason: a keyboard for the email, a tiffin for the leftovers, a toy auto for the traffic. Then hold the button until the anger is completely out, look at the mess you made, and decide whether you want to clean it up.

**Play it:** https://sanz-glitch.github.io/the-rage-room/

![A dark red room with things on a shelf breaking into pieces](art/share.jpg)

## How to play

The first time you play, the room shows you everything below in about 17 seconds. You can skip it.

- **Aim** with the crosshair. It shows where the hit will land.
- **Tap** to hit. **Hold** to build up your rage, then let go. A harder hit breaks things into more pieces, and every piece is a point.
- **Pick something up** with the hand and let go. It flies into the wall you're aiming at and smashes. Hold longer to throw harder.
- **Tear** the T-shirt, the report card and the note. On a phone, use two fingers and pull them apart.
- **Choose** the bat, the hammer, the chappal or the machine gun. The gun fires 50 bullets, then reloads itself in a second and a half. Keep holding and it carries on.
- **Break three things quickly** and every point counts double.
- **Watch for surprises** on a string from level 2: a sutli bomb, a gullak and a paint balloon.
- **Fill the rage meter** to go up a level. There are six, and each one changes something in the room. Level 3 brings down a giant T-shirt with your reason printed on it: pull it apart with both hands. If your reason is about getting married, a blow-up auntie turns up instead: hit her until the air runs out. (Guests like her are listed in `GUESTS` in `js/content.js`.) Your best score is saved in your browser.
- **Sweep up** whenever you like, with the button at the bottom left. Drag the broom and push everything off the edge.
- **On a keyboard:** arrow keys choose an object, Space hits it, and 1 to 5 switch tools.

## Put it online with GitHub Pages

1. Create a public repository called `the-rage-room`.
2. Upload everything in this folder. `index.html` must be at the top level.
3. Open **Settings**, then **Pages**.
4. Under **Branch**, choose `main` and `/ (root)`, then press **Save**.
5. Wait a minute or two, then open the link GitHub shows you.

There is nothing to install or build. If your address is different, change the two `sanz-glitch.github.io` links near the top of `index.html`.

To try it on your own computer, run `python3 -m http.server` in this folder and open `http://localhost:8000`. Opening `index.html` by double-clicking won't work.

## Make it yours

| To change | Open |
| --- | --- |
| The reasons, replies, comments, levels and first-time demo | `js/content.js` |
| The email address for suggested objects | `IDEAS_TO` in `js/content.js` |
| How heavy or tough each object is, which reason it belongs to, and the surprises | `js/content.js` |
| The rules: hits, points, double points, bullets | `js/logic.js` |
| Pictures | `art` |
| Sounds | `sounds/README.md` |
| Colours and type | `css/style.css` |

Run `npm test` to check the rules still work. It needs Node 20 or newer.

## Privacy

The game doesn't use your microphone, and nothing about you is sent anywhere. Your best score and sound setting stay in your own browser. "Suggest an object" opens your own email app, so nothing is sent unless you press send.

## Credit

Made by Sana Patel, [@ctrl.alt_sana](https://www.instagram.com/ctrl.alt_sana/).

You are free to use, change and share this if you keep the credit. See `LICENSE`. The room and object pictures were made with ChatGPT.

It uses [three.js](https://threejs.org) for the 3D and [cannon-es](https://github.com/pmndrs/cannon-es) for the physics, both under the MIT licence (copies in `vendor`). The fonts are Protest Revolution, Covered By Your Grace and Barlow Semi Condensed, under the SIL Open Font License, and Homemade Apple, under the Apache License 2.0.
