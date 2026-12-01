// Sunpetal Hollow — the HUD: top bar, season calendar, seed inventory,
// tool belt, harvest basket and the message bar. The garden beds live in
// beds.js; this module only draws the panels that frame them.

import { CROPS, CROP_ORDER } from './crops.js';
import { SEASON_LENGTH, SEASON_NAME, weatherForDay, isMarketDay, isFestivalWeek } from './weather.js';
import { bedReady } from './state.js';
import { drawWateringCan } from './beds.js';
import { PALETTE, roundRect, circle } from './draw.js';

export function seedRowRect(slot) {
  const col = slot % 2;
  const row = Math.floor(slot / 2);
  return { x: 28 + col * 200, y: 560 + row * 44, w: 188, h: 38 };
}

export function seedBuyRect(slot) {
  const r = seedRowRect(slot);
  return { x: r.x + r.w - 34, y: r.y + 5, w: 28, h: 28 };
}

export function toolRect(slot) {
  return { x: 458 + slot * 94, y: 560, w: 84, h: 96 };
}

export function endDayButtonRect() {
  return { x: 1092, y: 716, w: 172, h: 68 };
}

export function startButtonRect() {
  return { x: 490, y: 560, w: 300, h: 64 };
}

export function playAgainButtonRect() {
  return { x: 490, y: 600, w: 300, h: 60 };
}

export function muteButtonRect() {
  return { x: 1024, y: 720, w: 48, h: 56 };
}

/** Top bar: title, the 28-day season calendar, coins, day and weather. */
export function drawTopBar(ctx, state, time) {
  ctx.fillStyle = '#4c7a3d';
  ctx.fillRect(0, 0, 1280, 72);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌻 Sunpetal Hollow', 16, 30);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#dcecc9';
  ctx.fillText(`${SEASON_NAME} · goal ${300} coins by Day 28`, 16, 52);
  drawCalendarStrip(ctx, state);
  const weather = weatherForDay(state.weatherTable, state.day);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`🪙 ${state.coins} coins`, 1264, 30);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`Day ${state.day} / ${SEASON_LENGTH} · ${weather.icon} ${weather.name}`, 1264, 54);
  if (isMarketDay(state.day)) {
    ctx.fillStyle = PALETTE.gold;
    roundRect(ctx, 900, 40, 96, 24, 8);
    ctx.fill();
    ctx.fillStyle = '#3a2a00';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MARKET DAY +20%', 948, 56);
  }
}

/** The season's calendar: 28 cells, past days ticked, today ringed. */
export function drawCalendarStrip(ctx, state) {
  const x0 = 330;
  const y0 = 12;
  const cw = 19;
  const ch = 22;
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let day = 1; day <= SEASON_LENGTH; day++) {
    const x = x0 + (day - 1) * (cw + 1);
    const isToday = day === state.day;
    const isPast = day < state.day;
    const isWeekEnd = day % 7 === 0;
    ctx.fillStyle = isToday ? PALETTE.gold : isPast ? '#8aa878' : '#ffffff';
    roundRect(ctx, x, y0, cw, ch, 4);
    ctx.fill();
    ctx.fillStyle = isToday ? '#3a2a00' : isPast ? '#e8f2e0' : PALETTE.ink;
    ctx.fillText(`${day}`, x + cw / 2, y0 + 15);
    if (isToday) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      roundRect(ctx, x - 1, y0 - 1, cw + 2, ch + 2, 5);
      ctx.stroke();
    }
    if (isWeekEnd && day < SEASON_LENGTH) {
      ctx.strokeStyle = '#dcecc9';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + cw + 3, y0);
      ctx.lineTo(x + cw + 3, y0 + ch);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#dcecc9';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('SEASON CALENDAR — 28 DAYS', x0 + (28 * 20) / 2, y0 + ch + 14);
  const tomorrow = state.day < SEASON_LENGTH ? weatherForDay(state.weatherTable, state.day + 1) : null;
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(tomorrow ? `Tomorrow: ${tomorrow.icon} ${tomorrow.name}` : 'Festival tomorrow!', x0, y0 + ch + 32);
}

/** Seed inventory panel: every crop, its seeds, price and buy button. */
export function drawSeedInventory(ctx, state, hoveredBuy) {
  const x0 = 16;
  const y0 = 528;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x0, y0, 414, 172, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x0, y0, 414, 172, 14);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌱 Seed Inventory — click a seed, then a bed', x0 + 12, y0 + 24);
  CROP_ORDER.forEach((id, slot) => {
    const crop = CROPS[id];
    const r = seedRowRect(slot);
    const selected = state.selectedCrop === id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#f3ead2';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2;
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.stroke();
    }
    ctx.fillStyle = crop.body;
    circle(ctx, r.x + 14, r.y + 19, 9);
    ctx.fillStyle = crop.leaf;
    circle(ctx, r.x + 14, r.y + 12, 4);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(crop.short, r.x + 28, r.y + 16);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.softInk;
    ctx.fillText(`${crop.days}d · sell ${crop.sellPrice}c`, r.x + 28, r.y + 31);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`×${state.seeds[id]}`, r.x + r.w - 44, r.y + 23);
    ctx.textAlign = 'center';
    const buy = seedBuyRect(slot);
    ctx.fillStyle = hoveredBuy === slot ? '#57b6e0' : PALETTE.water;
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('+', buy.x + buy.w / 2, buy.y + 20);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = PALETTE.softInk;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('Buy: +1 seed costs the price shown. Keys 1–6 pick a seed.', x0 + 12, y0 + 164);
}

/** Tool belt: plant, watering can, harvest basket, trowel — the can in hand. */
export function drawToolBelt(ctx, state, hoveredTool, time) {
  const x0 = 446;
  const y0 = 528;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x0, y0, 388, 172, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x0, y0, 388, 172, 14);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const inHand = state.tool === 'water'
    ? 'the watering can is in hand'
    : state.tool === 'harvest'
      ? 'the basket is in hand'
      : state.tool === 'trowel'
        ? 'the trowel is in hand'
        : 'seeds are in hand';
  ctx.fillText(`🧰 Tools — ${inHand}`, x0 + 12, y0 + 24);
  const tools = [
    { id: 'plant', key: 'Q', name: 'Plant', hint: 'seeds' },
    { id: 'water', key: 'W', name: 'Water', hint: 'the can' },
    { id: 'harvest', key: 'E', name: 'Harvest', hint: 'basket' },
    { id: 'trowel', key: 'T', name: 'Trowel', hint: 'weeds' },
  ];
  tools.forEach((tool, slot) => {
    const r = toolRect(slot);
    const selected = state.tool === tool.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#f3ead2';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.stroke();
    } else if (hoveredTool === slot) {
      ctx.strokeStyle = '#b09b6a';
      ctx.lineWidth = 2;
      roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.stroke();
    }
    if (tool.id === 'water') {
      drawWateringCan(ctx, r.x + r.w / 2, r.y + 34, 1.15, state.can / 6, selected ? -0.25 : 0);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${state.can}/6`, r.x + r.w / 2, r.y + 66);
    } else if (tool.id === 'plant') {
      ctx.font = '30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🌱', r.x + r.w / 2, r.y + 44);
    } else if (tool.id === 'harvest') {
      ctx.font = '30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🧺', r.x + r.w / 2, r.y + 44);
    } else {
      ctx.font = '30px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🪏', r.x + r.w / 2, r.y + 44);
    }
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(tool.name, r.x + r.w / 2, r.y + 74);
    ctx.fillStyle = PALETTE.softInk;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(`[${tool.key}] ${tool.hint}`, r.x + r.w / 2, r.y + 90);
  });
  ctx.fillStyle = PALETTE.softInk;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const toolHint = state.tool === 'water'
    ? 'Watering can in hand — click a bed to pour.'
    : state.tool === 'harvest'
      ? 'Basket in hand — click a ripe bed to harvest.'
      : state.tool === 'trowel'
        ? 'Trowel in hand — click a bed to pull weeds or till.'
        : 'Seeds in hand — click a bed to plant.';
  ctx.fillText(toolHint, x0 + 12, y0 + 164);
}

/** Harvest basket panel: what the season has yielded, and the End Day button. */
export function drawHarvestBasket(ctx, state) {
  const x0 = 850;
  const y0 = 528;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x0, y0, 414, 172, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x0, y0, 414, 172, 14);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🧺 Harvest Basket', x0 + 12, y0 + 24);
  ctx.fillStyle = PALETTE.softInk;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`Earned this season: ${state.earned} coins · Goal: ${300}`, x0 + 12, y0 + 46);
  CROP_ORDER.forEach((id, slot) => {
    const crop = CROPS[id];
    const col = slot % 3;
    const row = Math.floor(slot / 3);
    const x = x0 + 12 + col * 134;
    const y = y0 + 62 + row * 44;
    ctx.fillStyle = '#f3ead2';
    roundRect(ctx, x, y, 124, 36, 8);
    ctx.fill();
    ctx.fillStyle = crop.body;
    circle(ctx, x + 14, y + 18, 8);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.short, x + 26, y + 22);
    ctx.textAlign = 'right';
    ctx.fillText(`×${state.harvests[id]}`, x + 114, y + 22);
    ctx.textAlign = 'left';
  });
  const readyCount = state.beds.filter(bedReady).length;
  const readyNote = readyCount > 0 ? `✦ ${readyCount} bed${readyCount > 1 ? 's' : ''} ready!` : 'Nothing ripe yet — keep watering.';
  const festivalNote = isFestivalWeek(state.day) ? ' 🎪 Festival: pumpkins +50%!' : '';
  ctx.fillStyle = readyCount > 0 ? '#2e7d32' : PALETTE.softInk;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(`${readyNote}${festivalNote}`, x0 + 12, y0 + 164);
}

/** Message bar and the big End Day button. */
export function drawMessageBar(ctx, state, muted) {
  const y0 = 708;
  ctx.fillStyle = '#4c7a3d';
  roundRect(ctx, 16, y0, 1248, 84, 14);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.message, 32, y0 + 32);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#dcecc9';
  ctx.fillText('Click a bed to use the tool · 1–6 seeds · Q/W/E/T tools · R refill · Enter end day · P pause · H help · M mute', 32, y0 + 58);
  const b = endDayButtonRect();
  ctx.fillStyle = '#f2b705';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.stroke();
  ctx.fillStyle = '#3a2a00';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.day >= 28 ? '🎪 Festival!' : '🌙 End Day', b.x + b.w / 2, b.y + 30);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('[Enter]', b.x + b.w / 2, b.y + 52);
  const m = muteButtonRect();
  ctx.fillStyle = muted ? '#8a6242' : '#6b4a2f';
  roundRect(ctx, m.x, m.y, m.w, m.h, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(muted ? '🔇' : '🔊', m.x + m.w / 2, m.y + 38);
}
