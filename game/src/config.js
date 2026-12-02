// config.js — every tunable number for Firefly Crossing lives here.
// The game is a 1280x720 canvas; the firefly flies over a night river,
// catches falling stardust and dodges shadow splashes rising from the water.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

// The river starts at this y; anything below it is water.
export const RIVER_Y = 560;

// The firefly.
export const PLAYER_RADIUS = 16;
export const PLAYER_SPEED = 420; // pixels per second, keyboard movement
export const PLAYER_MOUSE_SPEED = 14; // lerp factor toward the mouse
export const DASH_SPEED = 950; // pixels per second while dashing
export const DASH_TIME = 0.4; // seconds of dash + invincibility
export const DASH_COOLDOWN = 1.2; // seconds before the next dash

// Stardust: the points the firefly catches.
export const STARDUST_RADIUS = 9;
export const STARDUST_SCORE = 10;
export const GOLDEN_RADIUS = 12;
export const GOLDEN_SCORE = 50;
export const GOLDEN_CHANCE = 0.12; // share of spawns that are golden
export const STARDUST_BASE_SPEED = 90;
export const STARDUST_SPEED_PER_WAVE = 14;

// Shadow splashes: the hazard, rising out of the river.
export const SHADOW_RADIUS = 22;
export const SHADOW_BASE_SPEED = 70;
export const SHADOW_SPEED_PER_WAVE = 10;
export const SHADOW_RISE_HEIGHT = 260; // how high a splash climbs before it falls back

// Waves and scoring.
export const START_LIVES = 3;
export const STARDUST_PER_WAVE = 25; // catches needed to raise the wave
export const COMBO_TIERS = [1, 2, 3, 4]; // multiplier by combo band
export const COMBO_TIER_STEPS = [0, 5, 10, 20]; // combo count where each tier starts
export const METEOR_WAVE_EVERY = 5; // every 5th wave brings a meteor shower
export const METEOR_DURATION = 8; // seconds of bonus rain, no shadows

// Spawning, per second, scaled by wave.
export const STARDUST_SPAWN_BASE = 1.1;
export const STARDUST_SPAWN_PER_WAVE = 0.16;
export const SHADOW_SPAWN_BASE = 0.45;
export const SHADOW_SPAWN_PER_WAVE = 0.12;

// Dash through a shadow: destroying it pays for the risk.
export const DASH_DESTROY_SCORE = 25;

// Visuals.
export const TRAIL_LENGTH = 14; // glow trail points behind the firefly
export const STAR_LAYERS = 3; // parallax star layers in the sky
export const STARS_PER_LAYER = 55;
