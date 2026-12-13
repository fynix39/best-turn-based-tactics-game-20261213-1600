// WebAudio SFX, all synthesized: lamp chimes, cannon thumps, tide bells.
let ctx = null, muted = false;
export function toggleMute() { muted = !muted; return muted; }
function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
  if (muted) return;
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
    g.gain.setValueAtTime(gain, a.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  } catch { /* audio is decoration, never a crash */ }
}
export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.06),
  move: () => tone(330, 0.09, 'triangle', 0.05, 120),
  hit: () => { tone(160, 0.16, 'square', 0.10, -90); tone(90, 0.2, 'sine', 0.14, -40); },
  miss: () => tone(880, 0.12, 'sine', 0.05, -420),
  heal: () => { tone(523, 0.14, 'sine', 0.07); setTimeout(() => tone(784, 0.18, 'sine', 0.07), 90); },
  boom: () => tone(70, 0.4, 'sawtooth', 0.16, -35),
  tide: () => { tone(392, 0.3, 'sine', 0.08); setTimeout(() => tone(294, 0.4, 'sine', 0.08), 160); },
  turn: () => tone(494, 0.1, 'triangle', 0.06),
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.09), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.09), i * 160)),
};
