// main.js — the entry point: canvas setup, the game state machine
// (title -> playing -> paused -> game over), the frame loop, and the
// screenshot mode (?shot=start|play|end&seed=N renders one fixed frame).

import { CANVAS_WIDTH, CANVAS_HEIGHT } from './config.js';
import { createRng, randomSeed } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld } from './world.js';
import { drawScene } from './render.js';
import { stageShot, shotParams } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

// Fit the 1280x720 canvas into the window, keeping its aspect ratio.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / CANVAS_WIDTH, window.innerHeight / CANVAS_HEIGHT);
  canvas.style.width = `${Math.floor(CANVAS_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(CANVAS_HEIGHT * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const input = createInput(canvas);
const audio = createAudio();
const rng = createRng(randomSeed());
const world = createWorld(rng);

let state = 'title'; // 'title' | 'playing' | 'paused' | 'gameover'
let lastTime = performance.now();

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function startGame() {
  world.reset();
  state = 'playing';
  audio.unlock();
  announce('Playing. Catch stardust, dodge the shadows.');
}

function endGame() {
  state = 'gameover';
  audio.gameOver();
  announce(`Game over. Final score ${world.score}. Best wave ${world.bestWave}. Press R to play again.`);
}

// Turn one-frame world events into sounds.
function handleEvents() {
  for (const event of world.events) {
    if (event.type === 'pickup') audio.pickup(event.tier);
    else if (event.type === 'golden') audio.goldenPickup();
    else if (event.type === 'hurt') audio.hurt();
    else if (event.type === 'waveUp') audio.waveUp();
    else if (event.type === 'dash') audio.dash();
    else if (event.type === 'meteor') audio.meteor();
    else if (event.type === 'gameOver') endGame();
  }
  world.events = [];
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (input.mutePressed) {
    const muted = audio.toggleMute();
    announce(muted ? 'Muted.' : 'Sound on.');
  }

  if (state === 'title') {
    world.ambientStep(dt);
    if (input.anyKeyPressed || input.clickPressed) startGame();
  } else if (state === 'playing') {
    if (input.pausePressed) {
      state = 'paused';
      announce('Paused. Press P to keep flying.');
    } else {
      const alive = world.update(dt, input);
      handleEvents();
      if (!alive && state === 'playing') endGame();
    }
  } else if (state === 'paused') {
    if (input.pausePressed) {
      state = 'playing';
      announce('Playing.');
    }
  } else if (state === 'gameover') {
    if (input.restartPressed || input.clickPressed) startGame();
  }

  drawScene(ctx, world, state, world.elapsed);
  input.consumeFrame();
  requestAnimationFrame(frame);
}

// Screenshot mode: render one deterministic staged frame and stop.
const { shot, seed } = shotParams();
const staged = shot ? stageShot(shot, seed) : null;
if (staged) {
  drawScene(ctx, staged.world, staged.state, staged.world.elapsed);
  document.title = `Firefly Crossing — ${shot}`;
} else {
  requestAnimationFrame(frame);
}
