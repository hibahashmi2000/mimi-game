# Mimi's Yarn Chase

A pixel-art browser game. You are Mimi, a grey tabby. Grab the goldfish in their bags of water, catch mice
and butterflies by looping yarn around them, and stay away from the dogs. Mice won't cross the yarn.
Dogs trip over it, but that snaps it.

## Play

| Action | Keyboard | Touch |
|---|---|---|
| Move | Arrow keys or WASD | Pad on the left |
| Lay yarn | Hold Space | Hold "Yarn" |
| Tail swish | X or Shift | "Swish" |
| Pause / mute | P / M | Buttons at the top |

## Difficulty

It builds up in two ways, both set in `public/src/levels.js`:

- **Within a room**, there are three waves. Fish in bags of water, which stay still, come first. Then come mice and butterflies.
  Dogs sleep until the wave that wakes them, and a sleeping dog is harmless.
- **From room to room**, mice walk and run faster and notice Mimi sooner, butterflies rest less, and dogs are quicker,
  see further and rest less (`PACE`).

## Run it

No build step and no dependencies. `npm start` serves `public/` at http://localhost:5173
(needs Python 3), and `npm test` runs the rule tests.

## Layout

- `public/src/game.js`: the rules (movement, yarn loops, dog behaviour). No drawing, so it can be tested.
- `public/src/levels.js`: rooms as 13 x 11 text maps, one character per tile. Start here to add a level.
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
