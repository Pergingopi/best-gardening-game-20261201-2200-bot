// Sunpetal Hollow — every pixel the player sees, drawn on one canvas.
// Layout is a fixed 1280x800 stage: calendar on top, beds in the middle,
// seed shop, tool belt and harvest basket along the bottom. All art is drawn
// with canvas shapes in the game's own palette; no image files exist.
//
// The drawing is split by concern: draw.js holds the shared primitives,
// beds.js draws the garden itself, hud.js draws the panels that frame it.
// This module owns the stage size, the particles, the full-screen overlays
// and the frame assembly that draws everything in order.

import { drawGardenBed, drawPond, drawWateringCan } from './beds.js';
import {
  drawTopBar,
  drawSeedInventory,
  drawToolBelt,
  drawHarvestBasket,
  drawMessageBar,
  startButtonRect,
  playAgainButtonRect,
} from './hud.js';
import { PALETTE, roundRect, circle } from './draw.js';

export const STAGE_W = 1280;
export const STAGE_H = 800;

/** Floating particles: water droplets, sparkles and rising coin text. */
export function createParticles() {
  return { drops: [], sparks: [], floats: [] };
}

export function spawnDroplets(particles, x, y) {
  for (let i = 0; i < 14; i++) {
    particles.drops.push({ x: x - 20 + (i % 7) * 7, y: y - 30 - Math.floor(i / 7) * 8, vy: 3 + (i % 3), life: 22 });
  }
}

export function spawnSparkles(particles, x, y) {
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    particles.sparks.push({ x, y, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6 - 0.5, life: 26 });
  }
}

export function spawnFloatText(particles, x, y, text, color) {
  particles.floats.push({ x, y, text, color, life: 50 });
}

export function updateParticles(particles) {
  for (const d of particles.drops) {
    d.y += d.vy;
    d.life -= 1;
  }
  particles.drops = particles.drops.filter((d) => d.life > 0);
  for (const s of particles.sparks) {
    s.x += s.vx;
    s.y += s.vy;
    s.life -= 1;
  }
  particles.sparks = particles.sparks.filter((s) => s.life > 0);
  for (const f of particles.floats) {
    f.y -= 0.8;
    f.life -= 1;
  }
  particles.floats = particles.floats.filter((f) => f.life > 0);
}

export function drawParticles(ctx, particles) {
  ctx.fillStyle = '#7cc9e8';
  for (const d of particles.drops) circle(ctx, d.x, d.y, 3);
  ctx.fillStyle = '#ffd94d';
  for (const s of particles.sparks) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, s.life / 26);
    circle(ctx, s.x, s.y, 3);
    ctx.restore();
  }
  ctx.textAlign = 'center';
  ctx.font = 'bold 16px system-ui, sans-serif';
  for (const f of particles.floats) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, f.life / 50);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

/** Title screen: the garden shows through behind the welcome panel. */
export function drawTitleScreen(ctx, state, time) {
  ctx.fillStyle = 'rgba(30, 50, 25, 0.55)';
  ctx.fillRect(0, 72, STAGE_W, STAGE_H - 72);
  const x = 340;
  const y = 150;
  const w = 600;
  const h = 470;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, 20);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌻 Sunpetal Hollow', x + w / 2, y + 70);
  ctx.font = 'italic 19px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.softInk;
  ctx.fillText('A quiet gardening game in one Verdant Season', x + w / 2, y + 104);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.ink;
  const lines = [
    'Plant seeds in 8 beds, water them with your can,',
    'and harvest when they are ripe. Rain waters for free,',
    'weeds steal the growth, and rich soil grows faster.',
    'Market days pay +20%. The Harvest Festival on Day 28',
    'crowns the gardener who earned the most coins.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + w / 2, y + 150 + i * 26));
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('Radish 2 days · Sunflower 3 · Tomato 5 · Pumpkin 7', x + w / 2, y + 300);
  ctx.fillStyle = PALETTE.softInk;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Mouse + keyboard · Click or press Enter to begin', x + w / 2, y + 330);
  const b = startButtonRect();
  const pulse = 1 + Math.sin(time / 400) * 0.03;
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#f2b705';
  roundRect(ctx, -b.w / 2, -b.h / 2, b.w, b.h, 14);
  ctx.fill();
  ctx.fillStyle = '#3a2a00';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('▶ Start Gardening', 0, 9);
  ctx.restore();
}

/** End-of-season results: rating, earnings and the season's story. */
export function drawResultsScreen(ctx, state) {
  ctx.fillStyle = 'rgba(30, 50, 25, 0.6)';
  ctx.fillRect(0, 72, STAGE_W, STAGE_H - 72);
  const x = 340;
  const y = 140;
  const w = 600;
  const h = 500;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, 20);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 36px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🎪 Harvest Festival!', x + w / 2, y + 64);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = '#b85c0e';
  ctx.fillText(state.rating, x + w / 2, y + 104);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.ink;
  const rows = [
    `Coins earned: ${state.earned}  (goal ${300})`,
    `Coins left in pocket: ${state.coins}`,
    `Crops planted: ${state.stats.planted} · watered: ${state.stats.watered}`,
    `Crops harvested: ${state.stats.harvested} · weeds pulled: ${state.stats.weedsPulled}`,
    `Beds composted: ${state.stats.composted}`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, x + w / 2, y + 152 + i * 30));
  ctx.font = 'italic 15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.softInk;
  ctx.fillText('The valley feasts on your harvest. Thank you for playing!', x + w / 2, y + 330);
  const b = playAgainButtonRect();
  ctx.fillStyle = '#f2b705';
  roundRect(ctx, b.x, b.y, b.w, b.h, 14);
  ctx.fill();
  ctx.fillStyle = '#3a2a00';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('↻ Play Again (R)', b.x + b.w / 2, b.y + 38);
}

/** Pause overlay. */
export function drawPauseOverlay(ctx) {
  ctx.fillStyle = 'rgba(30, 50, 25, 0.55)';
  ctx.fillRect(0, 72, STAGE_W, STAGE_H - 72);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 440, 300, 400, 160, 18);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⏸ Paused', 640, 360);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.softInk;
  ctx.fillText('Press P or click to keep gardening', 640, 400);
}

/** Help overlay: the whole game on one card. */
export function drawHelpOverlay(ctx) {
  ctx.fillStyle = 'rgba(30, 50, 25, 0.6)';
  ctx.fillRect(0, 72, STAGE_W, STAGE_H - 72);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 320, 130, 640, 520, 20);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('How to Garden', 640, 180);
  ctx.font = '16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    '1. Pick a seed (click it, or keys 1–6), then click a bed to plant.',
    '2. Water with the can (W). A bed only grows while its soil is moist.',
    '3. Rain waters every bed for free. Sun dries the soil fast.',
    '4. Harvest ripe beds with the basket (E) and earn coins.',
    '5. Pull weeds and till tired soil with the trowel (T).',
    '6. Buy more seeds with the + buttons. The can holds 6 pours;',
    '    refill it at the pond (R) — it never runs dry there.',
    '7. End the day (Enter) to grow the garden. Market days (every',
    '    7th day) pay +20%. Pumpkins pay +50% in festival week.',
    '8. Reach 300 coins by Day 28 for the Master Gardener title.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 360, 224 + i * 30));
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.softInk;
  ctx.fillText('Press H or click to close this card.', 640, 600);
}

/** Morning report card shown after a night passes. */
export function drawNightReport(ctx, state) {
  const report = state.nightReport;
  if (!report) return;
  ctx.fillStyle = 'rgba(30, 50, 25, 0.5)';
  ctx.fillRect(0, 72, STAGE_W, STAGE_H - 72);
  const x = 400;
  const y = 220;
  const w = 480;
  const h = 300;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`🌙 Night ${report.day} — Morning Report`, x + w / 2, y + 48);
  ctx.font = '17px system-ui, sans-serif';
  const weather = report.weather;
  const rows = [
    `Weather was ${weather === 'rainy' ? 'rainy — beds drank free water' : weather === 'sunny' ? 'sunny — the soil dried fast' : 'cloudy — a gentle day'}.`,
    `${report.grew} bed${report.grew === 1 ? '' : 's'} grew.`,
    report.thirsty > 0 ? `${report.thirsty} bed${report.thirsty === 1 ? ' is' : 's are'} thirsty — water them!` : 'No bed went thirsty. Well watered!',
    report.weeds > 0 ? `${report.weeds} weed${report.weeds === 1 ? '' : 's'} sprouted overnight.` : 'No weeds sprouted.',
    report.market ? 'Today is a MARKET DAY: harvests pay +20%!' : '',
  ].filter(Boolean);
  rows.forEach((row, i) => ctx.fillText(row, x + w / 2, y + 96 + i * 32));
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.softInk;
  ctx.fillText('Click or press Enter to start the new day.', x + w / 2, y + h - 32);
}

/** The whole frame: grass, beds, pond, panels, overlays. */
export function drawFrame(ctx, state, ui, particles, time) {
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  ctx.fillStyle = PALETTE.grassDark;
  for (let i = 0; i < 40; i++) {
    const gx = (i * 173) % STAGE_W;
    const gy = 90 + ((i * 97) % 420);
    ctx.beginPath();
    ctx.arc(gx, gy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  drawTopBar(ctx, state, time);
  state.beds.forEach((bed, i) => drawGardenBed(ctx, bed, i, ui.hoveredBed === i, time));
  drawPond(ctx, state.can, 6, ui.hoveredPond);
  drawSeedInventory(ctx, state, ui.hoveredBuy);
  drawToolBelt(ctx, state, ui.hoveredTool, time);
  drawHarvestBasket(ctx, state);
  drawMessageBar(ctx, state, ui.muted);
  drawParticles(ctx, particles);
  if (state.tool === 'water' && state.screen === 'play' && ui.mouseInside) {
    drawWateringCan(ctx, ui.mouseX, ui.mouseY - 10, 0.9, state.can / 6, -0.3);
  }
  if (state.screen === 'title') drawTitleScreen(ctx, state, time);
  if (state.screen === 'results') drawResultsScreen(ctx, state);
  if (state.paused && state.screen === 'play') drawPauseOverlay(ctx);
  if (state.helpOpen) drawHelpOverlay(ctx);
  if (ui.reportOpen && state.nightReport && state.screen === 'play' && !state.over) drawNightReport(ctx, state);
}
