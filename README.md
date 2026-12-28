# Mimi's Yarn Chase

A pixel-art browser game. You are Mimi, a grey tabby. Grab the goldfish in their bags of water, then hunt
livelier prey by pouncing or looping yarn around it, and stay away from the dogs. Dogs trip over the yarn, but that snaps it.

## Play

| Action | Keyboard | Touch |
|---|---|---|
| Move | Arrow keys or WASD | Pad on the left |
| Lay yarn | Hold Space | Hold "Yarn" |
| Tail swish | X or Shift | "Swish" |
| Pause / mute | P / M | Buttons at the top |
| Menus | Arrow keys or WASD, then Space or Enter. Esc goes back | Tap |

The title screen leads to How to play and to Choose a room, where each cleared room unlocks the next.

## What Mimi catches

One kind at a time: when the last one is caught, the next, harder kind appears.

| Catch | Rooms | How it behaves |
|---|---|---|
| Bagged fish | 1, 2, 3 | Stays still. |
| Mouse | 1, 2, 3, 4 | Runs from Mimi, tires, and won't cross yarn. |
| Pigeon | 2, 4, 5 | Flies over yarn and furniture. Loop it with yarn in the air, or walk into it once it lands. |
| Laser dot | 3, 5 | Too fast to chase and slips under yarn. Pounce while it holds still, or loop it. |
| Frog | 4, 5 | Leaps over yarn and furniture. Pounce when it lands, or loop it. |

A room has at most three kinds, so it stays short. Harder kinds take the place of easy ones in later rooms.

## Difficulty

It builds up in two ways, both set in `public/src/levels.js`:

- **Within a room**, each wave is one kind of catch, from the easiest to the hardest. The kitchen has two waves, every other room three.
  Dogs sleep until the wave that wakes them, and a sleeping dog is harmless.
- **From room to room**, mice walk and run faster and notice Mimi sooner, pigeons fly faster and stay down for less time, frogs and
  laser dots pause for less time, and dogs are quicker,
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
- `public/src/lessons.js`: the How to play steps: their words, and a small scripted scene for each that runs on the real rules.
- `public/src/main.js`: input, menus and the game loop.
- `public/src/audio.js`: sound effects and music.

The font is M PLUS Rounded 1c, kept in `public/fonts/` with its licence (SIL Open Font License).

## Live site

https://mimi-game-alpha.vercel.app

Vercel deploys every push to `main` automatically, with no build step: it serves `public/`.
Other branches get their own preview link, so test features there before merging to `main`.
