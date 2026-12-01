// Sunpetal Hollow — tiny synthesized sounds (WebAudio, no audio files).
// Every sound is an oscillator blip built at play time; nothing loads over the network.

let audioContext = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensureContext() {
  if (typeof window === 'undefined') return null;
  if (!audioContext) {
    const AudioCtor = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioCtor) return null;
    audioContext = new AudioCtor();
  }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

/** Unlock audio on the first user gesture; safe to call from any handler. */
export function unlockAudio() {
  ensureContext();
}

function tone(freq, startAt, length, kind, loudness) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = kind;
  osc.frequency.value = freq;
  const now = ctx.currentTime + startAt;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(loudness, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + length + 0.05);
}

export function playPlant() {
  tone(420, 0, 0.12, 'sine', 0.12);
  tone(640, 0.07, 0.14, 'sine', 0.1);
}

export function playWater() {
  tone(880, 0, 0.1, 'sine', 0.07);
  tone(660, 0.09, 0.12, 'sine', 0.07);
  tone(520, 0.18, 0.16, 'sine', 0.07);
}

export function playHarvest() {
  tone(523, 0, 0.12, 'triangle', 0.12);
  tone(659, 0.09, 0.12, 'triangle', 0.12);
  tone(784, 0.18, 0.2, 'triangle', 0.12);
}

export function playCoin() {
  tone(988, 0, 0.1, 'square', 0.05);
  tone(1319, 0.08, 0.16, 'square', 0.05);
}

export function playError() {
  tone(160, 0, 0.18, 'sawtooth', 0.06);
}

export function playDay() {
  tone(392, 0, 0.14, 'sine', 0.1);
  tone(523, 0.12, 0.14, 'sine', 0.1);
  tone(659, 0.24, 0.22, 'sine', 0.1);
}

export function playClick() {
  tone(700, 0, 0.06, 'sine', 0.06);
}
