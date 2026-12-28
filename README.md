# Mimi's Yarn Chase

A pixel-art browser game. You are Mimi, a grey tabby. Grab the goldfish in their bags of water, then hunt
livelier prey by touching it, and stay away from the dogs. Rows of yarn balls stop mice and the bulldog, but the cleverer dogs get through.

## Play

| Action | Keyboard | Touch |
|---|---|---|
| Move | Arrow keys or WASD | Pad on the left |
| Roll out a row of yarn, or roll it back | Space | "Yarn" |
| Tail swish | X or Shift | "Swish" |
| Pause / mute | P / M | Buttons at the top |

## Yarn

One tap rolls a row of yarn balls straight ahead until something stops it. The row blocks the way, for Mimi too. Tap again while facing it to roll it back.
There are 16 balls. When they are all out, the oldest roll home by themselves.

Yarn never catches anything by itself: use it to cut off a mouse or keep a dog away, then touch the prey to catch it.

The bulldog never rests. The dachshund and the puppy run for a few seconds, then stop to pant, but still catch Mimi if she walks into them.

| Dog | What it does about yarn |
|---|---|
| Bulldog | Can't break it, so it has to go round. With no way round, it wanders about on its own side. |
| Dachshund | The clever one: goes round it or tears through, whichever is quicker. |
| Puppy | Stops to chew the nearest ball. |

## What Mimi catches

One kind at a time: when the last one is caught, the next, harder kind appears.

| Catch | Rooms | How it behaves |
|---|---|---|
| Bagged fish | 1, 2, 3 | Stays still. |
| Mouse | 1, 2, 3, 4 | Runs from Mimi, tires, and can't get past yarn. |
| Pigeon | 2, 4, 5 | Flies over yarn and furniture. Walk into it once it lands. |
| Laser dot | 3, 5 | Too fast to chase and slips between balls of yarn. Pounce while it holds still. |
| Frog | 4, 5 | Leaps over yarn and furniture. Pounce when it lands. |

A room has at most three kinds, so it stays short. Harder kinds take the place of easy ones in later rooms.

## Difficulty

It builds up in two ways, both set in `public/src/levels.js`:

- **Within a room**, each wave is one kind of catch, from the easiest to the hardest. The kitchen has two waves, every other room three.
  Dogs sleep until the wave that wakes them, and a sleeping dog is harmless.
- **From room to room**, mice walk and run faster and notice Mimi sooner, pigeons fly faster and stay down for less time, frogs and
  laser dots pause for less time, and dogs are quicker,
  see further and, apart from the bulldog, which never rests, rest less (`PACE`).

## Run it

No build step and no dependencies. `npm start` serves `public/` at http://localhost:5173
(needs Python 3), and `npm test` runs the rule tests.

## Layout

- `public/src/game.js`: the rules (movement, yarn, dog behaviour). No drawing, so it can be tested.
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
