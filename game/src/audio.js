// Small WebAudio river sounds, all synthesized: no files, no network.
// Everything is optional and silent until the first user gesture.

let context = null;
let muted = false;

export function ensureAudio() {
  if (context || typeof window === 'undefined') return context;
  const Factory = window.AudioContext || window.webkitAudioContext;
  if (!Factory) return null;
  context = new Factory();
  return context;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(frequency, seconds, type, gainValue, slideTo) {
  if (muted) return;
  const audio = ensureAudio();
  if (!audio) return;
  if (audio.state === 'suspended') audio.resume();
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  const start = audio.currentTime;
  oscillator.type = type || 'sine';
  oscillator.frequency.setValueAtTime(frequency, start);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  gain.gain.setValueAtTime(gainValue || 0.08, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.02);
}

function noiseBurst(seconds, filterFrequency, gainValue) {
  if (muted) return;
  const audio = ensureAudio();
  if (!audio) return;
  if (audio.state === 'suspended') audio.resume();
  const frames = Math.max(1, Math.floor(audio.sampleRate * seconds));
  const buffer = audio.createBuffer(1, frames, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < frames; index += 1) {
    data[index] = (Math.random() * 2 - 1) * (1 - index / frames);
  }
  const source = audio.createBufferSource();
  source.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFrequency;
  const gain = audio.createGain();
  gain.gain.value = gainValue;
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start();
}

export function playCast() {
  noiseBurst(0.28, 2400, 0.05);
  tone(620, 0.22, 'sine', 0.03, 240);
}

export function playSplash(big) {
  noiseBurst(big ? 0.5 : 0.25, big ? 900 : 1400, big ? 0.14 : 0.07);
}

export function playBite() {
  tone(880, 0.12, 'triangle', 0.09, 1320);
  setTimeout(() => tone(1180, 0.14, 'triangle', 0.08, 1560), 90);
}

export function playReelClick() {
  tone(1900, 0.03, 'square', 0.015);
}

export function playCaught() {
  playSplash(true);
  [523, 659, 784].forEach((note, index) => {
    setTimeout(() => tone(note, 0.18, 'triangle', 0.06), 120 + index * 110);
  });
}

export function playCoin() {
  tone(1046, 0.1, 'triangle', 0.07);
  setTimeout(() => tone(1568, 0.16, 'triangle', 0.07), 80);
}

export function playSnap() {
  noiseBurst(0.12, 3200, 0.12);
  tone(300, 0.25, 'sawtooth', 0.05, 90);
}

export function playDawnBirds() {
  const notes = [1560, 1860, 1560, 2090];
  notes.forEach((note, index) => {
    setTimeout(() => tone(note, 0.14, 'sine', 0.035, note * 1.18), index * 170);
  });
}
