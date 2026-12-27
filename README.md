# Mimi's Yarn Chase

A pixel-art browser game. You are Mimi, a grey tabby. Catch mice and butterflies by
looping yarn around them, and stay away from the dogs. Mice won't cross the yarn. Dogs trip
over it, but that snaps it.

## Play

| Action | Keyboard | Touch |
|---|---|---|
| Move | Arrow keys or WASD | Pad on the left |
| Lay yarn | Hold Space | Hold "Yarn" |
| Tail swish | X or Shift | "Swish" |
| Pause / mute | P / M | Buttons at the top |

## Run it

No build step and no dependencies. `npm start` serves `public/` at http://localhost:5173
(needs Python 3), and `npm test` runs the rule tests.

## Layout

- `public/src/game.js`: the rules (movement, yarn loops, dog behaviour). No drawing, so it can be tested.
- `public/src/levels.js`: rooms as 13 x 11 text maps, one character per tile, plus which blocks
  have a flowerpot on them. Start here to add a level.
- `public/src/pix.js`: the small pixel-drawing toolkit the art is made with.
- `public/src/sprites.js`: characters and items.
- `public/src/tiles.js`: the colour palette, blocks, walls, floors, centrepieces and interface frames.
- `public/src/render.js`: draws the room and characters.
- `public/src/main.js`: input, menus and the game loop.
- `public/src/audio.js`: sound effects and music.

## Live site

https://mimi-game-alpha.vercel.app

Vercel deploys every push to `main` automatically, with no build step: it serves `public/`.
Other branches get their own preview link, so test features there before merging to `main`.
