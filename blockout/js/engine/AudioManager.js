// Tiny WebAudio synth: no audio files needed.
import { S } from './gamestate.js?v=1.4';
let AC = null, master = null;

export function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume?.(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); master = AC.createGain(); master.connect(AC.destination); vol(); } catch {}
}
export function vol() { if (master) master.gain.value = S.cfg.vol / 100; }

export function tone(f, dur, type = 'square', v = .15, to) {
  if (!AC) return;
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, AC.currentTime);
  if (to) o.frequency.exponentialRampToValueAtTime(to, AC.currentTime + dur);
  g.gain.setValueAtTime(v, AC.currentTime); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + dur);
  o.connect(g); g.connect(master); o.start(); o.stop(AC.currentTime + dur);
}
export function noise(dur, fc, v = .3) {
  if (!AC) return;
  const n = AC.sampleRate * dur | 0, buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  f.frequency.value = fc; g.gain.value = v; s.buffer = buf; s.connect(f); f.connect(g); g.connect(master); s.start();
}
export function gunSnd(w, far) {
  const [d, f] = w.snd; noise(d, f, far ? .08 : .35); if (!far) tone(120, d, 'sawtooth', .12, 50);
}
