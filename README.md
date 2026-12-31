# Mimi Mayhem

A pixel-art browser game. You are Mimi, a grey tabby. Grab the goldfish in their bags of water and the bell balls, then hunt
livelier prey by touching it, and stay away from the dogs. Rows of cardboard boxes block the way, but some dogs get through.

## Play

| Action | Keyboard | Touch |
|---|---|---|
| Move | Arrow keys or WASD | Pad on the left |
| Turn without moving | A short press while Mimi sits. Hold, or press again, to walk | The same, on the pad |
| Lay down a row of boxes, or take it back | Space | "Box" |
| Tail swish | X or Shift | "Swish" |
| Pause | P | Button at the top |
| Music / sounds on or off | M / N, at any time | Two icons beside the pause button, and in the corner of every menu |
| Menus | Arrow keys or WASD, then Space or Enter. Esc goes back | Tap |

The title screen leads to How to play and to select level, where each cleared room unlocks the next. Between those two the camera turns from the wall down to the floor.

## Boxes

One tap lays a row of cardboard boxes straight ahead until something stops it. The row blocks the way, for Mimi too. Face it and tap again to take it back.
There is no limit to how many boxes are out, and they stay until Mimi takes them back or a dog breaks them.
Every room except the two party rooms starts with some boxes already on the floor. They work just the same.
Levels 2, 6 and 8 are packed with them, so Mimi has to clear her way through.

Boxes never catch anything by themselves: use them to cut off a mouse or slow a dog down, then touch the prey to catch it.
A box laid right on a chick, pigeon, frog or mouse traps it. It can't move until the box is taken back or a dog breaks it, and the box shakes now and then with a "!" above it. The laser dot slips out, and so does a pigeon in the air.
Fish and bell balls are covered in the same way: Mimi can only get at them once the box is gone.

## What Mimi catches

One kind at a time: when the last one is caught, the next, harder kind appears.

| Catch | Rooms | How it behaves |
|---|---|---|
| Bagged fish | 1, 2, 5, 6 | Stays still. Orange, red and white, or violet. |
| Bell ball | 3, 4 | Stays still. Yellow with blue, pink or purple stripes. |
| Wind-up chick | 1 to 4 | Trundles slowly straight on and turns when something is in the way. Never notices Mimi. |
| Pigeon | 3, 4, 7, 8 | Struts about. Now and then it flutters over a single box or block, but never over two in a row. Out of reach in the air. |
| Frog | 7 to 10 | Hops away when Mimi comes near, a little slower than her. Can't get past boxes, and can be trapped under one. |
| Laser dot | 5, 6, 9, 10 | Holds still for a few seconds, blinks, then turns up somewhere else. Boxes don't hold it. |
| Mouse | 5 to 10 | Runs from Mimi exactly as fast as she does and never tires. Cut it off with boxes, or trap it under one. |

They are listed from easiest to hardest. Each kind behaves the same, at the same pace, in every room.

A room has at most three kinds, so it stays short. Harder kinds take the place of easy ones in later rooms.

## Set pieces

They follow the set pieces of Bad Ice Cream. Only Mimi's boxes can be broken. The key is the character that puts a piece on a room's map in `levels.js`.
A piece larger than one tile is written on every tile it covers: a couch is two rows of `CCCC`.

| Piece | Key | Size | After | What it does |
|---|---|---|---|---|
| Cardboard box | `o` | 1 x 1 | Ice block | Mimi lays it and takes it back, and some dogs break it. |
| Campfire | `*` | 1 x 1 | Campfire | Costs Mimi a heart, but only on its own tile. The stones around it are harmless. A box puts it out. Left there, the box is burned after 3 s and the fire is back. Taken off sooner, the fire only smoulders for 3 s, and Mimi can cross. Then it burns again. Dogs and prey go round it. |
| Floor vent | `=` | 1 x 1 | Hot tile | Blows away the box on it after 1 s. The box rattles and lifts first. Everyone can walk on it. |
| Arrow tile | `^` `v` `<` `>` | 1 x 1 | Arrow tile | Carries Mimi, dogs and prey the way it points. If that way is blocked, they can step off any side. |
| Puddle | `~` | 1 x 1 | Invisible block | Stops Mimi and her boxes. Dogs and prey run across. |
| Tiled stove, blue or brown | `t` `n` | 1 x 1 | Bricks | Blocks the way. Rows join up into one wall. |
| Toy brick, red, blue or yellow | `r` `l` `y` | 1 x 1 | Striped block | Blocks the way. |
| Cut log | `g` | 1 x 1 | Cut tree trunk | Blocks the way. |
| Counter, bookshelf or armchair, drawers, hedge, cloth table | `#` | 1 x 1 | Divider wall | Blocks the way. The place decides which it is, and rows join up. |
| Cottage well | `U` | 2 x 2 | Stone well | Blocks the way. |
| Washing machine | `L` | 2 x 2 | Cinder block | Blocks the way. |
| Kitchen table | `T` | 4 x 4 | Igloo | Blocks the way. |
| Water fountain | `W` | 4 x 4 | Igloo | Blocks the way. |
| Bed | `D` | 4 x 4 | Igloo | Blocks the way. |
| Couch | `C` | 4 x 2 | Cabin | Blocks the way. |
| Cat tree | `K` | 2 x 3 | Snowman | Blocks the way. |

The ten rooms only use boxes, `#`, cut logs, the washing machine, the table, the fountain, the bed and the cat tree so far.

## Things to find

None of the ten rooms has any of these for now. The rules for them are still there, so a room can get them back in `levels.js`:

- `bowl: true`: a full food bowl turns up now and then and gives back a lost heart.
- `nip: true`: catnip turns up now and then and lets Mimi bowl dogs over for a while.

## The dogs

Each breed has its own brain, after one of the enemies in Bad Ice Cream. Speeds are shares of Mimi's, who runs at 5 tiles a second.
The key is the character that puts the dog on a room's map in `levels.js`.

| Dog | Key | After | Speed | Brain | What it does about boxes |
|---|---|---|---|---|---|
| Bulldog | `1` | Troll | 0.85 | Straight on until something is in the way, then always right, so it walks squares. Never looks for Mimi. | Can't break them |
| Puppy | `2` | Black and white cow | 0.6 | Straight on until something is in the way, then any way at all. Never looks for Mimi. | Can't break them |
| Pug | `6` | Blue cow | 0.65 | Chases her by the shortest open way, and wanders when there is none. | Can't break them |
| Dalmatian | `7` | Yellow cow | 0.9 | The same, but fast. | Can't break them |
| Dachshund | `3` | Orange squid | 0.6 | Goes straight for her. | One box at a time, in three goes of 0.5 s |
| German shepherd | `4` | Green squid | 0.7 | Chases her by the shortest open way. | If there is no open way, growls for 1 s, smashes every box around it, and needs 1 s to find her again |
| Border collie | `5` | Blue squid | 0.85 | Goes straight for her. | Winds up for 1.5 s, destroys the whole row, recovers for 0.5 s |
| Beagle | `8` | Pot creature | 0.6 and 0.9 | Wanders for 6 s with its nose on the floor, stops to howl for 0.6 s, and chases for 6 s with its ears flying and its tail up, over and over. | Can't break them |
| Greyhound | `9` | Log man | 0.7 and 1.5 | Wanders until it sees her down a clear row or column, yips, and charges until something is in the way. Then it stands still for 0.45 s. | Can't break them or see through them |
| Poodle | `a` | Duck | 0.5 and 1.25 | Chases her by the shortest way, jumps included. | Jumps over single boxes. Two thick stops it |
| Jack Russell | `b` | Jumping ball tower | 0.65 and 0.7 | Hops after her by the shortest open way. | If there is no open way, tunnels under them |

The terrier's tunnel shows as a bump of earth. It comes up two or three tiles from Mimi, or right under her if she has sat still for 1.5 seconds.
The bump shakes for 0.8 seconds before it does, so there is time to get away.

A swish and catnip work on every dog that is above ground. All dogs are up and moving from the start.

## Rooms

The rooms use the first five breeds and the beagle so far.

There are ten rooms: three kitchens, a garden, two bedrooms, two more gardens and two party rooms. The user has laid out levels 1 to 5.
Levels 6 to 10 are hidden from the game for now (`hidden` in `levels.js`), so players see five rooms.
In the code and the studio every room is called by its place in `ROOMS`, "Level 1" to "Level 10", whatever its setting.

| Levels | Dogs in the first | Dogs in the second |
|---|---|---|
| 1 and 2, kitchen | bulldog | 3 bulldogs |
| 3, kitchen, and 4, garden | 4 puppies | dachshund |
| 5 and 6, bedroom | beagle | 2 dachshunds |
| 7 and 8, garden | shepherd | shepherd, bulldog |
| 9 and 10, party | collie | collie, puppy |

## Level studio

`/studio.html` is a page for laying out rooms and judging how hard they are. It is made for a computer, and nothing in the game links to it.

- **Select**: the tool that is on at first. Click a piece to see what it is, drag it or use the arrow keys to move it, and press Delete to remove it. Click again to get to a catch under a box or a dog. Esc goes back to this tool.
- **Catches under boxes**: a catch can share a tile with a box or a dog. One under a box can't be seen or reached until the box is gone, but the box shakes now and then, with a "!" above it.
- **Left**: the pieces. Pick a block, a box, a set piece, Mimi, a dog or a wave of catches, then click or drag in the room to place it. Clicking the same piece again takes it away.
- **Right**: a dropdown for the room, and the room itself. *Edit* shows it standing still, *Watch* lets the others move while Mimi sits safe, *Play* plays it from the chosen wave,
  and *Compare* puts all rooms in one table.
- **Colour**: a wave of fish or bell balls can have one colour, or all three mixed. The bar under the room shows the wave in its colour.
- **Difficulty**: an estimate from 1 to 100, made of catches, dogs and layout. It is plain arithmetic in `rules.js`, with every weight in `WEIGHTS`.
- **Check**: what breaks a design rule. That is allowed. Only a room that can't be played is refused in Play.
- **Setting**: kitchen, living room, bedroom, garden or party. It changes the floor, the walls, the look of the blocks and the music, and nothing moves.
- **Large pieces**: table, fountain, bed, couch, cat tree, well and washing machine, each at its real size. A room can have none, one or several, in any setting. Click to place one,
  drag it to move it, click it to take it away, or click it with another kind chosen to swap it.
- **Small blocks and special tiles**: stoves, toy bricks and logs, and campfires, vents, puddles and arrow tiles. They are painted like blocks. In the mirror an arrow to the left becomes one to the right.
- **Add room**: puts a new, empty room after the last one, in the theme of the room you are in. It is called by its place, like "Level 11". *Remove room* takes a new room away again, and Undo brings it back.
- **Show in the game**: untick it to keep a room out of the game, for instance until it has been redesigned. The levels after it move up, stars stay with their rooms, and the room stays in the studio.
- **Paste rooms**: takes a text from *Copy changes* back in, for instance from another browser or address. It also reads rooms planned when boxes were still yarn and set pieces 3 x 3 tiles,
  gives the pieces their real size and says what had to make way. Rooms kept in the browser from then are carried over in the same way.
- **Size**: a room is 7 to 16 tiles wide and 7 to 16 high. 13 x 11 is the usual size. An even width has no middle column, so there Mimi or a set piece stands half a tile off the centre.

Dogs and catches behave the same in every room, so the studio can't change how they move, only which there are and where they start.
Changes stay in the browser and don't touch the game. *Copy changes* gives the changed and new rooms as text that goes into `ROOMS` in `levels.js` as it is.

## Difficulty

All of it is set in `public/src/levels.js`:

- **Within a room**, each wave is one kind of catch, from the easiest to the hardest. Levels 1 to 4 have two waves, every other room three. Levels 1 to 5 have the same kind in every wave, each time in another colour: bell balls in level 3, fish in the others.
- **From room to room**, there is more prey from level 6 on (the first five have none, only fish and bell balls), and harder kinds. The wind-up chick is in no room for now. How fast each kind is stays the same everywhere (`PACE`).
- **The dogs** change every room or two (`DOGS`).

## Stars

Clearing a room earns one star, losing no hearts a second, and beating the clock a third.

## Run it

No build step and no dependencies. `npm start` serves `public/` at http://localhost:5173
(needs Python 3), and `npm test` runs the rule tests.
To try any room without winning your way there, add `?unlock` to the address.
To try any dogs, add `?dogs=pug,terrier`: they take the place of the dogs in every room, all rooms are open, and nothing is saved.

To see every set piece, add `?pieces`: three test rooms take the place of the ten, and nothing is saved.

## Layout

- `public/src/game.js`: the rules (movement, boxes, dog behaviour). No drawing, so it can be tested.
- `public/src/levels.js`: rooms as text maps, usually 13 x 11, one character per tile. A wave can also list the tiles its catches start on (`at`). Start here to add a level.
- `public/src/pix.js`: the small pixel-drawing toolkit the art is made with.
- `public/studio.html`, `public/studio.css`, `public/src/studio.js`: the level studio.
- `public/src/draft.js`: a room as the studio edits it, and back to the text in `levels.js`.
- `public/src/rules.js`: the difficulty score and the check of a room.
- `public/src/sprites.js`: characters and items.
- `public/src/tiles.js`: the colour palette, blocks, walls, floors, set pieces and interface frames.
- `public/src/render.js`: draws the room and characters, in rooms of more than 15 tiles through a camera that follows Mimi.
- `public/src/title.js`: the title picture, Mimi's shadow on the wall. The only smooth, non-pixel art.
- `public/src/lessons.js`: the How to play steps: their words, and a small scripted scene for each that runs on the real rules.
- `public/src/main.js`: input, menus and the game loop.
- `public/src/save.js`: carries stars over from the first, five-room version.
- `public/src/music.js`: the tunes, written as text. Start here to change a melody.
- `public/src/audio.js`: plays the tunes and makes the sound effects.

The fonts are Darumadrop One (the name on the title screen, and "select level") and Dekko (everything else), kept in `public/fonts/` with their licences (SIL Open Font License).

## Live site

https://mimimayhem.vercel.app

The first address, https://mimi-game-alpha.vercel.app, still works. Stars and studio plans are saved in the browser for each address separately.

Vercel deploys every push to `main` automatically, with no build step: it serves `public/`.
Other branches get their own preview link, so test features there before merging to `main`.
