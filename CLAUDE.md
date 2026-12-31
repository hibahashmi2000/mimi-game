# Mimi Mayhem

Browser game in plain JavaScript (ES modules, Canvas 2D). No build step, no dependencies.
See README.md for controls and what each file does.

## Commands

- `npm test`: rule and level tests. Run before every commit.
- `npm start`: serves `public/` at http://localhost:5173

## Design

- The player is Mimi, a real cat: grey tabby with cream patches, green-yellow eyes, pink nose, fluffy tail.
- Core loop: one tap of Space lays a row of cardboard boxes straight ahead to the first thing in the way; a tap while facing a box takes that row back.
  Boxes block the way, and hold prey they land on. Mimi catches prey by touching it, never by shutting it in with boxes. Dogs get in her way or chase her, each breed in its own way.
- When Mimi sits, a short press of a direction only turns her; holding it, or pressing the same way again, walks her (`TURN`, `SAT` in `game.js`).
  While she is walking there is no such wait, so she turns corners without a pause.
  Keep the wait very short, or she feels sticky. She always walks at the same speed: hurrying over the first tile to make up for the wait was tried and felt weird.
- Boxes took the place of balls of yarn, because the user wanted a cube: a box fills its tile, like the ice blocks in Bad Ice Cream. The rules are the same as they were for yarn.
- Never go back to holding a key or walking a ring to lay them: that was dull and hard to use.
- Boxes have no limit and never come back by themselves. They block Mimi too, and when she is stuck behind her own row she must face it and tap. Dogs can also break them.
- One kind of catch at a time: a wave holds a single kind, and the next, harder kind comes only when it is all caught.
  Order, easiest first (`KINDS` in `levels.js`): bagged fish, bell ball, wind-up chick, pigeon, frog, laser dot, mouse.
  Each is as hard as one of the fruits in Bad Ice Cream: fish and bell balls lie still (bananas, lemons), the chick is the strawberry, pigeon the pineapple,
  frog the kiwi, laser dot the cherry, mouse the pear. The mouse comes last because it can't be caught by chasing alone.
  At most three kinds a room, so no room gets too long. Levels 1 to 5 are the exception, by the user's own layouts: two or three waves each of the same kind in other colours, and nothing that moves. Fish, first orange, then red (level 1) or violet (level 2), bell balls, first blue, then purple (level 3), and fish again, first red, then violet (level 4), or red, violet, orange (level 5).
  Later rooms swap easy kinds for harder ones: laser dots and mice come in level 6, pigeons and frogs in 7 and 8, and the party rooms have the three hardest.
  No room has a wind-up chick for now: it was only in rooms that the user has replaced.
- Eleven breeds, each after one enemy of Bad Ice Cream, from the user's own table (`DOGS` in `levels.js`, one brain each in `game.js`).
  Speeds are shares of Mimi's, who runs at 5 tiles a second (`MIMI`).
  - Never look for her: bulldog (troll, 0.85) goes straight on and always turns right when blocked, so it walks squares; puppy (black and white cow, 0.6) turns any way.
  - Chase by the open way and can't break boxes: pug (blue cow, 0.65), dalmatian (yellow cow, 0.9), and the beagle (pot creature), which wanders 6 s at 0.6, howls for 0.6 s, and then chases 6 s at 0.9.
  - Go straight for her, through boxes: dachshund (orange squid, 0.6), collie (blue squid, 0.85). Goes round, and breaks boxes only when shut off: German shepherd (green squid, 0.7).
  - Greyhound (log man): wanders at 0.7, and when she is in a clear line it yips and charges at 1.5 until something is in the way. The impact stops it for 0.45 s, and it walks on a tile before it looks again.
  - Poodle (duck): 0.5, and jumps single boxes at 1.25.
  - Jack Russell (jumping ball tower): hops at 0.65, and tunnels under boxes at 0.7 when shut off.
- Only the first five breeds and the beagle (level 5) are in the rooms so far; the user will redo the rooms. `?dogs=pug,terrier` in the address puts any breeds in every room, to try them out.
- Ten rooms, called "Level 1" to "Level 10" by their place in `ROOMS`, never by their setting, which can change (the user's own wish; they were "Kitchen 1" and so on before). For now levels 1 to 3 are kitchens, 4 is a garden, 5 and 6 bedrooms, 7 and 8 gardens, 9 and 10 party rooms. None is a living room, but the setting stays in the studio. As in Bad Ice Cream, a new dog comes alone, and the next room has one dog more.
  At most two dogs a room, except where the user chose more: three bulldogs in level 2, four puppies in level 3. That makes level 3 harder than level 4 after it.
- The plan of which kinds, dogs and how much prey come when holds only for rooms the user has not laid out yet (6 to 10). The user's own are in `OWN` in the tests: add a room there when the user gives it a new layout.
- Levels 6 to 10 are hidden for now, by the user, so players see five rooms, all of them the user's own layouts and without anything that moves but the dogs. Show a room again when the user has laid it out or asks for it.
- Every room before the party rooms is kept open, with at most 11 blocks, so there is space for long rows of boxes and they are what stops the dogs.
  They start with a few boxes already standing there (`o` in the map) in place of furniture, never right above a block, which would hide them. They are ordinary boxes: Mimi can take them back, and dogs treat them like any other.
  The party rooms are fuller and start without boxes. The tests check this.
- Level 1 is the user's own layout from the studio, 16 x 16: a ring of boxes along the wall and four corners of boxes round the table. It has 78 boxes, but Mimi does not start shut in.
- Level 2 is the user's own layout too, 16 x 16 and packed with boxes. Mimi starts in a short lane of her own, each bulldog is shut in another, and fish lie in single gaps. No dog there gets through boxes: they come out only where Mimi clears a way.
  It is not the same on the left and the right, and has boxes right above the table.
- Level 3 is the user's own layout, 14 x 13, and took the place of a living room: a ring of boxes along the wall, single boxes round the table, and a puppy in each corner.
  One puppy starts 3 steps from Mimi, but she starts in a gap between two boxes and it runs past the end of it. Two balls of the second wave lie right above the table, half behind its chairs.
- Level 4 is the user's own layout, 13 x 13: a square of 7 x 7 boxes with a dachshund shut in its middle, and rows of cut logs that part the rest in four. Mimi starts in one empty corner, and has to clear a way through the boxes to the others.
  The fish lie in two opposite corners, first in the two beside hers, then in her own and the one opposite, so they are not the same on the left and the right. Two violet ones and a box lie right above a log.
- Level 5 is the user's own layout, 14 x 12: four rings of eight boxes, a washing machine in the middle and a beagle. The last wave is one orange fish inside each ring, so Mimi has to open them. Until then the hole in a ring is a dead end.
- Levels 6 and 8 are packed with boxes too, after the ice-filled levels of Bad Ice Cream: Mimi starts shut in and has to clear her way.
  Each comes second with its dog, so a new dog is met in an open room first. The dachshunds dig straight for her, and the shepherd smashes its way to her.
  Pack a room only if it has a dog that gets through boxes, or no dog will reach her (level 2 is the user's exception).
- Set pieces follow those of Bad Ice Cream, sizes included, from the user's own table (`PIECES` in `levels.js`, the table is in README.md). The user plans each room, and its size, later.
  - Blockers (`block`) can't be broken by anyone. They must look as heavy as bricks: a wicker hamper, cubby shelf, pouffe and scratching post were turned down as too light.
    Every 1x1 blocker fills its tile edge to edge, so a few along the edge of a room look like an even wall.
  - Campfire (campfire, the user's choice for now): costs a heart, on its own tile only; the tiles beside it are safe. A box puts it out. Left there, that one box is burned after 3 s; taken off sooner, the fire smoulders for 3 s, which is the time to cross. Either way it burns again (`BURN`, `EMBERS` in `game.js`).
    It took the place of a potted cactus, a robot vacuum and an upright vacuum: a box as big as the vacuum hid it, and a vacuum eating a box was hard to believe.
    Dogs and prey always go round it.
  - Floor vent (hot tile): blows away the box on it after 1 s (`VENT`). Arrow tile: carries everyone the way it points. Puddle (invisible block): stops Mimi and her boxes, but no dog and no prey, and it is never invisible.
  - Only large pieces, cut logs (level 4) and a washing machine (level 5) are in the rooms so far. `?pieces` in the address swaps the rooms for three that show every piece.
- No catnip or food bowls in the ten rooms for now: the user will add them back after planning each room in more detail.
  Their rules, art and sounds stay in the code (`nip` and `bowl` on a room in `levels.js`). The tests check that no room has them.
- A catch can start under a box, if the user put it there (`held` and `hides` in `game.js`), after the fruits in the ice of Bad Ice Cream. Nothing of it shows, but every 4 s the box shakes a little with a cream "!" above it, each box in its own time (`STIR` in `render.js`).
  It waits there, laser dot included, until Mimi or a dog has got rid of the box. No moving catch starts under a box Mimi laid. Fish and bell balls of a later wave can: their places are fixed.
- The old cardboard box that Mimi could hide in was removed: a box always means "blocks the way".
- A room's dogs are there from the start and stay the same through all its waves. They belong to the room, never to a wave: nothing about them can be set for one wave, and in the studio a catch that is put on a dog's tile shares it.
- No sleeping dogs: all are up and moving from the first moment. In return they start far from Mimi (at least 6 steps, but not in level 3), and none may reach her in the first 2 s if she sits still. None of them rests between chases.
- Waves go from easy to hard, and there is more prey from room to room, from level 6 on. The tests check this.
- Every kind of catch has one pace and one behaviour in all rooms (`PACE` in `levels.js`). Never make the same kind faster or sharper in later rooms.
  The same goes for dogs. A room differs only in which pieces it has, how many, and where they start.
- Things on the floor must look like they lie on it: no bobbing, no gap to the shadow, and only things that belong on a floor
  (a food bowl), never loose fish. The treats are goldfish in knotted plastic bags of water, one bag filling one tile,
  and never on a tile right above a block, which would hide the fish. The fish are orange, red and white, or violet (black was too dull).
  In level 3 striped bell balls take their place: yellow with blue, pink or purple, a bit smaller than a tile, hollow, after the cat toy in the user's picture:
  dark slots cut along the stripes, with a glint of the bell in one of them. One bell in the middle of one round slot looks like an eye.
  A wave of fish or bell balls has one colour if the user chose one (`colour` on the wave, from `COLOURS` in `levels.js`). Otherwise the three are mixed, the same on the left as on the right.
- Style: cosy cottage pixel art, as in the user's reference pictures (laid dining table, wooden furniture,
  kitchen counters, market stall, hedge maze, small chunky cats). Bad Ice Cream is the reference for play, not looks.
  Never copy the characters or art of any reference.
- Animals are small and chunky, after the grey sitting cat in the user's reference: drawn as pixel maps shown at 2x,
  near-black outline, tiny two-pixel eyes, few tones. Every animal and item keeps that same pixel size and level of detail.
- Mimi and the dogs sit (facing forward or backward) only when they are still, on a body no wider than the head. Walking up or down they stand, with the head
  clearly bigger than the small body and the legs side by side, with at most a sliver of floor between them. The tail is raised
  (the bulldog only has a stub, the greyhound's hangs, and the beagle's hangs until it chases).
- The beagle shows its mood with its whole body, the user's choice (a raised tail alone was too easy to miss): wandering, its nose is on the floor and its tail hangs; chasing, its head is high, its ears fly and its tail is up.
  Between the two it sits and howls, muzzle to the sky, facing Mimi's side (`howl` in `DOGS`). This is the warning, so there is no "!", and it is the only time a dog sits in profile. Going back to wandering has no pause and no sound.
- Furniture has the animals' level of detail, never more: drawn at half size and shown at 2x, flat surfaces, three tones,
  and one feature that says what it is (cupboard doors, books, a drawer handle). No wood grain, carving, fine patterns or trim.
- The large pieces (table, couch, bed, stone fountain, cat tree) and the armchairs are the exception: same pixel size, but softer and more detailed, after the cottage furniture sheet the user gave.
  Cushions, pillows and arms are round and plump (`soft` and `form` in `pix.js`), wood has curved tops and turned legs, the table has a gingham cloth
  and chairs tucked in, the bed a stitched quilt, the fountain a round basin and a small bowl, and only its water moves, slowly. Still three tones per material, no carving, and nothing standing on them. Their shadow shows between the legs.
  The couch has three seats.
- Toy bricks have studs, but no logo or name on them.
- The campfire is our own drawing, never the one of Bad Ice Cream: crossed logs, a chunky flame in three flat tones, taller than its tile, and a ring of round stones two tiles wide, flat on the floor. The ring shows around a box too, so a fire under a box is never hidden.
  The flame is round at the bottom, like a drop, and hangs in the air just above the logs, with dark ash showing in the gap. A flame with a flat base, sitting on the logs, looked heavy.
  The flame sways gently, without flicker or glow. Under a box there is smoke, and the box chars from the bottom up; embers smoke too. Both throw sparks for the last 0.8 s before the fire is back.
- A box on a vent stands still for 0.4 s, then rattles and lifts with air rushing out below, and is blown up, opens and falls down flat. The box hides the vent, so this is the warning.
- Vents, puddles and arrow tiles are flat: part of the floor, without a shadow. Arrow tiles are plain, modern square tiles in slate blue, filled by two bold yellow arrows (a woven runner rug was tried and looked odd). Puddles are clear water: the floor shows through, with slow glints on top, and those next to each other run together.
- Rooms are plain: flat checked floor, bare walls, no loose decoration, and nothing standing on the furniture (no plants).
- Mimi's boxes are cubes of cardboard, seen from above and closed with a plain strip of beige packing tape, no flap line (`boxSprite` in `sprites.js`). Pink tape, no tape, a flap line and bright beige tape were all tried and changed.
  They are seen from a little lower than straight above, like the ice in Bad Ice Cream. Every top is the very same drawing: exactly one tile, outlined in a brown a bit lighter than `INK`, but with a light brown line along its bottom edge, also on the lowest box, where its side begins. The tape runs over that line.
  Side by side, each box keeps its own line, so the line between them is twice as thick. In a column the light bottom line of one box meets the dark top line of the next. The side is a shade deeper than that light line (`side` in `C`), or the line would vanish into it. The lines round the side (left, bottom, right) are a duller, darker brown than those round the top. Cut corners, two dark lines in columns, a single line and a white one were tried and changed. Never make one top shorter than another to fit something in.
  Only the lowest box of a column shows its side, a low strip under its full top (`SIDE_ROWS`). The strip ends level with the bottom of its tile, as furniture does, and never hangs below it or over the room's edge, so the tops stand 8 pixels up into the tile above.
  Wooden furniture is deep brown (`oak`, `walnut`, `gold` in `C`), so that it never looks like a box: keep cardboard the only light brown thing that blocks the way.
  A box lands with one small hop and then stands still. Taken back, the boxes fold flat and slide to Mimi.
- Mimi moves along with her boxes, the user's own wish (`ACT` in `render.js`, `PAW` in `sprites.js`): she leans into a row and pushes it out with her paws, or reaches out for it and pulls it in. It takes 0.24 s, however long the row is.
  It is only a picture: the rules don't wait for it, so she can walk on at once. While she walks only her paw moves, never her whole body, or her pace would look uneven.
- What dogs do about boxes, after the ice breakers in Bad Ice Cream (`tear`, `digs`, `tears`, `pause` in `DOGS`):
  the dachshund has one box in 1.5 s, in three goes of 0.5 s;
  the shepherd growls for 1 s, barks and smashes all eight tiles around itself, then sits for 1 s with a "?" to find Mimi again;
  the collie winds up for 1.5 s, destroys the whole row, and recovers for 0.5 s;
  the poodle jumps over single boxes, so it takes two rows side by side to stop it;
  the terrier digs in and runs under them. All the others can't get past them.
- The terrier's tunnel: a bump of earth shows where it is, it never runs under furniture, and below ground it can't touch Mimi, nor can a swish reach it.
  It comes up two or three tiles from her, but right under her if she has sat still for 1.5 s, even walled in. The bump shakes with a "!" for 0.8 s first, and that spot is then fixed.
- A row of boxes runs on over chicks, frogs, mice and pigeons on foot, and traps them (`trap` in `game.js`), the user's own wish: hidden, and with the same shake and "!" as above, for the first time 4 s after the box landed (right away was tried and changed). They are free again as soon as Mimi takes the box back or a dog breaks it.
  They are not caught by it: Mimi still has to touch them. Fish and bell balls are covered in the same way, and lie there as before once the box is gone. Dogs do stop a row.
- Boxes stop chicks, frogs and mice. A pigeon now and then flutters over one box or block, never over two in a row. Boxes do nothing to the laser dot:
  it slips out at once from under a box that Mimi lays on it.
- The chick is a clockwork toy, so it never notices Mimi. The pigeon doesn't mind her either. Frogs flee a little slower than she runs, mice exactly as fast, without ever tiring:
  a mouse has to be cut off with boxes or cornered.
- A pigeon in the air is out of reach. It lands and pecks on open floor only, never right above a block, which would hide it. The same goes for where the laser dot turns up.
- What Mimi catches stays until she is on top of it, 0.1 s after she touches it, and is then gone at once. It leaves a hair-thin ring that opens on the floor, four tiny glints that start outside the ring, move in to the middle and go with the sparkle, and a small sparkle with eight points, four long and four short (four alone were too few), that shows at its largest and shrinks away. All in the main colour of the catch and over in 0.3 s (`pops`, `POP` in `render.js`), timed after a video the user gave.
  It must stay quick and subtle: it lies behind Mimi, boxes and furniture and never on the walls. A thicker ring in front of everything, a slower one, a sparkle that grew first, and a catch that swelled and shrank were tried and changed. So were square bits flying off.
  Without that 0.1 s she hides the sparkle while it is large. It is drawn in pixels half as large as those of the art, the only thing in a room that is: at full size its line would be too bold, and a smooth line looked bold too.
- The laser dot holds still for a few seconds, blinks slowly, then turns up somewhere else. It is light, so it alone has a soft glow in place of an outline, and no shadow.
- Losing a life is a short, gentle scene, not a jolt: a cat's yowl and an arched, bristling Mimi (body smaller than her head),
  then she turns into a pale angel ghost with a halo that floats up while the room and its clock wait, then she blinks back to normal
  (`SCARE`, `GHOST` in `game.js`). Everything stays solid, no see-through fades. No screen shake, fast flicker or buzzer.
- One near-black warm outline (`INK`; only Mimi's boxes have a slightly lighter brown one), three tones per material from the palette `C` in `tiles.js`,
  clean shapes instead of speckle or gradients, warm rather than neon colours.
- Shadows fall straight down, as in Bad Ice Cream, never to the side: a strip a quarter of a tile deep right below boxes, furniture and the top wall (`FALL` in `render.js`).
  The strip follows the piece: square under boxes, a cut corner under cupboards and hedges, round under armchairs, the couch, the fountain, the well and the cat tree (`strip` and `ROUND`).
  Mimi, dogs, prey and things on the floor stand on a round shadow a bit wider than their feet, clearly visible below them (`oval`). All lie on the floor in one even tone, under boxes and furniture;
  only a jumping poodle and a flying pigeon cast theirs on what they pass over. The ghost has none.
- Furniture shows its top and its front. Neighbouring blocks join into one counter, table or hedge.

## Level studio

- `/studio.html`: the user lays out rooms there, sees how hard they are, and pastes the copied text into the chat. Put that text into `ROOMS` as it is, then change the tests and
  these notes where the new layout breaks an old rule: the user's layout wins, but say which rule it broke.
- It never offers speeds or behaviour, only which pieces there are and where they start. Rooms are chosen in a dropdown, not tabs, as there will be more of them. Nothing in it may assume ten rooms.
- A room's setting (`theme`, a dropdown in the studio: a row of pictures was tried and turned down) is its floor, walls, blocks and music, always all four together. It has nothing to do with the room's name. Players never see the name.
- The Select tool is the one that is on at first: a click only selects a piece, a second click goes on to what else is on that tile, and dragging or the arrow keys move that one piece, also with the mirror on. Every other tool puts pieces down or takes them away.
- A tile holds one piece, but a catch can share it with a box or a dog (`layers` in `draft.js`). In Edit a small picture in the corner of the tile shows it. On the map a tile has one character, so such a wave lists its places in `at`.
- Placed catches (`at` on a wave) are all there when the wave starts. Rooms the user has not laid out yet still have moving catches at random places (`n`, `max`).
- It must always show what the game has. Its lists of pieces and dogs come from `PIECES` and `DOGS`, its pictures from the game's own art. Whoever adds or changes a piece, dog or catch also gives it its words
  in `studio.js`, and adds what it means for Mimi to the score and the check in `rules.js`.
- The user can add rooms there. New ones come after those of the game, start empty, and are called by their place ("Level 11"). The copied text says which are new: put them at the end of `ROOMS`, under that name, so that the studio finds the user's plan for them again (`unpack` in `draft.js`). Plans and copied texts from before may still have the old names: `FORMER` and `placeOf` there find their place.
  Only new rooms can be removed. Stars are saved by a room's place in `ROOMS`, so never take a room out of the list or put one in between without carrying the stars over in `save.js`.
- To take a room out of the game for a while, set `hidden: true` on it ("Show in the game" in the studio). It stays in `ROOMS` and the studio. In the game the levels after it move up, without a gap in the numbers (`LIST` in `main.js`), but the names stay with the place: with level 4 hidden, "Level 5" is the player's level 4. The studio says so ("as level 4"). At least one room must be shown.
- The user's plans are kept in their browser (`mimi-studio`), for one address only. If the format of a room changes, `renew` in `draft.js` must carry old plans over, and say in `news` what changed in them. Never let a plan be dropped or changed silently.
- The difficulty score (`score` in `rules.js`) is an estimate by plain arithmetic, no simulation. When it feels wrong to the user in play, change `WEIGHTS`, nothing else.

## Interface

- Colours are dusty blue and cocoa brown, neutral and calm. Every interface colour is in `UI` in `tiles.js`; change the theme there and nowhere else. Never red and beige, and no pink theme. Frames and signs are pixel art, except the stars (`star` in `tiles.js`), which are smooth everywhere: as pixels they were hard to see at the size of the level menu. Won or not, a star has the very same shape, size and line; only the colours differ. A dark outline round the won ones only was tried and made the two look unlike.
- Two handwritten fonts, both the user's choice, in `public/fonts/`: Darumadrop One for the game's name on the title screen and for "select level" only, both always in lowercase, and Dekko for all other text, the numbers, the title screen's buttons and the level studio included. M PLUS Rounded 1c was used before and not liked.
  Both have a single weight, so nothing is bold: a word that must stand out gets the interface's brown (`--key`). Dekko is thin and small, so `size-adjust` in `style.css` shows it larger than its font-size says, and a thin line round its letters makes all of it a bit heavier (`--heft`), never the name on the title screen.
  Dekko's digits differ in width, so the score and the clock give each digit a cell (`digits` in `main.js`).
  The title of every panel (Paused, won, lost, each How to play step) is in capitals; buttons and other text are not. The level menu is no panel: its "select level" is written like the game's name, smaller.
- A room with more than 15 tiles in a row or a column (`WHOLE` in `main.js`) is seen through a window, as in Bad Ice Cream, on every screen, the user's own wish: the window is as large as the screen allows, the room 15% larger than that (`ZOOM` in `main.js`), and a camera follows Mimi (`follow` in `render.js`).
  It keeps her in the middle but never looks past the walls, so it stands still while she is near a wall, and it glides (`GLIDE`). It moves by whole screen pixels, or the art would shimmer. A thin line in `INK`, the same as round the walls, goes round the window.
  All smaller rooms are shown whole, as large as fits, and nothing moves (zooming them too was tried and changed). How to play and the studio have no camera: they show their own part of a room, or all of it.
- No frame round the room: its own walls are its edge. Only the bar below it, the menus and the buttons have frames. The hearts, score, clock and icons over the room lie straight on the paw prints, without a frame (they had one before).
  This bar and the one below are exactly as wide as the room, unless a narrow room leaves too little space for what they hold.
- The screen round a room is the user's own layout, drawn screen by screen. Keep its order, sizes and gaps (`#hud`, `#tray`, `#touch` in `style.css`; `fit` in `main.js` counts their margins):
  - Desktop: one row over the room, 10 px above it; the bar 16 px below it; at least 20 px round everything.
  - Tall portrait phone (`.tall`): the icons in a row of their own at the top right, below them hearts and score on the left and the clock on the right; the bar 15 px below the room, the buttons 35 px below that.
  - Shorter portrait phone, as with the browser's own bars showing: one row, and the buttons 20 px below the bar. `fit` picks between the two by the space there is, never by the room, so that it stays the same from room to room.
  - Landscape phone: hearts and icons at the top right, clock and score below them, the waves at the top left.
  - The pad is on the right and the two buttons on the left, Box first on a portrait phone, Swish first on a landscape one.
  - On screens smaller than the ones the user drew, gaps and buttons shrink so that nothing overlaps or leaves the screen.
- The bar under the room shows one picture for each wave and nothing else, no numbers and no count of catches: in the middle of the bar, in colour once the wave has started, a faint solid outline until then. Fish and bell balls have the colour of their wave there (the first one if they are mixed). The wave being played has a glossy blue frame round its picture, as high as the bar, and a matching rounded arrow that floats above the bar, in the gap below the room, never over its floor (`mark` and `point` in `tiles.js`), after a picture the user gave. A small flat triangle inside the bar was tried first.
- No captions or messages over a room while it is played, and no "+5" when Mimi catches something: points show only in the score in the corner.
- Title screen, then the level menu ("select level"), then the room: separate screens. The level menu is small, plain numbered tiles, five a row, with the stars outside, below each tile: no names, no pictures. A locked one shows only a padlock.
- The level menu is still in the title's room, looking down at its floor (the user's own idea; a framed card on paw prints was used before). No card or frame: the title, tiles, stars and Back lie straight on the floor.
  - The floor is the title's, in the same evening light, but its checks are even squares. The box's shadow covers most of it, softer than on the title, and gets wider towards us, nearer to what casts it: up to 90% of the screen's width at the bottom (`OVER` in `title.js`), or past the edges on a portrait phone, as it never slants less than on the title. It also gets deeper towards us, darkest at the bottom edge (`DEEP`), but the checks must still show through. A narrow one with straight sides was tried and changed. No wall and no Mimi.
  - The space between the title and the tiles is the same as between the tiles and Back (`--gap` in `style.css`).
  - Between the two the camera turns down or up in 0.7 s (`TILT` in `main.js`, `down` in `title.js`), and what is on both screens moves with the picture. The shadow stays exactly as wide and as sharp as the one on the wall where the two meet, and only fans out from there. It cuts when coming from a room or from How to play, and with less motion.
  - The floor is dark, so the switches there are white, the keyboard's ring is cream, and a star not won yet is a dark one with a light outline (`unlit` in `tiles.js`).
- The title screen is one picture (`title.js`), the user's own idea: a lamp somewhere behind us throws the shadow of Mimi on the wall. She sits on a plain, closed cardboard box, without flaps (they were tried and removed). No solid cat or box is in the room.
  - The box's closed, flat top must show on both sides of her, or it looks open, and nobody can sit on an open box. So her tail curls up beside her and never lies along the box. It is long and thick with loose fur along its edges, as in her photo.
  - It is the only art that is not pixel art, its floor in the level menu included, and it must look like a real shadow, not a cartoon. The rules for pixels, tones and see-through things above are for the rooms. Its buttons keep their pixel frames.
  - The shadow never just ends: from the wall it bends over the skirting onto the floor and runs towards us, off the bottom edge of the screen, so that it clearly has a source. Its edges are blurred (`cast`), more so higher up on the wall, and it is multiplied with the room, so stripes and floor show through.
  - Nothing shows inside it: face details, outlines, a rim of light and a warm light behind her were all tried and removed. So was licking a raised paw, which looked unnatural.
  - Her outline is the real Mimi's (`MIMI`), traced from a photo the user gave: seen from behind, looking back over her shoulder. The photo cut off the edge of one ear, which is filled in, and the tail is drawn to match. Cartoon and made-up cats were tried and changed.
  - The room is the blue striped wallpaper, skirting and checked floor, a bit dimmer than the other menus and darkest in the corners. The colours are `shadow` and `dim` in `UI`.
  - The name is cream with a thick dark outline on every screen: plain white without an outline was tried and changed. The text on the brown main buttons is the same cream (`name` in `UI`).
  - On a desktop the name stands in the very middle of the screen, over the picture. The buttons are side by side below it, on the box, Play on the right, with some space between them and the name.
  - On phones and tablets the name stands above her head, and nothing covers her or the box. The buttons stand below, on the floor. On a landscape phone she is on the left, and the name above the buttons on the right, or she would be tiny.
  - Play and How to play are framed buttons with words: icons in their place were tried and turned down. Only the music and sound switches are plain icons.
  - Her head sways very slightly and the tip of her tail moves. With less motion she holds still.
- Pause is a small panel with a plain list. Its spacing too is the user's own, from the design canvas.
- The panels after a room, won or lost, look the same and stay short: Mimi's face under the title (happy if it was won, one tear if it was lost), stars if it was won, total score and best score in two rows, two buttons. No explaining text.
  Their spacing is the user's own, set by hand on a design canvas (`--pad`, `--side`, `--gap`, `--mid` in `style.css`): change it only when asked. Won and lost share it. On a lower screen the spaces shrink together, so the panel always fits (`--less`).
  On an upright phone the two buttons stand one above the other, the main one on top. On a phone held sideways a won level shows only the stars, without Mimi's face, to save height; a lost one keeps the face.
  The title is "Level cleared!", the user's words, as the menu says "select level".
- Of two buttons side by side, the main one is on the right (Next level, Try again, Next).
- Buttons in one list or row are all the same size. The main one differs by colour only.
- Mimi's simple face at both ends of the chosen line marks buttons in the pause menu only. Other buttons brighten on hover, and get a ring once the keyboard is used.
- The same face is the game's icon in the browser tab (`tabIcon` in `tiles.js`), the user's choice. It is drawn in code like all other art, so there is no icon file.
- How to play is a square card, the words (left-aligned) above the picture, on every screen size. No pictures of keys.
  Keep it simple: only moving, the swish, boxes, avoiding dogs and catching all prey, each in one or two short sentences. Each step (`LESSONS` in
  `lessons.js`) has a moving scene played by the real rules, and the tests check that it shows what its words promise.

## Sound

- Cute, cheerful retro chiptune, all made in code: tunes in `music.js`, player and effects in `audio.js`. No sound files.
- Each place has its own tune, fast (150 beats a minute or more) with a driving beat, bouncing bass and quick chords, in the spirit of Bad Ice Cream but never copying its music.
  Slow or gentle room tunes were tried and felt too chill. Only the menus have a soft one. All are played by the same small band (rounded pulse lead, triangle bass, noise drums)
  and open with Mimi's call, 5 3 5 1', so they sound like one family. Never raw square waves for music: they are harsh.
- Each kind of catch has its own voice (fish bloop, bell jingle, clockwork chick peep, pigeon coo, frog ribbit, laser dot sparkle, mouse squeak) and ends in a small chime in the key of the tune.
  It sounds the same every time: no rising pitch for catches in a row, which was tried and removed. The fish and bell ball sounds stay the shortest, because there are many.
- A box lands with a soft thump, each one of a row a little higher, folds up with a quick flap, and rips like cardboard when a dog breaks it.
- Catches and finds are the clearest sounds and the music stays under them. Jingles wait until the last catch has rung.
- Menu buttons tick when chosen, never on hover. The music is silent in the pause menu, on the panels after a room and while a lost life plays out.
- Music and sounds have a switch each: beside the pause button over the room, where they also work while the game is paused, and in the corner of the menus. Like the pause button they are plain icons, without a button's frame. `M` and `N` always work.

## Grid rules

- A room is 13 x 11 tiles of 32 px unless the user gives it another size (`SIZE` in `levels.js`: 7 to 16 both ways), plus a one-tile wall ring.
  Its size is the size of its map. Never use `W` and `H` for a room's edges, only `w` and `h` of the level or game, and number tiles with `ROW`. Rooms are text maps in `public/src/levels.js`.
- Blocks and critters fill one tile; items sit inside it. Block layouts, boxes and fish are left-right symmetrical, except in level 2 and the fish in level 4.
- The sizes of set pieces are in `PIECES`: table, fountain and bed 4 x 4, couch 4 x 2, cat tree 2 x 3, well and washing machine 2 x 2. A piece with an even width in an odd room, or the other way round, stands half a tile off the middle, and that counts as centred.
  A room can have none, one or several, of any kind and in any setting. Never write code that counts on exactly one, or on a kind going with a setting.
- Dogs are drawn bulkier than Mimi.
- A dog's collar is only as wide as its neck, never a band across the whole chest: 7 pixels for the bulldog, 5 for the others from the front (from the side 7 for the shepherd and pug too).
- Rooms with a bulldog need blocks on the outer edge, or its squares go round the edge for ever and never through the middle. The tests check this.
  Only in level 1, by the user's own layout, the bulldog keeps to the lane round the outside until Mimi's boxes turn it. Level 2 has no such blocks either, but its bulldogs start shut in.
- No dead ends: every tile Mimi can walk on needs at least two such neighbours, or a dog can trap her. Arrow tiles must never carry her somewhere she can't get away from. The tests check this.

## Code notes

- The save key in the browser is still `mimi-yarn-chase`, from the game's first name. Never change it, or everyone loses their stars.
- `game.js` holds rules only and never draws, so it can be tested without a browser.
- Tests of the rules use a plain room of their own (`PLAIN` in the tests), never one of the game's rooms, as the user changes those. Where a layout of the user breaks a design rule on purpose, `BROKEN` in the tests says so.
- All art is drawn in code (`pix.js`, `sprites.js`, `tiles.js`, `title.js`). There are no image files. The two fonts are the only assets.
- The size of the room gives way by up to 7% so that each of the art's pixels fills whole screen pixels. Otherwise the room is enlarged first and then shrunk softly (`show` in `render.js`), or equal lines come out unequal.
- Check interface changes on desktop, a portrait phone and a landscape phone; each has its own layout in `style.css`.
