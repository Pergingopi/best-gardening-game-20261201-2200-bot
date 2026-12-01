// Sunpetal Hollow — shared canvas primitives.
// The game's own palette and the two shapes every panel and plant is built
// from. beds.js, hud.js and render.js all draw through this module, so the
// look of the game lives in exactly one place.

export const PALETTE = {
  grass: '#7fb069',
  grassDark: '#63964f',
  soil: '#6b4a2f',
  soilDark: '#54371f',
  soilLight: '#8a6242',
  panel: '#fff8e7',
  panelEdge: '#d9c39a',
  ink: '#2e2a1e',
  softInk: '#6b5d43',
  gold: '#f2b705',
  water: '#3fa7d6',
  red: '#d94f4f',
};

/** Trace a rounded-rectangle path without filling or stroking it. */
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Fill a circle at (x, y) with the current fill style. */
export function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** One leaf, `len` long, tilted `angle` from vertical, rooted at (x, y). */
export function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
