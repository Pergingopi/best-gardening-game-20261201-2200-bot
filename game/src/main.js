// Sunpetal Hollow — bootstrap and the game loop.
// Owns the canvas, the clock and the wiring between state, input and render.
// In `?shot=` mode the clock freezes and one fixed frame is drawn, so a
// screenshot of the same shot is always the same image.

import { newGame, applyTool, endDay, buySeed, refillCan, TOOLS } from './state.js';
import { drawFrame, createParticles, spawnDroplets, spawnSparkles, spawnFloatText, updateParticles, STAGE_W, STAGE_H } from './render.js';
import { bedRect } from './beds.js';
import { handleKey, handleClick, hoverState, pointerToStage } from './input.js';
import { stateForShot, particlesForShot, mouseForShot, hoveredBedForShot } from './shots.js';
import {
  unlockAudio,
  isMuted,
  toggleMute,
  playPlant,
  playWater,
  playHarvest,
  playCoin,
  playError,
  playDay,
  playClick,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotId = params.get('shot');
const shotState = shotId ? stateForShot(shotId) : null;
const SHOT_MODE = shotState !== null;

/** The frozen clock screenshots use: every sway and pulse reads this. */
const FROZEN_TIME = 1200;

let state = shotState ?? newGame();
let particles = SHOT_MODE ? particlesForShot(shotId) : createParticles();
let reportOpen = false;

const ui = {
  hoveredBed: SHOT_MODE ? hoveredBedForShot(shotId) : -1,
  hoveredPond: false,
  hoveredBuy: -1,
  hoveredTool: -1,
  mouseX: 0,
  mouseY: 0,
  mouseInside: false,
  muted: false,
};

if (SHOT_MODE) {
  const mouse = mouseForShot(shotId);
  ui.mouseX = mouse.x;
  ui.mouseY = mouse.y;
  ui.mouseInside = mouse.inside;
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
  canvas.width = STAGE_W;
  canvas.height = STAGE_H;
  canvas.style.width = `${Math.floor(STAGE_W * scale)}px`;
  canvas.style.height = `${Math.floor(STAGE_H * scale)}px`;
}

function announce() {
  const ready = state.beds.filter((bed) => bed.crop !== null && bed.growth >= 1).length;
  statusLine.textContent = `Day ${state.day} of 28. ${state.coins} coins. ${ready} beds ready to harvest. ${state.message}`;
}

function bedCenter(index) {
  const r = bedRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

function soundFor(message) {
  if (/Planted/.test(message)) playPlant();
  else if (/Splish/.test(message)) playWater();
  else if (/Harvested/.test(message)) {
    playHarvest();
    playCoin();
  } else if (/Weed pulled|Tilled|Composted/.test(message)) playClick();
  else if (/empty|No |Need |Not ready|already|leave it/.test(message)) playError();
}

/** The actions input.js calls: every verb the player can do. */
const actions = {
  reportOpen: () => reportOpen,
  startGame() {
    unlockAudio();
    state.screen = 'play';
    state.message = 'Day 1. Plant a seed, then water it!';
    playDay();
    announce();
  },
  restartGame() {
    unlockAudio();
    state = newGame();
    particles = createParticles();
    reportOpen = false;
    state.screen = 'play';
    state.message = 'A new season begins. Plant something!';
    announce();
  },
  selectTool(tool) {
    unlockAudio();
    state.tool = tool;
    state.message = tool === TOOLS.water
      ? 'Watering can in hand — click a bed to pour.'
      : tool === TOOLS.harvest
        ? 'Basket in hand — click a ripe bed to harvest.'
        : tool === TOOLS.trowel
          ? 'Trowel in hand — pull weeds, till tired soil.'
          : 'Seeds in hand — click a bed to plant.';
    playClick();
    announce();
  },
  selectCrop(cropId) {
    state.selectedCrop = cropId;
    announce();
  },
  buySeed(cropId) {
    unlockAudio();
    state.message = buySeed(state, cropId);
    if (/Bought/.test(state.message)) playCoin();
    else playError();
    announce();
  },
  refillCan() {
    unlockAudio();
    state.message = refillCan(state);
    if (/refilled/.test(state.message)) playWater();
    else playError();
    announce();
  },
  useToolOnBed(index) {
    unlockAudio();
    const message = applyTool(state, index);
    const center = bedCenter(index);
    if (/Planted/.test(message)) spawnSparkles(particles, center.x, center.y - 20);
    if (/Splish/.test(message)) spawnDroplets(particles, center.x, center.y - 10);
    if (/Harvested/.test(message)) {
      spawnSparkles(particles, center.x, center.y - 20);
      const earned = message.match(/for (\d+) coins/);
      if (earned) spawnFloatText(particles, center.x, center.y - 60, `+${earned[1]} coins`, '#ffd94d');
    }
    soundFor(message);
    announce();
  },
  endDay() {
    unlockAudio();
    const report = endDay(state);
    if (!report) return;
    playDay();
    if (state.over) {
      reportOpen = false;
    } else {
      reportOpen = true;
    }
    announce();
  },
  dismissReport() {
    reportOpen = false;
    announce();
  },
  togglePause() {
    if (state.screen !== 'play') return;
    state.paused = !state.paused;
    state.message = state.paused ? 'Paused. Press P to keep gardening.' : 'Back to the garden.';
    playClick();
    announce();
  },
  toggleHelp() {
    state.helpOpen = !state.helpOpen;
    playClick();
  },
  toggleMute() {
    ui.muted = toggleMute();
    state.message = ui.muted ? 'Sounds off. Press M to hear the garden again.' : 'Sounds on.';
    announce();
  },
};

canvas.addEventListener('click', (event) => {
  const point = pointerToStage(canvas, event);
  handleClick(state, point, actions);
});

canvas.addEventListener('mousemove', (event) => {
  const point = pointerToStage(canvas, event);
  Object.assign(ui, hoverState(point));
});

canvas.addEventListener('mouseleave', () => {
  ui.mouseInside = false;
  ui.hoveredBed = -1;
});

window.addEventListener('keydown', (event) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
  handleKey(state, event.key, actions);
});

window.addEventListener('resize', fitCanvas);

/** One frame: advance particles, then draw everything. */
function drawFrameNow(time) {
  if (!SHOT_MODE) updateParticles(particles);
  drawFrame(ctx, state, ui, particles, time);
  if (!SHOT_MODE) requestAnimationFrame(drawFrameNow);
}

fitCanvas();
announce();
if (SHOT_MODE) {
  drawFrameNow(FROZEN_TIME);
  document.title = `Sunpetal Hollow — shot ${shotId}`;
} else {
  requestAnimationFrame(drawFrameNow);
}

/**
 * Debug handle for automated play-testing only: the same verbs a player uses,
 * exposed so a headless browser can plant, water, harvest and end days.
 * It changes no game rule and reads no network.
 */
window.__garden = {
  state: () => state,
  actions,
  ui: () => ui,
  bedCenter,
  version: 'sunpetal-hollow-1.0.0',
};
