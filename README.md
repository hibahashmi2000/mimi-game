# Mimi's Yarn Chase

A pixel-art browser game. You are Mimi, a grey tabby. Catch mice and butterflies by
looping yarn around them, and stay away from the dogs.

## Play

| Action | Keyboard | Touch |
|---|---|---|
| Move | Arrow keys or WASD | Pad on the left |
| Lay yarn | Hold Space | Hold "Yarn" |
| Tail swish | X or Shift | "Swish" |
| Pause / mute | P / M | Buttons at the top |

## Run it

No build step and no dependencies. `npm start` serves `public/` at http://localhost:5173
(needs Python 3), and `npm test` runs the rule tests.

## Layout

- `public/src/game.js`: the rules (movement, yarn loops, dog behaviour). No drawing, so it can be tested.
- `public/src/levels.js`: rooms, furniture and difficulty. Start here to add a level.
- `public/src/sprites.js`: all pixel art, drawn in code.
- `public/src/render.js`: draws the room and characters.
- `public/src/main.js`: input, menus and the game loop.
- `public/src/audio.js`: sound effects and music.

## Deploy to Vercel

Import the repository with the "Other" preset. Leave the build command empty; Vercel serves `public/`.
