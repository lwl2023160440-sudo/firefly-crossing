// shots.js — deterministic staged scenes for the screenshots, driven by
// ?shot=start|play|end&seed=N. Each builds a fixed world state with the
// seeded RNG and renders one frame, so the screenshots are the same on
// every run and show the game at its best without a human playing.

import { CANVAS_WIDTH, CANVAS_HEIGHT, RIVER_Y } from './config.js';
import { createRng, range } from './random.js';
import { createWorld } from './world.js';

// A busy mid-game scene: score 1250, 2 lives, wave 3, combo x3, with
// stardust everywhere, a couple of shadow splashes and a glowing trail.
function stagePlayScene(seed) {
  const rng = createRng(seed);
  const world = createWorld(rng);
  world.score = 1250;
  world.lives = 2;
  world.wave = 3;
  world.bestWave = 3;
  world.combo = 12; // combo 12 -> multiplier x3
  world.caught = 17;
  world.totalCaught = 67;
  world.elapsed = 42;

  world.player.x = 620;
  world.player.y = 380;
  world.player.facing = -0.4;
  world.player.trail = [];
  for (let i = 0; i < 14; i += 1) {
    world.player.trail.push({ x: 620 + i * 9, y: 380 + i * 5 + Math.sin(i) * 4 });
  }

  // Stardust scattered across the sky, some golden.
  for (let i = 0; i < 16; i += 1) {
    const golden = i % 5 === 0;
    world.stardust.push({
      x: 60 + rng() * (CANVAS_WIDTH - 120),
      y: 110 + rng() * 320,
      vy: 120,
      golden,
      phase: rng() * Math.PI * 2,
      spin: 2,
    });
  }

  // Two shadow splashes rising from the river.
  world.shadows.push(
    { x: 300, y: 470, vy: -80, baseY: 600, peakY: 340, r: 24, phase: 0.4 },
    { x: 980, y: 500, vy: -70, baseY: 610, peakY: 380, r: 20, phase: 2.1 },
  );

  // Sparkle particles around the firefly and a recent catch.
  for (let i = 0; i < 14; i += 1) {
    const angle = rng() * Math.PI * 2;
    world.particles.push({
      x: 560 + Math.cos(angle) * range(rng, 10, 60),
      y: 330 + Math.sin(angle) * range(rng, 10, 50),
      vx: 0,
      vy: 0,
      life: range(rng, 0.4, 0.9),
      maxLife: 0.9,
      size: range(rng, 2, 5),
      color: '#ffe98a',
    });
  }
  world.floaters.push({ x: 560, y: 300, text: '+30', life: 0.9, color: '#fff3b0' });
  return world;
}

// The game-over screen: final score 2480, best wave 6.
function stageEndScene(seed) {
  const rng = createRng(seed);
  const world = createWorld(rng);
  world.score = 2480;
  world.lives = 0;
  world.wave = 6;
  world.bestWave = 6;
  world.totalCaught = 143;
  world.elapsed = 96;
  return world;
}

// The title screen: the firefly hovers over the river while stardust drifts.
function stageStartScene(seed) {
  const rng = createRng(seed);
  const world = createWorld(rng);
  world.elapsed = 12;
  world.player.x = CANVAS_WIDTH / 2;
  world.player.y = CANVAS_HEIGHT - 190;
  for (let i = 0; i < 10; i += 1) {
    world.stardust.push({
      x: 80 + rng() * (CANVAS_WIDTH - 160),
      y: 120 + rng() * 280,
      vy: 60,
      golden: i % 6 === 0,
      phase: rng() * Math.PI * 2,
      spin: 2,
    });
  }
  return world;
}

// Build the staged world for a shot name, or null for an unknown name.
export function stageShot(name, seed) {
  if (name === 'start') return { world: stageStartScene(seed), state: 'title' };
  if (name === 'play') return { world: stagePlayScene(seed), state: 'playing' };
  if (name === 'end') return { world: stageEndScene(seed), state: 'gameover' };
  return null;
}

// Read the ?shot= and ?seed= parameters from the page URL.
export function shotParams() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number.parseInt(params.get('seed') ?? '1', 10);
  return { shot, seed: Number.isFinite(seed) ? seed : 1 };
}

export { RIVER_Y };
