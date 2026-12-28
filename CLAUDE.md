# Mimi's Yarn Chase

Browser game in plain JavaScript (ES modules, Canvas 2D). No build step, no dependencies.
See README.md for controls and what each file does.

## Commands

- `npm test`: rule and level tests. Run before every commit.
- `npm start`: serves `public/` at http://localhost:5173

## Design

- The player is Mimi, a real cat: grey tabby with cream patches, green-yellow eyes, pink nose, fluffy tail.
- Core loop: one tap of Space rolls a row of yarn balls straight ahead to the first thing in the way; a tap while facing a ball rolls that row back.
  When balls, furniture and Mimi (who fills the tile she stands on) shut off 12 tiles or fewer (`POCKET`), everything inside is caught, dogs get tangled
  and the balls around it come home. Two rows can shut in most of every room's floor, one row almost none of it: check that when changing a map.
- Never go back to holding a key or walking a ring to use yarn: that was dull and hard to use.
- Yarn blocks Mimi too, so each row is a real choice. She has 16 balls (`YARN_MAX`); when they are all out the oldest come back by themselves, so a tap never fails for lack of yarn.
- One kind of catch at a time: a wave holds a single kind, and the next, harder kind comes only when it is all caught.
  Order, easiest first (`KINDS` in `levels.js`): bagged fish, mouse, pigeon, frog, laser dot.
  At most three kinds a room, so no room gets too long. Later rooms swap easy kinds for harder ones: pigeons unlock in the
  living room, laser dots in the bedroom, frogs in the garden, and the last room has the three hardest.
- Difficulty is layered: waves go from easy to hard, dogs asleep until their wave.
  Prey and dogs also get sharper from room to room (`PACE` in `levels.js`). The tests check that neither ever gets easier.
- Things on the floor must look like they lie on it: no bobbing, no gap to the shadow, and only things that belong on a floor
  (a food bowl), never loose fish. The treats are goldfish in knotted plastic bags of water, one bag filling one tile,
  and never on a tile right above a block, which would hide the fish.
- Style: cosy cottage pixel art, as in the user's reference pictures (laid dining table, wooden furniture,
  kitchen counters, market stall, hedge maze, small chunky cats). Bad Ice Cream is the reference for play, not looks.
  Never copy the characters or art of any reference.
- Animals are small and chunky, after the grey sitting cat in the user's reference: drawn as pixel maps shown at 2x,
  near-black outline, tiny two-pixel eyes, few tones. Every animal and item keeps that same pixel size and level of detail.
- Mimi and the dogs sit (facing forward or backward) only when they are still, on a body no wider than the head. Walking up or down they stand, with the head
  clearly bigger than the small body and the legs side by side, with at most a sliver of floor between them. The tail is raised
  (the bulldog only has a stub).
- Furniture has the animals' level of detail, never more: drawn at half size and shown at 2x, flat surfaces, three tones,
  and one feature that says what it is (cupboard doors, books, a drawer handle). No wood grain, carving, fine patterns or trim.
- Rooms are plain: flat checked floor, bare walls, no loose decoration, and nothing standing on the furniture (no plants).
- Laid yarn is a row of balls, one filling each tile, so rows and columns look the same and animals stop right against it. Never a thin strand, which looks odd as a wall.
  A ball lands with one small hop and then lies still.
- Animals react to yarn: mice can't get past it, the bulldog shoves through, the dachshund goes round and digs only when there is no way round,
  and the puppy leaves Mimi for the nearest ball and sits down to chew it. Pigeons fly over it, frogs leap over it, and the laser dot slips between the balls.
- A flying pigeon can only be caught by shutting it in with yarn. It lands on open floor only, never right above a block, which would hide it, and once landed Mimi can also catch it by walking into it.
- The laser dot is light, so it alone has a soft glow in place of an outline, and no shadow.
- Losing a life is a short, gentle scene, not a jolt: a cat's yowl and an arched, bristling Mimi (body smaller than her head),
  then she turns into a pale angel ghost with a halo that floats up while the room and its clock wait, then she blinks back to normal
  (`SCARE`, `GHOST` in `game.js`). Everything stays solid, no see-through fades. No screen shake, fast flicker or buzzer.
- One near-black warm outline (`INK`), three tones per material from the palette `C` in `tiles.js`,
  clean shapes instead of speckle or gradients, warm rather than neon colours.
- Furniture shows its top and its front. Neighbouring blocks join into one counter, table or hedge.

## Grid rules

- A room is 13 x 11 tiles of 32 px, plus a one-tile wall ring. Rooms are text maps in `public/src/levels.js`.
- Blocks and critters fill one tile; items sit inside it. Centrepieces are 3 x 3 tiles. Block layouts are left-right symmetrical.
- Dogs are drawn bulkier than Mimi.
- No dead ends: every open tile needs at least two open neighbours, or a dog can trap Mimi. The tests check this.

## Code notes

- `game.js` holds rules only and never draws, so it can be tested without a browser.
- All art is drawn in code (`pix.js`, `sprites.js`, `tiles.js`). There are no image files.
- Check interface changes on desktop, a portrait phone and a landscape phone; each has its own layout in `style.css`.
