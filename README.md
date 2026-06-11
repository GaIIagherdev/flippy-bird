# Flippy Bird

A tiny canvas arcade game inspired by one-button flying games. Tap, click, or press Space to keep the bird in the air and slip through the pipes.

## Features

- Canvas-rendered arcade gameplay
- Keyboard, mouse, and touch controls
- Pipe collision, scoring, and game-over flow
- Local best-score storage
- Sound toggle
- No build step and no runtime dependencies

## Play Locally

Open `index.html` directly in a browser, or run a local static server:

```sh
npm start
```

Then open:

```text
http://localhost:4175
```

## Test

```sh
npm test
npm run check
```

## Project Structure

```text
index.html              Game page
styles.css              Responsive visual styling
src/app.mjs             Canvas rendering, input, UI, and sound
src/game-core.mjs       Testable game state, physics, scoring, and collision
test/game-core.test.mjs Core gameplay tests
```

## License

MIT
