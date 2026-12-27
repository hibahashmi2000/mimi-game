# Mimi's Yarn Chase

Browser game in plain JavaScript (ES modules, Canvas 2D). No build step, no dependencies.
See README.md for controls and what each file does.

## Commands

- `npm test`: rule and level tests. Run before every commit.
- `npm start`: serves `public/` at http://localhost:5173

## Design

- The player is Mimi, a real cat: grey tabby with cream patches, green-yellow eyes, pink nose, fluffy tail.
- Core loop: hold Space to lay yarn, step back onto the trail to close a loop, everything inside is caught.
  Dogs chase Mimi and can be tangled in the yarn.
- Style reference is Bad Ice Cream: bright, detailed, shaded pixel art. Avoid flat surfaces and dull colours.
  It should feel related to that game, never copy its characters or art.

## Grid rules

- A room is 13 x 11 tiles of 32 px, plus a one-tile wall ring. Rooms are text maps in `public/src/levels.js`.
- Blocks, items and critters fill one tile. Centrepieces are 3 x 3 tiles. Block layouts are left-right symmetrical.
- Dogs are drawn bulkier than Mimi.
- No dead ends: every open tile needs at least two open neighbours, or a dog can trap Mimi. The tests check this.

## Code notes

- `game.js` holds rules only and never draws, so it can be tested without a browser.
- All art is drawn in code (`pix.js`, `sprites.js`, `tiles.js`). There are no image files.
- Check interface changes on desktop, a portrait phone and a landscape phone; each has its own layout in `style.css`.
