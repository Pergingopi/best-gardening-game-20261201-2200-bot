// Sunpetal Hollow — the garden itself: beds, crops, the pond, the can.
// Everything the player tends lives here. The HUD panels live in hud.js and
// the frame assembly in render.js; this module only draws soil and plants.

import { CROPS, growthStage } from './crops.js';
import { bedReady } from './state.js';
import { PALETTE, roundRect, circle, leaf } from './draw.js';

const BED_X = 16;
const BED_Y = 84;
const BED_W = 250;
const BED_H = 210;
const BED_GAP_X = 12;
const BED_GAP_Y = 12;
const BED_COLS = 4;

export function bedRect(index) {
  const col = index % BED_COLS;
  const row = Math.floor(index / BED_COLS);
  return {
    x: BED_X + col * (BED_W + BED_GAP_X),
    y: BED_Y + row * (BED_H + BED_GAP_Y),
    w: BED_W,
    h: BED_H,
  };
}

export function pondRect() {
  return { x: 1068, y: 84, w: 196, h: 216 };
}

export function refillButtonRect() {
  return { x: 1084, y: 244, w: 164, h: 40 };
}

/** One plant, drawn for its crop and stage, rooted at (x, y) on the soil line. */
export function drawCropPlant(ctx, crop, stage, x, y, size, time) {
  const sway = Math.sin(time / 900 + x / 40) * (stage >= 2 ? 2.5 : 0);
  const s = size / 60;
  ctx.save();
  ctx.translate(x + sway, y);
  ctx.scale(s, s);
  if (stage === 0) {
    ctx.fillStyle = '#e8d8a8';
    circle(ctx, -6, -3, 3);
    circle(ctx, 4, -4, 3);
    circle(ctx, 0, -2, 2.5);
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.quadraticCurveTo(-10, -8, -6, -12);
    ctx.moveTo(8, 0);
    ctx.quadraticCurveTo(10, -8, 6, -12);
    ctx.stroke();
  } else if (stage === 1) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(2, -14, 0, -22);
    ctx.stroke();
    leaf(ctx, 0, -12, 14, -0.7, crop.leaf);
    leaf(ctx, 0, -12, 14, 0.7, crop.leaf);
    leaf(ctx, 0, -20, 10, -0.3, crop.leaf);
    leaf(ctx, 0, -20, 10, 0.3, crop.leaf);
  } else if (stage === 2) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(3, -18, 0, -30);
    ctx.stroke();
    leaf(ctx, 0, -14, 20, -0.9, crop.leaf);
    leaf(ctx, 0, -14, 20, 0.9, crop.leaf);
    leaf(ctx, 0, -24, 16, -0.4, crop.leaf);
    leaf(ctx, 0, -24, 16, 0.4, crop.leaf);
    if (crop.id === 'sunflower') {
      ctx.fillStyle = crop.body;
      circle(ctx, 0, -34, 7);
      ctx.fillStyle = crop.accent;
      circle(ctx, 0, -34, 3);
    } else if (crop.id === 'radish') {
      ctx.fillStyle = crop.body;
      ctx.beginPath();
      ctx.ellipse(0, -4, 8, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 3) {
    drawMaturePlant(ctx, crop, false);
  } else {
    drawMaturePlant(ctx, crop, true);
  }
  ctx.restore();
}

function drawMaturePlant(ctx, crop, ready) {
  const boost = ready ? 1.15 : 1;
  ctx.save();
  ctx.scale(boost, boost);
  if (crop.id === 'radish') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(2, -20, 0, -34);
    ctx.stroke();
    leaf(ctx, 0, -18, 24, -0.9, crop.leaf);
    leaf(ctx, 0, -18, 24, 0.9, crop.leaf);
    leaf(ctx, 0, -28, 18, -0.3, crop.leaf);
    leaf(ctx, 0, -28, 18, 0.3, crop.leaf);
    ctx.fillStyle = crop.body;
    ctx.beginPath();
    ctx.ellipse(0, -2, 13, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.accent;
    ctx.beginPath();
    ctx.ellipse(-4, -6, 4, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'lettuce') {
    for (let i = 0; i < 5; i++) {
      const angle = -1.1 + i * 0.55;
      leaf(ctx, 0, -6, 30, angle, i % 2 ? crop.body : crop.leaf);
    }
    ctx.fillStyle = crop.accent;
    circle(ctx, 0, -14, 7);
  } else if (crop.id === 'sunflower') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, -26, 0, -48);
    ctx.stroke();
    leaf(ctx, 0, -18, 22, -0.8, crop.leaf);
    leaf(ctx, 0, -30, 20, 0.8, crop.leaf);
    ctx.fillStyle = crop.body;
    circle(ctx, 0, -54, 13);
    ctx.fillStyle = crop.accent;
    circle(ctx, 0, -54, 6);
    ctx.fillStyle = '#fff3c4';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      circle(ctx, Math.cos(a) * 15, -54 + Math.sin(a) * 15, 2.5);
    }
  } else if (crop.id === 'carrot') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(2, -16, 0, -30);
    ctx.stroke();
    leaf(ctx, 0, -16, 22, -0.9, crop.leaf);
    leaf(ctx, 0, -16, 22, 0.9, crop.leaf);
    leaf(ctx, 0, -26, 16, -0.2, crop.leaf);
    leaf(ctx, 0, -26, 16, 0.2, crop.leaf);
    ctx.fillStyle = crop.body;
    ctx.beginPath();
    ctx.moveTo(-9, -2);
    ctx.lineTo(9, -2);
    ctx.lineTo(0, 16);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'tomato') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-8, -18, 2, -34);
    ctx.quadraticCurveTo(8, -44, 0, -52);
    ctx.stroke();
    leaf(ctx, -2, -20, 20, -1, crop.leaf);
    leaf(ctx, 2, -34, 18, 1, crop.leaf);
    ctx.fillStyle = crop.body;
    circle(ctx, -8, -30, 8);
    circle(ctx, 9, -40, 8);
    circle(ctx, 0, -50, 7);
    ctx.fillStyle = crop.accent;
    circle(ctx, -10, -33, 2.5);
    circle(ctx, 7, -43, 2.5);
  } else if (crop.id === 'pumpkin') {
    leaf(ctx, -10, -8, 30, -1.2, crop.leaf);
    leaf(ctx, 10, -8, 30, 1.2, crop.leaf);
    leaf(ctx, 0, -16, 28, -0.2, crop.leaf);
    leaf(ctx, 0, -16, 28, 0.2, crop.leaf);
    ctx.fillStyle = crop.body;
    ctx.beginPath();
    ctx.ellipse(0, -4, 18, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b85c0e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, -16);
    ctx.quadraticCurveTo(-8, -4, -8, 8);
    ctx.moveTo(8, -16);
    ctx.quadraticCurveTo(8, -4, 8, 8);
    ctx.stroke();
    ctx.fillStyle = crop.accent;
    ctx.beginPath();
    ctx.ellipse(-6, -9, 5, 3, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** One garden bed with its crop, moisture bar, fertility pips and weeds. */
export function drawGardenBed(ctx, bed, index, hovered, time) {
  const r = bedRect(index);
  const ready = bedReady(bed);
  ctx.save();
  if (ready) {
    ctx.shadowColor = '#ffd94d';
    ctx.shadowBlur = 18 + Math.sin(time / 300) * 6;
  }
  ctx.fillStyle = ready ? '#7d5a33' : PALETTE.soilDark;
  roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.soil;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.soilLight;
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) {
    const y = r.y + (r.h * i) / 4;
    ctx.beginPath();
    ctx.moveTo(r.x + 14, y);
    ctx.lineTo(r.x + r.w - 14, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#e8e0c8';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`BED ${index + 1} · 💧 ${Math.round(bed.moisture)}%`, r.x + 12, r.y + 20);
  if (bed.crop !== null) {
    const crop = CROPS[bed.crop];
    const stage = growthStage(bed.growth);
    const cx = r.x + r.w / 2;
    const baseY = r.y + r.h - 52;
    drawCropPlant(ctx, crop, stage, cx, baseY, 78, time);
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const label = ready ? `${crop.short} — READY!` : `${crop.short} · stage ${stage + 1}/5`;
    ctx.fillText(label, cx, r.y + r.h - 44);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#e8d8b0';
    ctx.fillText(ready ? 'Click with the basket to harvest' : `${Math.round(bed.growth * 100)}% grown`, cx, r.y + r.h - 28);
  } else if (bed.weed) {
    ctx.strokeStyle = '#4c8a3f';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const wx = r.x + r.w / 2 - 30 + i * 30;
      ctx.beginPath();
      ctx.moveTo(wx, r.y + r.h - 60);
      ctx.quadraticCurveTo(wx - 8, r.y + r.h - 110, wx - 4, r.y + r.h - 130);
      ctx.moveTo(wx, r.y + r.h - 60);
      ctx.quadraticCurveTo(wx + 8, r.y + r.h - 110, wx + 4, r.y + r.h - 130);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WEEDS! Pull with the trowel', r.x + r.w / 2, r.y + r.h - 30);
  } else {
    ctx.fillStyle = '#d9c39a';
    ctx.font = 'italic 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Empty bed — plant a seed', r.x + r.w / 2, r.y + r.h / 2 + 6);
  }
  drawMoistureBar(ctx, r.x + 12, r.y + r.h - 14, r.w - 24, bed.moisture);
  drawFertilityPips(ctx, r.x + r.w - 14, r.y + 14, bed.fertility);
  if (hovered) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
    ctx.stroke();
  }
}

function drawMoistureBar(ctx, x, y, w, moisture) {
  ctx.fillStyle = '#3a2a18';
  roundRect(ctx, x, y, w, 10, 5);
  ctx.fill();
  const fill = Math.max(0, Math.min(1, moisture / 100));
  ctx.fillStyle = moisture < 30 ? '#e07b39' : PALETTE.water;
  if (fill > 0) {
    roundRect(ctx, x, y, Math.max(10, w * fill), 10, 5);
    ctx.fill();
  }
}

function drawFertilityPips(ctx, rightX, y, fertility) {
  const pips = Math.round(fertility / 25);
  ctx.textAlign = 'right';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#e8d8b0';
  ctx.fillText('soil', rightX, y);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i < pips ? '#a8d97e' : '#54371f';
    circle(ctx, rightX - 8 - i * 14, y + 12, 5);
  }
}

/** The watering can, drawn in hand size at (x, y); `level` 0..1 is the water inside. */
export function drawWateringCan(ctx, x, y, scale, level, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#3fa7d6';
  roundRect(ctx, -16, -14, 34, 28, 6);
  ctx.fill();
  ctx.fillStyle = '#2b7ea6';
  ctx.fillRect(-16, 4, 34, 10);
  ctx.strokeStyle = '#2b7ea6';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-16, -8);
  ctx.quadraticCurveTo(-34, -12, -36, 4);
  ctx.stroke();
  ctx.fillStyle = '#2b7ea6';
  circle(ctx, -37, 6, 4);
  ctx.strokeStyle = '#2b7ea6';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(18, -10);
  ctx.quadraticCurveTo(30, -12, 30, 2);
  ctx.stroke();
  ctx.fillStyle = '#7cc9e8';
  ctx.fillRect(-13, -11, 28, 4);
  if (level > 0) {
    ctx.fillStyle = '#bfe6f5';
    ctx.fillRect(-13, 10 - 16 * level, 28, 16 * level);
  }
  ctx.restore();
}

/** The pond the can refills from, with its refill button. */
export function drawPond(ctx, can, capacity, hovered) {
  const r = pondRect();
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🪣 The Pond', r.x + 12, r.y + 24);
  ctx.fillStyle = '#9fd8ef';
  ctx.beginPath();
  ctx.ellipse(r.x + r.w / 2, r.y + 96, 78, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3fa7d6';
  ctx.beginPath();
  ctx.ellipse(r.x + r.w / 2, r.y + 100, 62, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#bfe6f5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(r.x + r.w / 2, r.y + 96, 44, 26, 0, 0.3, Math.PI * 1.1);
  ctx.stroke();
  ctx.fillStyle = PALETTE.softInk;
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Can: ${can}/${capacity} pours`, r.x + r.w / 2, r.y + 178);
  const b = refillButtonRect();
  ctx.fillStyle = hovered ? '#57b6e0' : PALETTE.water;
  roundRect(ctx, b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('Refill can (R)', b.x + b.w / 2, b.y + 26);
}
