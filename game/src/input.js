// Sunpetal Hollow — mouse and keyboard input.
// The canvas is a fixed 1280x800 stage scaled to the window, so every pointer
// position is mapped back into stage coordinates before hit-testing.

import { CROP_ORDER } from './crops.js';
import { TOOLS } from './state.js';
import { STAGE_W, STAGE_H } from './render.js';
import { bedRect, pondRect, refillButtonRect } from './beds.js';
import {
  seedRowRect,
  seedBuyRect,
  toolRect,
  endDayButtonRect,
  muteButtonRect,
  startButtonRect,
  playAgainButtonRect,
} from './hud.js';

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

/** Map a pointer event on the canvas element into 1280x800 stage coordinates. */
export function pointerToStage(canvas, event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * STAGE_W,
    y: ((event.clientY - box.top) / box.height) * STAGE_H,
  };
}

/** Which bed (0..7) the stage point is over, or -1. */
export function bedAt(point) {
  for (let i = 0; i < 8; i++) {
    if (inside(point, bedRect(i))) return i;
  }
  return -1;
}

/** Which seed slot (0..5) the stage point is over, or -1. */
export function seedSlotAt(point) {
  for (let i = 0; i < CROP_ORDER.length; i++) {
    if (inside(point, seedRowRect(i))) return i;
  }
  return -1;
}

/** Which buy button (0..5) the stage point is over, or -1. */
export function buyButtonAt(point) {
  for (let i = 0; i < CROP_ORDER.length; i++) {
    if (inside(point, seedBuyRect(i))) return i;
  }
  return -1;
}

/** Which tool slot (0..3) the stage point is over, or -1. */
export function toolSlotAt(point) {
  for (let i = 0; i < 4; i++) {
    if (inside(point, toolRect(i))) return i;
  }
  return -1;
}

const TOOL_KEYS = { q: TOOLS.plant, w: TOOLS.water, e: TOOLS.harvest, t: TOOLS.trowel };

/**
 * Handle one key press. `actions` is the set of game operations main.js owns:
 * startGame, selectTool, selectCrop, buySeed, refillCan, endDay, togglePause,
 * toggleHelp, toggleMute, restartGame, dismissReport, playSound.
 * Returns true when the key did something.
 */
export function handleKey(state, key, actions) {
  const lower = key.toLowerCase();
  if (state.screen === 'title') {
    if (lower === 'enter' || lower === ' ') {
      actions.startGame();
      return true;
    }
    return false;
  }
  if (state.screen === 'results') {
    if (lower === 'r' || lower === 'enter' || lower === ' ') {
      actions.restartGame();
      return true;
    }
    return false;
  }
  if (actions.reportOpen()) {
    if (lower === 'enter' || lower === ' ' || lower === 'escape') {
      actions.dismissReport();
      return true;
    }
    return false;
  }
  if (lower === 'p') {
    actions.togglePause();
    return true;
  }
  if (lower === 'h') {
    actions.toggleHelp();
    return true;
  }
  if (lower === 'm') {
    actions.toggleMute();
    return true;
  }
  if (state.helpOpen) {
    if (lower === 'escape') {
      actions.toggleHelp();
      return true;
    }
    return false;
  }
  if (state.paused) return false;
  if (lower === 'enter') {
    actions.endDay();
    return true;
  }
  if (lower === 'r') {
    actions.refillCan();
    return true;
  }
  if (TOOL_KEYS[lower]) {
    actions.selectTool(TOOL_KEYS[lower]);
    return true;
  }
  const digit = Number.parseInt(lower, 10);
  if (digit >= 1 && digit <= CROP_ORDER.length) {
    actions.selectCrop(CROP_ORDER[digit - 1]);
    return true;
  }
  return false;
}

/**
 * Handle one click at a stage point. Returns a short note of what happened,
 * for the message bar; the actions object is the same set handleKey uses.
 */
export function handleClick(state, point, actions) {
  if (state.screen === 'title') {
    if (inside(point, startButtonRect())) {
      actions.startGame();
      return 'Welcome to the garden!';
    }
    return '';
  }
  if (state.screen === 'results') {
    if (inside(point, playAgainButtonRect())) {
      actions.restartGame();
      return 'A new season begins!';
    }
    return '';
  }
  if (actions.reportOpen()) {
    actions.dismissReport();
    return '';
  }
  if (state.helpOpen) {
    actions.toggleHelp();
    return '';
  }
  if (state.paused) {
    actions.togglePause();
    return 'Back to the garden.';
  }
  if (inside(point, muteButtonRect())) {
    actions.toggleMute();
    return '';
  }
  if (inside(point, endDayButtonRect())) {
    actions.endDay();
    return '';
  }
  if (inside(point, refillButtonRect()) || inside(point, pondRect())) {
    actions.refillCan();
    return '';
  }
  const buy = buyButtonAt(point);
  if (buy >= 0) {
    actions.buySeed(CROP_ORDER[buy]);
    return '';
  }
  const seed = seedSlotAt(point);
  if (seed >= 0) {
    actions.selectCrop(CROP_ORDER[seed]);
    actions.selectTool(TOOLS.plant);
    return '';
  }
  const tool = toolSlotAt(point);
  if (tool >= 0) {
    actions.selectTool(['plant', 'water', 'harvest', 'trowel'][tool]);
    return '';
  }
  const bed = bedAt(point);
  if (bed >= 0) {
    actions.useToolOnBed(bed);
    return '';
  }
  return '';
}

/** Refresh the hover state (bed, pond, buy button, tool) from a stage point. */
export function hoverState(point) {
  return {
    hoveredBed: bedAt(point),
    hoveredPond: inside(point, pondRect()) || inside(point, refillButtonRect()),
    hoveredBuy: buyButtonAt(point),
    hoveredTool: toolSlotAt(point),
    mouseX: point.x,
    mouseY: point.y,
    mouseInside: true,
  };
}
