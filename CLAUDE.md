# Mimi's Yarn Chase

Browser game in plain JavaScript (ES modules, Canvas 2D). No build step, no dependencies.
See README.md for controls and what each file does.

## Commands

- `npm test`: rule and level tests. Run before every commit.
- `npm start`: serves `public/` at http://localhost:5173

## Design

- The player is Mimi, a real cat: grey tabby with cream patches, green-yellow eyes, pink nose, fluffy tail.
- Core loop: hold Space to lay yarn, step back onto the trail to close a loop, everything inside is caught.
  Dogs get in her way or chase her, each breed in its own way, and can be tangled in the yarn.
- One kind of catch at a time: a wave holds a single kind, and the next, harder kind comes only when it is all caught.
  Order, easiest first (`KINDS` in `levels.js`): bagged fish, mouse, pigeon, frog, laser dot.
  At most three kinds a room, so no room gets too long. Later rooms swap easy kinds for harder ones: pigeons unlock in the
  living room, laser dots in the bedroom, frogs in the garden, and the party rooms have the three hardest.
- Dogs differ in how clever they are, after real-life impressions of the breeds (`DOGS` in `levels.js`, one brain each in `game.js`).
  In order: bulldog walks straight and turns only when blocked, puppy charges down the row or column where it saw Mimi until something is in the way,
  dachshund follows her path by scent but skips its loops,
  German shepherd takes the shortest way, border collie cuts her off and hops over yarn.
- Ten rooms, two for each place. As in Bad Ice Cream, a new dog comes alone, and the next room has one dog more.
  One breed a room until the shepherd; at most two dogs a room, because cleverer dogs count for more.
- No sleeping dogs: all are up from the start. In return they stand still for three seconds, start far from Mimi, and the two cleverest rest between chases.
- Waves go from easy to hard, and prey gets sharper from room to room (`PACE` in `levels.js`). The tests check that it never gets easier.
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
- Laid yarn is one thin twisted strand, a quarter of a tile wide, running from the ball to Mimi. It is not a wall of blocks.
- Animals react to the strand: mice won't cross it (Mimi can), the bulldog, dachshund and shepherd trip on it and snap it, the puppy bites it, the collie hops over it.
  Pigeons fly over it, frogs leap over it, and the laser dot slips under it. After a trip a dog steps over yarn for two seconds. Mimi keeps the piece of yarn behind her.
- A flying pigeon can only be caught in a yarn loop. It lands on open floor only, never right above a block, which would hide it, and once landed Mimi can also catch it by walking into it.
- The laser dot is light, so it alone has a soft glow in place of an outline, and no shadow.
- Losing a life is a short, gentle scene, not a jolt: a cat's yowl and an arched, bristling Mimi (body smaller than her head),
  then she turns into a pale angel ghost with a halo that floats up while the room and its clock wait, then she blinks back to normal
  (`SCARE`, `GHOST` in `game.js`). Everything stays solid, no see-through fades. No screen shake, fast flicker or buzzer.
- One near-black warm outline (`INK`), three tones per material from the palette `C` in `tiles.js`,
  clean shapes instead of speckle or gradients, warm rather than neon colours.
- Furniture shows its top and its front. Neighbouring blocks join into one counter, table or hedge.

## Interface

- Colours are dusty blue and cocoa brown, neutral and calm. Every interface colour is in `UI` in `tiles.js`; change the theme there and nowhere else. Never red and beige, and no pink theme. Frames and signs are pixel art.
- The font is a plain rounded one (M PLUS Rounded 1c, in `public/fonts/`), not a pixel font: easy to read, warm, a little nostalgic.
- No captions or messages over a room while it is played.
- Title screen, then Choose a room, then the room: separate screens. Pause is a small panel with a plain list.
- Buttons in one list or row are all the same size. The main one differs by colour only.
- Mimi's simple face at both ends of the chosen line is for the pause menu only. Other buttons brighten on hover, and get a ring once the keyboard is used.
- How to play is a square card, the words (left-aligned) above the picture, on every screen size. No pictures of keys.
  Keep it simple: only moving, the swish, yarn, avoiding dogs and catching all prey, each in one or two short sentences. Each step (`LESSONS` in
  `lessons.js`) has a moving scene played by the real rules, and the tests check that it shows what its words promise.

## Grid rules

- A room is 13 x 11 tiles of 32 px, plus a one-tile wall ring. Rooms are text maps in `public/src/levels.js`.
- Blocks and critters fill one tile; items sit inside it. Centrepieces are 3 x 3 tiles. Block layouts are left-right symmetrical.
- Dogs are drawn bulkier than Mimi.
- Rooms with a bulldog need blocks on the outer edge, or it circles the room for ever and never visits the middle. The tests check this.
- No dead ends: every open tile needs at least two open neighbours, or a dog can trap Mimi. The tests check this.

## Code notes

- `game.js` holds rules only and never draws, so it can be tested without a browser.
- All art is drawn in code (`pix.js`, `sprites.js`, `tiles.js`). There are no image files. The font is the only asset.
- Check interface changes on desktop, a portrait phone and a landscape phone; each has its own layout in `style.css`.
