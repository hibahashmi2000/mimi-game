# Mimi's Yarn Chase

A pixel-art browser game. You are Mimi, a grey tabby. Grab the goldfish in their bags of water and the bell balls, then hunt
livelier prey by touching it, and stay away from the dogs. Rows of yarn balls block the way, but the cleverer dogs get through.

## Play

| Action | Keyboard | Touch |
|---|---|---|
| Move | Arrow keys or WASD | Pad on the left |
| Turn without moving | A short press while Mimi sits. Hold, or press again, to walk | The same, on the pad |
| Roll out a row of yarn, or roll it back | Space | "Yarn" |
| Tail swish | X or Shift | "Swish" |
| Pause | P | Button at the top |
| Music / sounds on or off | M / N, at any time | Two buttons in the corner of every menu and the pause screen |
| Menus | Arrow keys or WASD, then Space or Enter. Esc goes back | Tap |

The title screen leads to How to play and to Choose a room, where each cleared room unlocks the next.

## Yarn

One tap rolls a row of yarn balls straight ahead until something stops it. The row blocks the way, for Mimi too. Face it and tap again to roll it back.
There is no limit to how much yarn is out, and it stays until Mimi rolls it back or a dog breaks it.
Every room except the two party rooms starts with some yarn already on the floor. It works just the same.
Bedroom 2 and Garden 2 are packed with it, so Mimi has to clear her way through.

Yarn never catches anything by itself: use it to cut off a mouse or slow a dog down, then touch the prey to catch it.

## What Mimi catches

One kind at a time: when the last one is caught, the next, harder kind appears.

| Catch | Rooms | How it behaves |
|---|---|---|
| Bagged fish | 1, 2, 5, 6 | Stays still. Orange, red and white, or violet. |
| Bell ball | 3, 4 | Stays still. Yellow with blue, pink or purple stripes. |
| Wind-up chick | 1 to 4 | Trundles slowly straight on and turns when something is in the way. Never notices Mimi. |
| Pigeon | 3, 4, 7, 8 | Struts about. Now and then it flutters over a single ball or block, but never over two in a row. Out of reach in the air. |
| Frog | 7 to 10 | Hops away when Mimi comes near, a little slower than her. Can't get past yarn. |
| Laser dot | 5, 6, 9, 10 | Holds still for a few seconds, blinks, then turns up somewhere else. Yarn doesn't hold it. |
| Mouse | 5 to 10 | Runs from Mimi exactly as fast as she does and never tires. Cut it off with yarn. |

They are listed from easiest to hardest. Each kind behaves the same, at the same pace, in every room.

A room has at most three kinds, so it stays short. Harder kinds take the place of easy ones in later rooms.

## Things to find

A full food bowl gives back a lost heart. Catnip lets Mimi bowl dogs over for a while. Sitting still in a box hides her and wipes her scent.

## The dogs

Each breed has its own brain, from the simplest to the cleverest.

| Dog | Brain | What it does about yarn | How to beat it |
|---|---|---|---|
| Bulldog | Walks straight until it bumps into something, then turns any way. Never looks for Mimi, never rests. | Nothing: it is a wall. | Stay out of its line, or put yarn in it. |
| Puppy | When it sees Mimi down a clear row or column, charges straight on until something is in the way, then looks for her again at once. Can't see her through yarn. | Bursts through every ball while charging. Otherwise runs to nearby yarn and chews it. | Step round a corner, or distract it with yarn. |
| Dachshund | Finds Mimi's scent and follows her path, skipping any loops in it. | Tears up balls on the trail, half a second each. | Swish or hide in a box to wipe the scent, or outrun it: scent fades after 10 seconds. |
| German shepherd | Takes the shortest way to Mimi, with rests. | Goes round, or stops for a moment and rips the whole row. | Get away while it stops to rip, or hide. |
| Border collie | Runs to where Mimi is going, with rests. | Hops over single balls. If yarn still shuts it off from Mimi, it crouches and smashes every ball around it. | Double back, and run when it crouches. |

A swish and catnip work on every dog. All dogs are up and moving from the start.

## Rooms

There are five places with two rooms each. The first room of a place brings one new dog, alone. The second adds one more dog.

| Rooms | Dogs in the first | Dogs in the second |
|---|---|---|
| Kitchen | bulldog | 2 bulldogs |
| Living room | puppy | 2 puppies |
| Bedroom | dachshund | 2 dachshunds |
| Garden | shepherd | shepherd, bulldog |
| Party | collie | collie, puppy |

## Difficulty

All of it is set in `public/src/levels.js`:

- **Within a room**, each wave is one kind of catch, from the easiest to the hardest. The kitchens have two waves, every other room three.
- **From room to room**, there is more prey, and each new place has harder kinds. How fast each kind is stays the same everywhere (`PACE`).
- **From place to place**, the dogs get cleverer (`DOGS`). To make a dog easier, lengthen its `rest` first (only the shepherd and the collie have one), then lower its `speed`.

## Stars

Clearing a room earns one star, losing no hearts a second, and beating the clock a third.

## Run it

No build step and no dependencies. `npm start` serves `public/` at http://localhost:5173
(needs Python 3), and `npm test` runs the rule tests.
To try any room without winning your way there, add `?unlock` to the address.

## Layout

- `public/src/game.js`: the rules (movement, yarn, dog behaviour). No drawing, so it can be tested.
- `public/src/levels.js`: rooms as 13 x 11 text maps, one character per tile. Start here to add a level.
- `public/src/pix.js`: the small pixel-drawing toolkit the art is made with.
- `public/src/sprites.js`: characters and items.
- `public/src/tiles.js`: the colour palette, blocks, walls, floors, centrepieces and interface frames.
- `public/src/render.js`: draws the room and characters.
- `public/src/lessons.js`: the How to play steps: their words, and a small scripted scene for each that runs on the real rules.
- `public/src/main.js`: input, menus and the game loop.
- `public/src/save.js`: carries stars over from the first, five-room version.
- `public/src/music.js`: the tunes, written as text. Start here to change a melody.
- `public/src/audio.js`: plays the tunes and makes the sound effects.

The font is M PLUS Rounded 1c, kept in `public/fonts/` with its licence (SIL Open Font License).

## Live site

https://mimi-game-alpha.vercel.app

Vercel deploys every push to `main` automatically, with no build step: it serves `public/`.
Other branches get their own preview link, so test features there before merging to `main`.
