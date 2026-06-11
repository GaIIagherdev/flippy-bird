import { createInitialState, flap, step } from "./game-core.mjs";

const canvas = document.querySelector("#game");
const context = canvas.getContext("2d");
const scoreEl = document.querySelector("#score");
const bestEl = document.querySelector("#best");
const overlay = document.querySelector("#overlay");
const playButton = document.querySelector("#play");
const statusText = document.querySelector("#statusText");
const soundButton = document.querySelector("#sound");

const storageKey = "flippy-bird-best";
let bestScore = Number(localStorage.getItem(storageKey) || 0);
let muted = false;
let state = createInitialState({ width: canvas.width, height: canvas.height });
let lastTime = performance.now();
let audioContext;

bestEl.textContent = String(bestScore);
soundButton.setAttribute("aria-pressed", "false");

function reset() {
  state = createInitialState({ width: canvas.width, height: canvas.height });
  scoreEl.textContent = "0";
  statusText.textContent = "Ready?";
  playButton.textContent = "Play";
  overlay.classList.remove("hidden");
}

function startOrFlap() {
  if (state.status === "gameover") {
    reset();
  }
  state = flap(state);
  overlay.classList.add("hidden");
  playTone(560, 0.04, "square");
}

function update(deltaFrames) {
  const beforeScore = state.score;
  const beforeStatus = state.status;
  state = step(state, Math.min(deltaFrames, 2.4));

  if (state.score !== beforeScore) {
    scoreEl.textContent = String(state.score);
    playTone(920, 0.06, "triangle");
  }

  if (state.status === "gameover" && beforeStatus !== "gameover") {
    bestScore = Math.max(bestScore, state.score);
    localStorage.setItem(storageKey, String(bestScore));
    bestEl.textContent = String(bestScore);
    statusText.textContent = state.score === bestScore && state.score > 0 ? "New best" : "Game over";
    playButton.textContent = "Again";
    overlay.classList.remove("hidden");
    playTone(180, 0.14, "sawtooth");
  }
}

function render() {
  drawSky();
  drawClouds();
  state.pipes.forEach(drawPipe);
  drawGround();
  drawBird();
}

function drawSky() {
  const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "#67c3e8");
  gradient.addColorStop(0.56, "#a7e1df");
  gradient.addColorStop(1, "#f7d98a");
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);
}

function drawClouds() {
  const offset = (state.frame * 0.28) % 240;
  for (let i = -1; i < 3; i += 1) {
    const x = i * 220 - offset + 38;
    drawCloud(x, 92 + (i % 2) * 58, 1);
    drawCloud(x + 118, 174 - (i % 2) * 42, 0.72);
  }
}

function drawCloud(x, y, scale) {
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  context.fillStyle = "rgba(255, 255, 255, 0.76)";
  roundedBlob([
    [0, 20, 28],
    [28, 7, 33],
    [67, 19, 24],
    [45, 29, 34],
  ]);
  context.restore();
}

function roundedBlob(circles) {
  context.beginPath();
  circles.forEach(([x, y, radius]) => {
    context.moveTo(x + radius, y);
    context.arc(x, y, radius, 0, Math.PI * 2);
  });
  context.fill();
}

function drawPipe(pipe) {
  const lip = 12;
  const radius = 7;
  drawPipeSegment(pipe.x, -radius, pipe.width, pipe.topHeight + radius, lip);
  drawPipeSegment(pipe.x, pipe.bottomY, pipe.width, canvas.height - pipe.bottomY, lip);
}

function drawPipeSegment(x, y, width, height, lip) {
  context.fillStyle = "#3ba86a";
  context.strokeStyle = "#1e6c4c";
  context.lineWidth = 3;
  context.fillRect(x, y, width, height);
  context.strokeRect(x, y, width, height);

  context.fillStyle = "#55c980";
  context.fillRect(x + 7, y + 6, 12, Math.max(0, height - 12));

  context.fillStyle = "#2c8d5b";
  context.fillRect(x - lip / 2, y + height - 18, width + lip, 18);
  context.strokeRect(x - lip / 2, y + height - 18, width + lip, 18);
}

function drawGround() {
  const groundY = canvas.height - state.config.groundHeight;
  context.fillStyle = "#d89957";
  context.fillRect(0, groundY, canvas.width, state.config.groundHeight);
  context.fillStyle = "#6ab768";
  context.fillRect(0, groundY, canvas.width, 16);

  const offset = (state.frame * state.config.pipeSpeed) % 38;
  context.fillStyle = "rgba(104, 71, 32, 0.22)";
  for (let x = -38; x < canvas.width + 38; x += 38) {
    context.fillRect(x - offset, groundY + 32, 22, 5);
    context.fillRect(x - offset + 12, groundY + 58, 30, 5);
  }
}

function drawBird() {
  const { bird } = state;
  context.save();
  context.translate(bird.x, bird.y);
  context.rotate(bird.rotation);

  context.fillStyle = "#ffd447";
  context.strokeStyle = "#7c4b14";
  context.lineWidth = 3;
  context.beginPath();
  context.ellipse(0, 0, 22, 18, 0, 0, Math.PI * 2);
  context.fill();
  context.stroke();

  const wingLift = Math.sin(state.frame / 4) * 4;
  context.fillStyle = "#f39f38";
  context.beginPath();
  context.ellipse(-7, 7 + wingLift, 12, 8, -0.45, 0, Math.PI * 2);
  context.fill();
  context.stroke();

  context.fillStyle = "#fff";
  context.beginPath();
  context.arc(10, -7, 6, 0, Math.PI * 2);
  context.fill();
  context.stroke();

  context.fillStyle = "#122333";
  context.beginPath();
  context.arc(12, -7, 2.5, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#ff8d39";
  context.beginPath();
  context.moveTo(18, -1);
  context.lineTo(34, 4);
  context.lineTo(18, 9);
  context.closePath();
  context.fill();
  context.stroke();

  context.restore();
}

function playTone(frequency, duration, type) {
  if (muted) {
    return;
  }
  audioContext ||= new AudioContext();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.04, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
}

function frame(time) {
  const deltaFrames = ((time - lastTime) / 1000) * 60;
  lastTime = time;
  update(deltaFrames);
  render();
  requestAnimationFrame(frame);
}

playButton.addEventListener("click", (event) => {
  event.stopPropagation();
  startOrFlap();
});

canvas.addEventListener("pointerdown", startOrFlap);

window.addEventListener("keydown", (event) => {
  if (event.code === "Space" || event.code === "ArrowUp") {
    event.preventDefault();
    startOrFlap();
  }
});

soundButton.addEventListener("click", (event) => {
  event.stopPropagation();
  muted = !muted;
  soundButton.setAttribute("aria-pressed", String(muted));
  soundButton.querySelector("span").textContent = muted ? "×" : "♪";
});

render();
requestAnimationFrame(frame);
