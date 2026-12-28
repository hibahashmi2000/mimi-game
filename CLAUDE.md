# Mimi's Yarn Chase

Browser game in plain JavaScript (ES modules, Canvas 2D). No build step, no dependencies.
See README.md for controls and what each file does.

## Commands

- `npm test`: rule and level tests. Run before every commit.
- `npm start`: serves `public/` at http://localhost:5173

## Design

- The player is Mimi, a real cat: grey tabby with cream patches, green-yellow eyes, pink nose, fluffy tail.
- Core loop: one tap of Space rolls a row of yarn balls straight ahead to the first thing in the way; a tap while facing a ball rolls that row back.
  Yarn only blocks the way. Mimi catches prey by touching it, never by shutting it in with yarn. Dogs get in her way or chase her, each breed in its own way.
- When Mimi sits, a short press of a direction only turns her; holding it, or pressing the same way again, walks her (`TURN`, `SAT` in `game.js`).
  While she is walking there is no such wait, so she turns corners without a pause.
- Never go back to holding a key or walking a ring to use yarn: that was dull and hard to use.
- Yarn has no limit and never rolls home by itself. It blocks Mimi too, and when she is stuck behind her own row she must face it and tap. Dogs can also break it.
- One kind of catch at a time: a wave holds a single kind, and the next, harder kind comes only when it is all caught.
  Order, easiest first (`KINDS` in `levels.js`): bagged fish, bell ball, wind-up chick, pigeon, frog, laser dot, mouse.
  Each is as hard as one of the fruits in Bad Ice Cream: fish and bell balls lie still (bananas, lemons), the chick is the strawberry, pigeon the pineapple,
  frog the kiwi, laser dot the cherry, mouse the pear. The mouse comes last because it can't be caught by chasing alone.
  At most three kinds a room, so no room gets too long. Later rooms swap easy kinds for harder ones: chicks come in the kitchen, pigeons in the
  living room, laser dots and mice in the bedroom, frogs in the garden, and the party rooms have the three hardest.
- Dogs differ in how clever they are, after real-life impressions of the breeds (`DOGS` in `levels.js`, one brain each in `game.js`).
  In order: bulldog walks straight and turns only when blocked, puppy charges down the row or column where it saw Mimi until something is in the way, then looks again,
  dachshund follows her path by scent but skips its loops,
  German shepherd takes the shortest way, border collie cuts her off.
- Ten rooms, two for each place. As in Bad Ice Cream, a new dog comes alone, and the next room has one dog more.
  One breed a room until the shepherd; at most two dogs a room, because cleverer dogs count for more.
- Every room before the party rooms is kept open, with at most 11 blocks, so yarn has room to roll and is what stops the dogs.
  They start with a few balls of yarn already lying there (`o` in the map) in place of furniture, never right above a block, which would hide them. It is ordinary yarn: Mimi can roll it back, the puppy chews it, the dachshund leaves it alone unless it is on her scent, and the shepherd mostly runs round it.
  The party rooms are fuller and start without yarn. The tests check this.
- Bedroom 2 and Garden 2 are packed with yarn, after the ice-filled levels of Bad Ice Cream: Mimi starts shut in and has to clear her way.
  Each is the second room of its place, so a new dog is met in an open room first. The dachshunds come down the very tunnel she opens, and the shepherd rips whole rows to reach her.
  Never pack a puppy room: puppies go for yarn first and would leave Mimi alone.
- No sleeping dogs: all are up and moving from the first moment. In return they start far from Mimi, and the two cleverest rest between chases. The puppy never rests, but barks before each charge.
- Waves go from easy to hard, and there is more prey from room to room. The tests check this.
- Every kind of catch has one pace and one behaviour in all rooms (`PACE` in `levels.js`). Never make the same kind faster or sharper in later rooms.
- Things on the floor must look like they lie on it: no bobbing, no gap to the shadow, and only things that belong on a floor
  (a food bowl), never loose fish. The treats are goldfish in knotted plastic bags of water, one bag filling one tile,
  and never on a tile right above a block, which would hide the fish. The fish are orange, red and white, or violet (black was too dull).
  In the living rooms striped bell balls take their place: yellow with blue, pink or purple, a bit smaller than yarn, with the slot of a jingle bell.
  The three colours are mixed in a room, the same on the left as on the right.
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
- The centrepieces (table, couch, bed, stone fountain, cat tree) and the armchairs are the exception: same pixel size, but softer and more detailed, after the cottage furniture sheet the user gave.
  Cushions, pillows and arms are round and plump (`soft` and `form` in `pix.js`), wood has curved tops and turned legs, the table has a gingham cloth
  and chairs tucked in, the bed a stitched quilt, the fountain a round basin and a small bowl, and only its water moves, slowly. Still three tones per material, no carving, and nothing standing on them. Their shadow shows between the legs.
  The couch is drawn two of its pixels wider than its three tiles on each side, so its seats aren't narrow; it still blocks 3 x 3 tiles.
- Rooms are plain: flat checked floor, bare walls, no loose decoration, and nothing standing on the furniture (no plants).
- Laid yarn is a row of balls, one filling each tile, so rows and columns look the same and animals stop right against it. Never a thin strand, which looks odd as a wall.
  A ball lands with one small hop and then lies still.
- Dogs get through yarn as cleverly as they hunt, after the ice breakers in Bad Ice Cream (`tear`, `tears`, `chew` in `DOGS`):
  the bulldog can't break it and just turns, and it never rests;
  the puppy bursts through every ball in its line while it charges, and otherwise runs to nearby yarn to chew it;
  the dachshund tears up any ball lying on Mimi's scent, one at a time;
  the shepherd goes round, or rips a whole row, whichever is quicker;
  the collie hops over single balls, and when yarn still shuts it off from Mimi it smashes all eight tiles around itself, so it can never be penned in.
- A dog about to break a lot of yarn at once stops first, with a "!" and a growl, so there is time to get away.
- Yarn stops chicks, frogs and mice. A pigeon now and then flutters over one ball or block, never over two in a row. Yarn does nothing to the laser dot:
  it slips out from under a ball at once.
- The chick is a clockwork toy, so it never notices Mimi. The pigeon doesn't mind her either. Frogs flee a little slower than she runs, mice exactly as fast, without ever tiring:
  a mouse has to be cut off with yarn or cornered.
- A pigeon in the air is out of reach. It lands and pecks on open floor only, never right above a block, which would hide it. The same goes for where the laser dot turns up.
- The laser dot holds still for a few seconds, blinks slowly, then turns up somewhere else. It is light, so it alone has a soft glow in place of an outline, and no shadow.
- Losing a life is a short, gentle scene, not a jolt: a cat's yowl and an arched, bristling Mimi (body smaller than her head),
  then she turns into a pale angel ghost with a halo that floats up while the room and its clock wait, then she blinks back to normal
  (`SCARE`, `GHOST` in `game.js`). Everything stays solid, no see-through fades. No screen shake, fast flicker or buzzer.
- One near-black warm outline (`INK`), three tones per material from the palette `C` in `tiles.js`,
  clean shapes instead of speckle or gradients, warm rather than neon colours.
- Furniture shows its top and its front. Neighbouring blocks join into one counter, table or hedge.

## Interface

- Colours are dusty blue and cocoa brown, neutral and calm. Every interface colour is in `UI` in `tiles.js`; change the theme there and nowhere else. Never red and beige, and no pink theme. Frames and signs are pixel art.
- The font is a plain rounded one (M PLUS Rounded 1c, in `public/fonts/`), not a pixel font: easy to read, warm, a little nostalgic.
- No captions or messages over a room while it is played, and no "+5" when Mimi catches something: points show only in the score in the corner.
- Title screen, then Choose a room, then the room: separate screens. Choose a room is plain numbered tiles, five a row, each with its stars or a padlock: no names, no pictures. The title screen shows Mimi with one paw on a ball of yarn (`PORTRAIT` in `sprites.js`), a larger pixel drawing with a tilted head, big round eyes and rosy cheeks, inspired by a picture the user sent but not copied from it. Her coat, eyes and yarn have the same colours as in the rooms. Her head is big for her small body, narrow between the ears and widest at the cheeks, which are round, and her ears are close together with softly rounded tips. The outline under her chin is open in the middle, where the neck joins. She smiles a little. Keep it simple, or it looks creepy: no shine in the eyes, one rounded body without a drawn back leg, grey paws with two stripes on each front leg, cream on face and belly only. Pause is a small panel with a plain list.
- The panels after a room, won or lost, look the same and stay short: Mimi's face under the title (happy if it was won, one tear if it was lost), stars if it was won, total score and best score in two rows, two buttons. No explaining text.
- Of two buttons side by side, the main one is on the right (Next room, Try again, Next).
- Buttons in one list or row are all the same size. The main one differs by colour only.
- Mimi's simple face at both ends of the chosen line marks buttons in the pause menu only. Other buttons brighten on hover, and get a ring once the keyboard is used.
- How to play is a square card, the words (left-aligned) above the picture, on every screen size. No pictures of keys.
  Keep it simple: only moving, the swish, yarn, avoiding dogs and catching all prey, each in one or two short sentences. Each step (`LESSONS` in
  `lessons.js`) has a moving scene played by the real rules, and the tests check that it shows what its words promise.

## Sound

- Cute, cheerful retro chiptune, all made in code: tunes in `music.js`, player and effects in `audio.js`. No sound files.
- Each place has its own tune, fast (150 beats a minute or more) with a driving beat, bouncing bass and quick chords, in the spirit of Bad Ice Cream but never copying its music.
  Slow or gentle room tunes were tried and felt too chill. Only the menus have a soft one. All are played by the same small band (rounded pulse lead, triangle bass, noise drums)
  and open with Mimi's call, 5 3 5 1', so they sound like one family. Never raw square waves for music: they are harsh.
- Each kind of catch has its own voice (fish bloop, bell jingle, clockwork chick peep, pigeon coo, frog ribbit, laser dot sparkle, mouse squeak) and ends in a small chime in the key of the tune.
  It sounds the same every time: no rising pitch for catches in a row, which was tried and removed. The fish and bell ball sounds stay the shortest, because there are many.
- Catches and finds are the clearest sounds and the music stays under them. Jingles wait until the last catch has rung.
- Menu buttons tick when chosen, never on hover. The music is silent in the pause menu, on the panels after a room and while a lost life plays out.
- Music and sounds have a switch each, in the corner of the menus and the pause screen, not in the bar over the room, which is too narrow on a phone. `M` and `N` always work.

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
