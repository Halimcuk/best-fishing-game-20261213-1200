// Small WebAudio sounds, all synthesised: the cast whoosh, the bite plip, splashes while a
// fish runs, the warung till. No audio files, nothing loads. M mutes.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(g).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  function noise(dur, gain, filterFreq) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start();
  }

  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    unlock() { ensure(); },
    castWhoosh() { noise(0.35, 0.12, 900); },
    splash(big) { noise(big ? 0.5 : 0.25, big ? 0.22 : 0.1, 600); },
    bitePlip() { tone(880, 0.12, 'sine', 0.16, 1320); },
    hookSet() { tone(220, 0.15, 'triangle', 0.2, 440); },
    lineCreak(tension) { tone(90 + tension * 1.6, 0.08, 'sawtooth', 0.03); },
    catchChime() { tone(660, 0.18, 'sine', 0.16); setTimeout(() => tone(990, 0.28, 'sine', 0.16), 120); },
    till() { tone(1560, 0.1, 'square', 0.05); setTimeout(() => tone(2090, 0.16, 'square', 0.05), 90); },
    snap() { noise(0.12, 0.25, 2400); },
  };
}
