// world.js — the game state and its update step: the firefly, falling
// stardust, rising shadow splashes, waves, combo, lives and score.
// Nothing here draws; render.js reads this state and paints it.

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  RIVER_Y,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  PLAYER_MOUSE_SPEED,
  DASH_SPEED,
  DASH_TIME,
  DASH_COOLDOWN,
  STARDUST_RADIUS,
  STARDUST_SCORE,
  GOLDEN_RADIUS,
  GOLDEN_SCORE,
  GOLDEN_CHANCE,
  STARDUST_BASE_SPEED,
  STARDUST_SPEED_PER_WAVE,
  SHADOW_RADIUS,
  SHADOW_BASE_SPEED,
  SHADOW_SPEED_PER_WAVE,
  SHADOW_RISE_HEIGHT,
  START_LIVES,
  STARDUST_PER_WAVE,
  COMBO_TIERS,
  COMBO_TIER_STEPS,
  METEOR_WAVE_EVERY,
  METEOR_DURATION,
  STARDUST_SPAWN_BASE,
  STARDUST_SPAWN_PER_WAVE,
  SHADOW_SPAWN_BASE,
  SHADOW_SPAWN_PER_WAVE,
  DASH_DESTROY_SCORE,
  TRAIL_LENGTH,
} from './config.js';
import { range } from './random.js';

export function comboMultiplier(combo) {
  let tier = 1;
  for (let i = 0; i < COMBO_TIER_STEPS.length; i += 1) {
    if (combo >= COMBO_TIER_STEPS[i]) tier = COMBO_TIERS[i];
  }
  return tier;
}

export function createWorld(rng) {
  const world = {
    rng,
    // The firefly.
    player: {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT - 180,
      vx: 0,
      vy: 0,
      dashTime: 0,
      dashCooldown: 0,
      invincibleTime: 0,
      trail: [],
      facing: 0,
    },
    stardust: [], // { x, y, vy, golden, phase, spin }
    shadows: [], // { x, y, vy, baseY, peakY, r, phase }
    particles: [], // { x, y, vx, vy, life, maxLife, size, color }
    floaters: [], // score popups: { x, y, text, life, color }
    stars: [], // parallax sky: { x, y, layer, size, twinkle }
    score: 0,
    lives: START_LIVES,
    wave: 1,
    combo: 0,
    caught: 0, // stardust caught this wave
    totalCaught: 0,
    bestWave: 1,
    meteorTime: 0, // seconds of meteor shower left, 0 when none
    spawnTimer: 0,
    shadowTimer: 1.2,
    elapsed: 0,
    // One-frame events the main loop turns into sounds / screen shake.
    events: [],
  };

  // Build the parallax starfield once; the sky scrolls with the firefly.
  for (let layer = 0; layer < 3; layer += 1) {
    const count = 55;
    for (let i = 0; i < count; i += 1) {
      world.stars.push({
        x: rng() * CANVAS_WIDTH,
        y: rng() * RIVER_Y,
        layer,
        size: 0.6 + rng() * (1.6 - layer * 0.3),
        twinkle: rng() * Math.PI * 2,
      });
    }
  }

  function spawnStardust() {
    const golden = rng() < GOLDEN_CHANCE;
    const speed = STARDUST_BASE_SPEED + STARDUST_SPEED_PER_WAVE * (world.wave - 1);
    world.stardust.push({
      x: 30 + rng() * (CANVAS_WIDTH - 60),
      y: -20,
      vy: speed * range(rng, 0.85, 1.25),
      golden,
      phase: rng() * Math.PI * 2,
      spin: range(rng, 1.5, 3.5),
    });
  }

  function spawnShadow() {
    const speed = SHADOW_BASE_SPEED + SHADOW_SPEED_PER_WAVE * (world.wave - 1);
    const baseY = RIVER_Y + range(rng, 10, 60);
    world.shadows.push({
      x: 50 + rng() * (CANVAS_WIDTH - 100),
      y: baseY,
      vy: -speed * range(rng, 0.9, 1.3),
      baseY,
      peakY: baseY - SHADOW_RISE_HEIGHT * range(rng, 0.7, 1.15),
      r: SHADOW_RADIUS * range(rng, 0.85, 1.2),
      phase: rng() * Math.PI * 2,
    });
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = rng() * Math.PI * 2;
      const velocity = speed * range(rng, 0.3, 1);
      world.particles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: range(rng, 0.4, 0.9),
        maxLife: 0.9,
        size: range(rng, 2, 5),
        color,
      });
    }
  }

  function floater(x, y, text, color) {
    world.floaters.push({ x, y, text, life: 1, color });
  }

  function startMeteorShower() {
    world.meteorTime = METEOR_DURATION;
    world.events.push({ type: 'meteor' });
    floater(CANVAS_WIDTH / 2, 200, 'METEOR SHOWER!', '#ffd76a');
  }

  function raiseWave() {
    world.wave += 1;
    world.bestWave = Math.max(world.bestWave, world.wave);
    world.caught = 0;
    world.events.push({ type: 'waveUp', wave: world.wave });
    floater(CANVAS_WIDTH / 2, 240, `WAVE ${world.wave}`, '#bfe8ff');
    if (world.wave % METEOR_WAVE_EVERY === 0) startMeteorShower();
  }

  function catchStardust(item) {
    const multiplier = comboMultiplier(world.combo);
    const base = item.golden ? GOLDEN_SCORE : STARDUST_SCORE;
    const gained = base * multiplier;
    world.score += gained;
    world.combo += 1;
    world.caught += 1;
    world.totalCaught += 1;
    floater(item.x, item.y - 14, `+${gained}`, item.golden ? '#ffd76a' : '#fff3b0');
    burst(item.x, item.y, item.golden ? '#ffd76a' : '#ffe98a', item.golden ? 16 : 9, 160);
    world.events.push({ type: item.golden ? 'golden' : 'pickup', tier: comboMultiplier(world.combo) });
    if (world.caught >= STARDUST_PER_WAVE) raiseWave();
  }

  function hitByShadow(shadow) {
    world.lives -= 1;
    world.combo = 0;
    burst(world.player.x, world.player.y, '#7d5cff', 22, 240);
    world.events.push({ type: 'hurt', lives: world.lives });
    // Knock the firefly away from the splash so the next hit is not instant.
    const dx = world.player.x - shadow.x;
    const dy = world.player.y - shadow.y;
    const length = Math.hypot(dx, dy) || 1;
    world.player.vx = (dx / length) * 320;
    world.player.vy = (dy / length) * 320;
    world.player.invincibleTime = 1.4;
    if (world.lives <= 0) world.events.push({ type: 'gameOver' });
  }

  function destroyShadow(shadow) {
    world.score += DASH_DESTROY_SCORE;
    floater(shadow.x, shadow.y - 20, `+${DASH_DESTROY_SCORE}`, '#c9b8ff');
    burst(shadow.x, shadow.y, '#b9a5ff', 18, 200);
    world.events.push({ type: 'destroy' });
  }

  function updatePlayer(dt, input) {
    const player = world.player;
    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    player.invincibleTime = Math.max(0, player.invincibleTime - dt);

    if (input.dashPressed && player.dashCooldown <= 0 && player.dashTime <= 0) {
      player.dashTime = DASH_TIME;
      player.invincibleTime = Math.max(player.invincibleTime, DASH_TIME);
      player.dashCooldown = DASH_COOLDOWN;
      world.events.push({ type: 'dash' });
    }

    const dashing = player.dashTime > 0;
    if (dashing) player.dashTime -= dt;

    const move = input.moveVector();
    const speed = dashing ? DASH_SPEED : PLAYER_SPEED;
    if (input.hasKeyboardMove()) {
      player.vx = move.x * speed;
      player.vy = move.y * speed;
      if (move.x !== 0 || move.y !== 0) player.facing = Math.atan2(move.y, move.x);
    } else if (input.mouseActive && input.mouseX !== null) {
      // Glide toward the mouse; dashing triples the pull.
      const pull = (dashing ? 3 : 1) * PLAYER_MOUSE_SPEED;
      const dx = input.mouseX - player.x;
      const dy = input.mouseY - player.y;
      player.vx = dx * pull;
      player.vy = dy * pull;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) player.facing = Math.atan2(dy, dx);
    } else {
      player.vx *= 0.86;
      player.vy *= 0.86;
    }

    player.x += player.vx * dt;
    player.y += player.vy * dt;
    player.x = Math.max(PLAYER_RADIUS, Math.min(CANVAS_WIDTH - PLAYER_RADIUS, player.x));
    player.y = Math.max(PLAYER_RADIUS, Math.min(CANVAS_HEIGHT - PLAYER_RADIUS, player.y));

    // Glow trail follows the firefly.
    player.trail.unshift({ x: player.x, y: player.y });
    if (player.trail.length > TRAIL_LENGTH) player.trail.pop();

    // A soft sparkle drifts off the wings while flying.
    if (rng() < (dashing ? 0.9 : 0.25)) {
      world.particles.push({
        x: player.x - Math.cos(player.facing) * 10 + range(rng, -6, 6),
        y: player.y - Math.sin(player.facing) * 10 + range(rng, -6, 6),
        vx: range(rng, -12, 12),
        vy: range(rng, -12, 12),
        life: range(rng, 0.4, 0.8),
        maxLife: 0.8,
        size: range(rng, 1.5, 3),
        color: '#ffe98a',
      });
    }
  }

  function updateStardust(dt) {
    for (let i = world.stardust.length - 1; i >= 0; i -= 1) {
      const item = world.stardust[i];
      item.y += item.vy * dt;
      item.phase += item.spin * dt;
      const dx = item.x - world.player.x;
      const dy = item.y - world.player.y;
      const reach = PLAYER_RADIUS + (item.golden ? GOLDEN_RADIUS : STARDUST_RADIUS) + 6;
      if (dx * dx + dy * dy < reach * reach) {
        catchStardust(item);
        world.stardust.splice(i, 1);
        continue;
      }
      // Missing a stardust costs nothing: no lost life, no broken combo.
      if (item.y > CANVAS_HEIGHT + 30) world.stardust.splice(i, 1);
    }
  }

  function updateShadows(dt) {
    const player = world.player;
    for (let i = world.shadows.length - 1; i >= 0; i -= 1) {
      const shadow = world.shadows[i];
      shadow.y += shadow.vy * dt;
      shadow.phase += dt * 2;
      if (shadow.y <= shadow.peakY) shadow.vy = Math.abs(shadow.vy) * 0.9; // fall back to the river
      if (shadow.y > shadow.baseY + 30) {
        world.shadows.splice(i, 1);
        continue;
      }
      const dx = shadow.x - player.x;
      const dy = shadow.y - player.y;
      const reach = shadow.r + PLAYER_RADIUS - 4;
      if (dx * dx + dy * dy < reach * reach) {
        if (player.dashTime > 0 || player.invincibleTime > 0) {
          if (player.dashTime > 0) destroyShadow(shadow);
          world.shadows.splice(i, 1);
        } else {
          hitByShadow(shadow);
          world.shadows.splice(i, 1);
          if (world.lives <= 0) return;
        }
      }
    }
  }

  function updateParticles(dt) {
    for (let i = world.particles.length - 1; i >= 0; i -= 1) {
      const particle = world.particles[i];
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 30 * dt;
      particle.life -= dt;
      if (particle.life <= 0) world.particles.splice(i, 1);
    }
    for (let i = world.floaters.length - 1; i >= 0; i -= 1) {
      const floaterItem = world.floaters[i];
      floaterItem.y -= 42 * dt;
      floaterItem.life -= dt * 0.9;
      if (floaterItem.life <= 0) world.floaters.splice(i, 1);
    }
  }

  function updateSpawns(dt) {
    const meteor = world.meteorTime > 0;
    const stardustRate = STARDUST_SPAWN_BASE + STARDUST_SPAWN_PER_WAVE * (world.wave - 1);
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      spawnStardust();
      if (meteor) spawnStardust(); // meteor showers rain twice as hard
      world.spawnTimer = 1 / (meteor ? stardustRate * 2.2 : stardustRate);
    }
    if (!meteor) {
      const shadowRate = SHADOW_SPAWN_BASE + SHADOW_SPAWN_PER_WAVE * (world.wave - 1);
      world.shadowTimer -= dt;
      if (world.shadowTimer <= 0) {
        spawnShadow();
        world.shadowTimer = 1 / shadowRate;
      }
    }
  }

  // Advance the world one frame. Returns false when the run has ended.
  world.update = function update(dt, input) {
    world.elapsed += dt;
    if (world.meteorTime > 0) world.meteorTime -= dt;
    updatePlayer(dt, input);
    updateStardust(dt);
    updateShadows(dt);
    updateParticles(dt);
    updateSpawns(dt);
    return world.lives > 0;
  };

  // A short burst of stardust for the title screen backdrop.
  world.ambientStep = function ambientStep(dt) {
    world.elapsed += dt;
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      spawnStardust();
      world.spawnTimer = 0.55;
    }
    for (let i = world.stardust.length - 1; i >= 0; i -= 1) {
      const item = world.stardust[i];
      item.y += item.vy * dt * 0.5;
      item.phase += item.spin * dt;
      if (item.y > CANVAS_HEIGHT + 30) world.stardust.splice(i, 1);
    }
    updateParticles(dt);
  };

  world.reset = function reset() {
    world.player.x = CANVAS_WIDTH / 2;
    world.player.y = CANVAS_HEIGHT - 180;
    world.player.vx = 0;
    world.player.vy = 0;
    world.player.dashTime = 0;
    world.player.dashCooldown = 0;
    world.player.invincibleTime = 0;
    world.player.trail = [];
    world.stardust = [];
    world.shadows = [];
    world.particles = [];
    world.floaters = [];
    world.score = 0;
    world.lives = START_LIVES;
    world.wave = 1;
    world.combo = 0;
    world.caught = 0;
    world.totalCaught = 0;
    world.bestWave = 1;
    world.meteorTime = 0;
    world.spawnTimer = 0;
    world.shadowTimer = 1.2;
    world.elapsed = 0;
    world.events = [];
  };

  return world;
}
