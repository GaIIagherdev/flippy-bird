export const DEFAULT_CONFIG = {
  width: 420,
  height: 640,
  groundHeight: 92,
  gravity: 0.44,
  flapVelocity: -7.2,
  pipeSpeed: 2.9,
  pipeWidth: 64,
  pipeGap: 154,
  pipeInterval: 104,
  birdRadius: 17,
};

export function createInitialState(options = {}) {
  const config = { ...DEFAULT_CONFIG, ...options };

  return {
    config,
    status: "ready",
    score: 0,
    frame: 0,
    pipeTimer: config.pipeInterval - 26,
    bird: {
      x: Math.round(config.width * 0.3),
      y: Math.round(config.height * 0.43),
      velocityY: 0,
      rotation: 0,
    },
    pipes: [],
  };
}

export function flap(state) {
  return {
    ...state,
    status: state.status === "gameover" ? "gameover" : "playing",
    bird: {
      ...state.bird,
      velocityY: state.config.flapVelocity,
    },
  };
}

export function spawnPipe({
  width,
  height,
  groundHeight,
  gapSize,
  gapCenter,
  pipeWidth = DEFAULT_CONFIG.pipeWidth,
}) {
  const topHeight = Math.round(gapCenter - gapSize / 2);
  const bottomY = Math.round(gapCenter + gapSize / 2);

  return {
    x: width,
    width: pipeWidth,
    topHeight: Math.max(54, topHeight),
    bottomY: Math.min(height - groundHeight - 54, bottomY),
    scored: false,
  };
}

export function step(state, deltaFrames = 1, random = Math.random) {
  if (state.status !== "playing") {
    return animateIdle(state, deltaFrames);
  }

  const config = state.config;
  const bird = {
    ...state.bird,
    velocityY: state.bird.velocityY + config.gravity * deltaFrames,
  };
  bird.y += bird.velocityY * deltaFrames;
  bird.rotation = clamp(bird.velocityY / 10, -0.55, 1.08);

  let pipeTimer = state.pipeTimer + deltaFrames;
  let pipes = state.pipes.map((pipe) => ({
    ...pipe,
    x: pipe.x - config.pipeSpeed * deltaFrames,
  }));

  if (pipeTimer >= config.pipeInterval) {
    pipeTimer = 0;
    const playHeight = config.height - config.groundHeight;
    const margin = 86;
    const centerMin = margin + config.pipeGap / 2;
    const centerMax = playHeight - margin - config.pipeGap / 2;
    const gapCenter = centerMin + random() * (centerMax - centerMin);
    pipes.push(
      spawnPipe({
        width: config.width,
        height: config.height,
        groundHeight: config.groundHeight,
        gapSize: config.pipeGap,
        gapCenter,
        pipeWidth: config.pipeWidth,
      }),
    );
  }

  pipes = pipes.filter((pipe) => pipe.x + pipe.width > -8);

  let score = state.score;
  pipes = pipes.map((pipe) => {
    if (!pipe.scored && pipe.x + pipe.width < bird.x - config.birdRadius) {
      score += 1;
      return { ...pipe, scored: true };
    }
    return pipe;
  });

  const next = {
    ...state,
    status: "playing",
    score,
    frame: state.frame + deltaFrames,
    pipeTimer,
    bird,
    pipes,
  };

  return hasCollision(next) ? { ...next, status: "gameover" } : next;
}

export function hasCollision(state) {
  const { bird, pipes, config } = state;
  const radius = config.birdRadius;
  const ceilingHit = bird.y - radius <= 0;
  const groundHit = bird.y + radius >= config.height - config.groundHeight;

  if (ceilingHit || groundHit) {
    return true;
  }

  return pipes.some((pipe) => {
    const birdLeft = bird.x - radius;
    const birdRight = bird.x + radius;
    const birdTop = bird.y - radius;
    const birdBottom = bird.y + radius;
    const pipeLeft = pipe.x;
    const pipeRight = pipe.x + pipe.width;
    const overlapsX = birdRight > pipeLeft && birdLeft < pipeRight;
    const hitsTopPipe = birdTop < pipe.topHeight;
    const hitsBottomPipe = birdBottom > pipe.bottomY;

    return overlapsX && (hitsTopPipe || hitsBottomPipe);
  });
}

function animateIdle(state, deltaFrames) {
  if (state.status !== "ready") {
    return state;
  }

  return {
    ...state,
    frame: state.frame + deltaFrames,
    bird: {
      ...state.bird,
      y:
        Math.round(state.config.height * 0.43) +
        Math.sin((state.frame + deltaFrames) / 14) * 7,
      rotation: Math.sin((state.frame + deltaFrames) / 18) * 0.12,
    },
  };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
