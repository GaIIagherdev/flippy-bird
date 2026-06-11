import test from "node:test";
import assert from "node:assert/strict";

import {
  createInitialState,
  flap,
  spawnPipe,
  step,
} from "../src/game-core.mjs";

test("flap starts play and gives the bird upward velocity", () => {
  const state = createInitialState({ width: 420, height: 640 });

  const next = flap(state);

  assert.equal(next.status, "playing");
  assert.equal(next.bird.velocityY, -7.2);
});

test("spawnPipe creates top and bottom bounds around a gap", () => {
  const pipe = spawnPipe({
    width: 420,
    height: 640,
    groundHeight: 92,
    gapSize: 154,
    gapCenter: 260,
  });

  assert.equal(pipe.x, 420);
  assert.equal(pipe.topHeight, 183);
  assert.equal(pipe.bottomY, 337);
});

test("step increments score after passing a pipe", () => {
  const state = createInitialState({ width: 420, height: 640 });
  state.status = "playing";
  state.bird.x = 100;
  state.bird.y = 260;
  state.pipes = [
    {
      x: 10,
      width: 64,
      topHeight: 120,
      bottomY: 300,
      scored: false,
    },
  ];

  const next = step(state, 1);

  assert.equal(next.score, 1);
  assert.equal(next.pipes[0].scored, true);
});

test("step ends the game when the bird touches a pipe", () => {
  const state = createInitialState({ width: 420, height: 640 });
  state.status = "playing";
  state.bird.x = 100;
  state.bird.y = 120;
  state.pipes = [
    {
      x: 80,
      width: 64,
      topHeight: 180,
      bottomY: 330,
      scored: false,
    },
  ];

  const next = step(state, 1);

  assert.equal(next.status, "gameover");
});
