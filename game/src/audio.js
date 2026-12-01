// Tiny WebAudio synth effects — no audio files. Everything is an oscillator
// or filtered noise burst, created lazily on the first user gesture so the
// AudioContext is never started before the player interacts.
export function createSfx() {
  let ctx = null;
  let muted = false;

  function ac() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ac(); if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.12, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g).connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  }

  function noise(dur, vol, freq) {
    if (muted) return;
    const c = ac(); if (!c) return;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = freq || 1200;
    const g = c.createGain();
    g.gain.value = vol || 0.1;
    src.connect(f).connect(g).connect(c.destination);
    src.start();
  }

  return {
    plant() { tone(420, 0.12, 'triangle', 0.14, 640); noise(0.08, 0.05, 900); },
    water() { noise(0.35, 0.12, 2400); tone(900, 0.25, 'sine', 0.05, 500); },
    harvest() { tone(660, 0.1, 'triangle', 0.14); setTimeout(() => tone(880, 0.14, 'triangle', 0.14), 70); },
    coin() { tone(988, 0.09, 'sine', 0.12); setTimeout(() => tone(1319, 0.16, 'sine', 0.12), 80); },
    weed() { tone(300, 0.1, 'square', 0.06, 160); },
    level() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.13), i * 90)); },
    order() { tone(784, 0.12, 'triangle', 0.12); setTimeout(() => tone(1047, 0.2, 'triangle', 0.12), 100); },
    rain() { noise(0.5, 0.05, 1800); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
  };
}
