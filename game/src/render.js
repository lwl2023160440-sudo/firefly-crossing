// render.js — every pixel of Firefly Crossing, drawn procedurally on the
// canvas: gradient night sky, parallax stars, a glowing moon, the river
// with its reflections, the firefly, stardust, shadow splashes, particles
// and the HUD. No image, font or sound file is ever loaded.

import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  RIVER_Y,
  PLAYER_RADIUS,
  STARDUST_RADIUS,
  GOLDEN_RADIUS,
  DASH_COOLDOWN,
} from './config.js';
import { comboMultiplier } from './world.js';

const SKY_TOP = '#0b1030';
const SKY_MID = '#1b2350';
const SKY_HORIZON = '#3a2d63';
const RIVER_TOP = '#1d2f57';
const RIVER_BOTTOM = '#0a1226';

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawSky(ctx, world, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, RIVER_Y);
  gradient.addColorStop(0, SKY_TOP);
  gradient.addColorStop(0.55, SKY_MID);
  gradient.addColorStop(1, SKY_HORIZON);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CANVAS_WIDTH, RIVER_Y + 1);

  // Parallax stars: the firefly's height shifts the far layers slightly.
  const drift = (world.player.y - CANVAS_HEIGHT / 2) * 0.02;
  for (const star of world.stars) {
    const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(time * 1.4 + star.twinkle));
    const offset = drift * (star.layer + 1) * 0.4;
    ctx.globalAlpha = twinkle * (1 - star.layer * 0.25);
    ctx.fillStyle = '#dfe8ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y + offset, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The moon, high on the right, with a soft halo.
  const moonX = 1090;
  const moonY = 108;
  const halo = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 130);
  halo.addColorStop(0, 'rgba(255, 244, 200, 0.5)');
  halo.addColorStop(0.4, 'rgba(255, 244, 200, 0.14)');
  halo.addColorStop(1, 'rgba(255, 244, 200, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(moonX - 130, moonY - 130, 260, 260);
  ctx.fillStyle = '#fff6cf';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(230, 214, 160, 0.55)';
  ctx.beginPath();
  ctx.arc(moonX - 15, moonY - 6, 7, 0, Math.PI * 2);
  ctx.arc(moonX + 9, moonY + 15, 5, 0, Math.PI * 2);
  ctx.arc(moonX - 2, moonY + 17, 4, 0, Math.PI * 2);
  ctx.arc(moonX + 19, moonY - 3, 3, 0, Math.PI * 2);
  ctx.fill();

  // Distant reeds on the far bank.
  ctx.strokeStyle = 'rgba(16, 26, 48, 0.9)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let x = 30; x < CANVAS_WIDTH; x += 46) {
    const sway = Math.sin(time * 0.9 + x * 0.05) * 4;
    ctx.beginPath();
    ctx.moveTo(x, RIVER_Y + 2);
    ctx.quadraticCurveTo(x + sway, RIVER_Y - 26, x + sway * 1.6, RIVER_Y - 44 - ((x * 7) % 18));
    ctx.stroke();
  }
}

function drawRiver(ctx, world, time) {
  const gradient = ctx.createLinearGradient(0, RIVER_Y, 0, CANVAS_HEIGHT);
  gradient.addColorStop(0, RIVER_TOP);
  gradient.addColorStop(1, RIVER_BOTTOM);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, RIVER_Y, CANVAS_WIDTH, CANVAS_HEIGHT - RIVER_Y);

  // The moon's reflection shimmers on the water.
  for (let i = 0; i < 7; i += 1) {
    const wobble = Math.sin(time * 1.8 + i * 1.3) * 14;
    const width = 70 - i * 7;
    ctx.fillStyle = `rgba(255, 240, 180, ${0.16 - i * 0.018})`;
    ctx.fillRect(1090 - width / 2 + wobble, RIVER_Y + 8 + i * 19, width, 7);
  }

  // Slow horizontal ripples.
  ctx.strokeStyle = 'rgba(140, 180, 255, 0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const y = RIVER_Y + 26 + i * 26;
    ctx.beginPath();
    for (let x = 0; x <= CANVAS_WIDTH; x += 32) {
      const waveY = y + Math.sin(time * 1.1 + x * 0.02 + i * 2) * 3;
      if (x === 0) ctx.moveTo(x, waveY);
      else ctx.lineTo(x, waveY);
    }
    ctx.stroke();
  }

  // The firefly's glow reflected in the water when it flies low.
  if (world.player.y > RIVER_Y - 160) {
    const glow = ctx.createRadialGradient(world.player.x, RIVER_Y + 26, 4, world.player.x, RIVER_Y + 26, 90);
    glow.addColorStop(0, 'rgba(255, 232, 130, 0.35)');
    glow.addColorStop(1, 'rgba(255, 232, 130, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(world.player.x - 90, RIVER_Y, 180, 110);
  }
}

function drawStardust(ctx, world) {
  for (const item of world.stardust) {
    const radius = item.golden ? GOLDEN_RADIUS : STARDUST_RADIUS;
    const glow = ctx.createRadialGradient(item.x, item.y, 1, item.x, item.y, radius * 3);
    const core = item.golden ? '255, 214, 106' : '255, 233, 138';
    glow.addColorStop(0, `rgba(${core}, 0.55)`);
    glow.addColorStop(1, `rgba(${core}, 0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(item.x - radius * 3, item.y - radius * 3, radius * 6, radius * 6);

    // A four-pointed star that spins as it falls.
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(item.phase);
    ctx.fillStyle = item.golden ? '#ffd76a' : '#fff3b0';
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const angle = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? radius : radius * 0.42;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawShadows(ctx, world, time) {
  for (const shadow of world.shadows) {
    const wobble = Math.sin(time * 3 + shadow.phase) * 2;
    const glow = ctx.createRadialGradient(shadow.x, shadow.y, 2, shadow.x, shadow.y, shadow.r * 2.2);
    glow.addColorStop(0, 'rgba(125, 92, 255, 0.5)');
    glow.addColorStop(1, 'rgba(125, 92, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(shadow.x - shadow.r * 2.2, shadow.y - shadow.r * 2.2, shadow.r * 4.4, shadow.r * 4.4);

    // A dark splash with two glowing eyes: the threat is readable at a glance.
    ctx.fillStyle = '#241a4d';
    ctx.beginPath();
    ctx.arc(shadow.x + wobble, shadow.y, shadow.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3b2d7a';
    ctx.beginPath();
    ctx.arc(shadow.x + wobble - shadow.r * 0.4, shadow.y - shadow.r * 0.45, shadow.r * 0.3, 0, Math.PI * 2);
    ctx.arc(shadow.x + wobble + shadow.r * 0.4, shadow.y - shadow.r * 0.45, shadow.r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5d7a';
    ctx.beginPath();
    ctx.arc(shadow.x + wobble - shadow.r * 0.32, shadow.y - shadow.r * 0.1, 3.2, 0, Math.PI * 2);
    ctx.arc(shadow.x + wobble + shadow.r * 0.32, shadow.y - shadow.r * 0.1, 3.2, 0, Math.PI * 2);
    ctx.fill();
    // Droplets flying off the top of the splash.
    ctx.fillStyle = 'rgba(150, 120, 255, 0.8)';
    for (let i = 0; i < 3; i += 1) {
      const dropAngle = shadow.phase + i * 2.1;
      ctx.beginPath();
      ctx.arc(
        shadow.x + Math.cos(dropAngle) * shadow.r * 0.8,
        shadow.y - shadow.r * (0.9 + 0.25 * Math.sin(time * 4 + i)),
        2.5,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
}

function drawParticles(ctx, world) {
  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const floater of world.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, floater.life));
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;
}

function drawFirefly(ctx, world, time) {
  const player = world.player;
  const blinking = player.invincibleTime > 0 && Math.floor(time * 14) % 2 === 0;

  // Glow trail, fading behind the firefly.
  for (let i = player.trail.length - 1; i >= 0; i -= 1) {
    const point = player.trail[i];
    const fade = 1 - i / player.trail.length;
    ctx.globalAlpha = fade * 0.4;
    ctx.fillStyle = '#ffe98a';
    ctx.beginPath();
    ctx.arc(point.x, point.y, PLAYER_RADIUS * 0.55 * fade + 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Body glow.
  const glow = ctx.createRadialGradient(player.x, player.y, 2, player.x, player.y, PLAYER_RADIUS * 3.4);
  glow.addColorStop(0, 'rgba(255, 240, 140, 0.75)');
  glow.addColorStop(0.35, 'rgba(255, 220, 100, 0.28)');
  glow.addColorStop(1, 'rgba(255, 220, 100, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(player.x - 60, player.y - 60, 120, 120);

  if (blinking) return; // invincibility blink: the firefly flickers

  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.facing);
  // Wings, fluttering.
  const flutter = Math.sin(time * 26) * 0.5;
  ctx.fillStyle = 'rgba(210, 235, 255, 0.75)';
  ctx.beginPath();
  ctx.ellipse(-2, -11 - flutter * 3, 9, 5 + flutter * 2, -0.7, 0, Math.PI * 2);
  ctx.ellipse(-2, 11 + flutter * 3, 9, 5 + flutter * 2, 0.7, 0, Math.PI * 2);
  ctx.fill();
  // Body: a dark little beetle with a glowing tail light.
  ctx.fillStyle = '#2b2118';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  const tailPulse = 0.7 + 0.3 * Math.sin(time * 6);
  ctx.fillStyle = `rgba(255, 226, 92, ${tailPulse})`;
  ctx.beginPath();
  ctx.ellipse(-9, 0, 6, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head and eyes.
  ctx.fillStyle = '#3a2c1c';
  ctx.beginPath();
  ctx.arc(11, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(13, -2.5, 1.8, 0, Math.PI * 2);
  ctx.arc(13, 2.5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Antennae.
  ctx.strokeStyle = '#3a2c1c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(15, -3);
  ctx.quadraticCurveTo(20, -8, 22, -11);
  ctx.moveTo(15, 3);
  ctx.quadraticCurveTo(20, 8, 22, 11);
  ctx.stroke();
  ctx.restore();

  // Dash cooldown ring under the firefly.
  if (player.dashCooldown > 0) {
    const fraction = 1 - player.dashCooldown / DASH_COOLDOWN;
    ctx.strokeStyle = 'rgba(255, 240, 150, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS + 9, -Math.PI / 2, -Math.PI / 2 + fraction * Math.PI * 2);
    ctx.stroke();
  }
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -11, 0, -5);
  ctx.bezierCurveTo(6, -11, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5d7a' : 'rgba(255, 255, 255, 0.16)';
  ctx.fill();
  if (filled) {
    ctx.strokeStyle = '#ff8fa3';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  // Top bar: a soft dark band so the HUD reads over the sky.
  const band = ctx.createLinearGradient(0, 0, 0, 84);
  band.addColorStop(0, 'rgba(6, 10, 28, 0.62)');
  band.addColorStop(1, 'rgba(6, 10, 28, 0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, CANVAS_WIDTH, 84);

  // Lives, top left, with a label.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffb3c1';
  ctx.fillText('LIVES', 28, 30);
  for (let i = 0; i < 3; i += 1) {
    drawHeart(ctx, 52 + i * 34, 52, 22, i < world.lives);
  }

  // Score, top centre, big.
  ctx.textAlign = 'center';
  ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#fff6cf';
  ctx.shadowColor = 'rgba(255, 220, 100, 0.55)';
  ctx.shadowBlur = 16;
  ctx.fillText(String(world.score).padStart(6, '0'), CANVAS_WIDTH / 2, 52);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#cfe0ff';
  ctx.fillText('SCORE', CANVAS_WIDTH / 2, 18);

  // Combo multiplier under the score.
  const multiplier = comboMultiplier(world.combo);
  if (world.combo >= 2) {
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = multiplier >= 4 ? '#ffd76a' : '#ffe98a';
    ctx.fillText(`COMBO x${multiplier}  (${world.combo})`, CANVAS_WIDTH / 2, 80);
  }

  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#bfe8ff';
  ctx.fillText('WAVE', CANVAS_WIDTH - 28, 30);
  ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText(String(world.wave), CANVAS_WIDTH - 28, 62);

  // Meteor shower banner.
  if (world.meteorTime > 0) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffd76a';
    ctx.shadowColor = 'rgba(255, 200, 80, 0.6)';
    ctx.shadowBlur = 12;
    ctx.fillText(`METEOR SHOWER  ${Math.ceil(world.meteorTime)}s`, CANVAS_WIDTH / 2, 116);
    ctx.shadowBlur = 0;
  }

  // Bottom hint: dash readiness.
  ctx.textAlign = 'left';
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(220, 230, 255, 0.75)';
  const dashReady = world.player.dashCooldown <= 0;
  ctx.fillText(
    dashReady ? 'SPACE / CLICK — DASH (invincible!)' : 'DASH recharging…',
    28,
    CANVAS_HEIGHT - 20,
  );
  ctx.textAlign = 'right';
  ctx.fillText('P pause · M mute', CANVAS_WIDTH - 28, CANVAS_HEIGHT - 20);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.45)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.font = 'bold 84px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#fff6cf';
  ctx.shadowColor = 'rgba(255, 220, 100, 0.7)';
  ctx.shadowBlur = 28;
  ctx.fillText('FIREFLY CROSSING', CANVAS_WIDTH / 2, 240);
  ctx.shadowBlur = 0;

  ctx.font = '28px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('萤 火 渡 口', CANVAS_WIDTH / 2, 286);

  ctx.font = '21px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#eaf2ff';
  ctx.fillText('Catch falling stardust. Dodge the shadow splashes rising from the river.', CANVAS_WIDTH / 2, 350);
  ctx.fillText('Golden stardust is worth 50. Chain catches to raise your combo up to x4.', CANVAS_WIDTH / 2, 382);
  ctx.fillText('Every 25 catches raises the wave — every 5th wave brings a meteor shower.', CANVAS_WIDTH / 2, 414);

  ctx.font = 'bold 19px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#bfe8ff';
  ctx.fillText('MOUSE or WASD / ARROWS — fly      SPACE or CLICK — dash (0.4s invincible)', CANVAS_WIDTH / 2, 470);
  ctx.fillText('P — pause      M — mute      3 lives — good luck, little light', CANVAS_WIDTH / 2, 500);

  const pulse = 0.8 + 0.2 * Math.sin(world.elapsed * 3);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('— PRESS ANY KEY TO BEGIN —', CANVAS_WIDTH / 2, 580);
  ctx.globalAlpha = 1;
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.62)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.font = 'bold 88px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ff5d7a';
  ctx.shadowColor = 'rgba(255, 93, 122, 0.6)';
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', CANVAS_WIDTH / 2, 260);
  ctx.shadowBlur = 0;

  ctx.font = '24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#cfe0ff';
  ctx.fillText('The little light fades… but the river keeps its stars.', CANVAS_WIDTH / 2, 312);

  ctx.font = 'bold 52px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#fff6cf';
  ctx.fillText(`FINAL SCORE  ${world.score}`, CANVAS_WIDTH / 2, 400);

  ctx.font = '26px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#bfe8ff';
  ctx.fillText(`BEST WAVE  ${world.bestWave}      STARDUST CAUGHT  ${world.totalCaught}`, CANVAS_WIDTH / 2, 452);

  const pulse = 0.8 + 0.2 * Math.sin(world.elapsed * 3);
  ctx.globalAlpha = pulse;
  ctx.font = 'bold 28px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('— PRESS R OR CLICK TO FLY AGAIN —', CANVAS_WIDTH / 2, 540);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5, 8, 24, 0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText('PAUSED', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
  ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#bfe8ff';
  ctx.fillText('Press P to keep flying', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 48);
}

// Draw the whole scene for one state: 'title' | 'playing' | 'gameover' | 'paused'.
export function drawScene(ctx, world, state, time) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  drawSky(ctx, world, time);
  drawRiver(ctx, world, time);
  drawStardust(ctx, world);
  drawShadows(ctx, world, time);
  drawParticles(ctx, world);
  if (state === 'playing' || state === 'paused') drawFirefly(ctx, world, time);
  drawFloaters(ctx, world);
  if (state === 'playing' || state === 'paused') drawHud(ctx, world);
  if (state === 'title') drawTitle(ctx, world);
  if (state === 'gameover') drawGameOver(ctx, world);
  if (state === 'paused') drawPaused(ctx);
}
