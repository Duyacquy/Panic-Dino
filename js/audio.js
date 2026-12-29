'use strict';

/* Toàn bộ âm thanh được tổng hợp bằng WebAudio, không cần file ngoài. */
const Sfx = (() => {
  const LOUD = 1.2;
  let ac = null, master = null, noise = null;
  let muted = false;
  try { muted = localStorage.getItem('dino-muted') === '1'; } catch (e) { /* bỏ qua */ }

  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = muted ? 0 : LOUD;
    const squash = ac.createDynamicsCompressor(); // nhiều tiếng cùng lúc vẫn không vỡ
    squash.threshold.value = -14; squash.ratio.value = 6;
    master.connect(squash).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function tone({ f = 440, to = f, dur = 0.15, type = 'sine', vol = 0.2, delay = 0, vib = 0 }) {
    if (!ac || muted) return;
    const t = ac.currentTime + delay;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    if (vib) {
      const l = ac.createOscillator(), lg = ac.createGain();
      l.frequency.value = 26; lg.gain.value = vib;
      l.connect(lg).connect(o.frequency);
      l.start(t); l.stop(t + dur);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function hiss({ dur = 0.3, vol = 0.3, from = 800, to = 100, kind = 'lowpass', delay = 0 }) {
    if (!ac || muted) return;
    const t = ac.currentTime + delay;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; s.loop = true;
    f.type = kind;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(master);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  return {
    init,
    get muted() { return muted; },
    setMuted(v) {
      muted = v;
      if (master) master.gain.value = v ? 0 : LOUD;
      try { localStorage.setItem('dino-muted', v ? '1' : '0'); } catch (e) { /* bỏ qua */ }
    },
    grab() { tone({ f: 300, to: 520, dur: 0.09, type: 'triangle', vol: 0.18 }); },
    fling() { hiss({ dur: 0.28, vol: 0.6, from: 500, to: 3200, kind: 'bandpass' }); },
    slip() { tone({ f: 700, to: 180, dur: 0.25, type: 'square', vol: 0.07 }); },
    boom(near) {
      hiss({ dur: 0.55, vol: 0.3 + near * 0.25, from: 900, to: 60 });
      tone({ f: 120, to: 34, dur: 0.45, vol: 0.4 });
    },
    smash(n) {
      hiss({ dur: 0.35, vol: 0.32, from: 2600, to: 200 });
      [0, 4, 7, 12].forEach((s, i) => tone({
        f: 520 * Math.pow(2, (s + Math.min(n, 5) * 2) / 12), dur: 0.16, type: 'triangle', vol: 0.15, delay: i * 0.05,
      }));
    },
    away() { tone({ f: 1500, to: 2300, dur: 0.18, vol: 0.06 }); },
    squeak(tier) {
      const b = [620, 760, 940, 1150][tier];
      tone({ f: b, to: b * 1.45, dur: 0.1 + tier * 0.09, type: 'triangle', vol: 0.15, vib: tier * 30 });
      if (tier > 1) tone({ f: b * 1.4, to: b * 0.9, dur: 0.24, type: 'triangle', vol: 0.12, delay: 0.14, vib: 70 });
    },
    giggle() {
      [0, 1, 2].forEach((i) => tone({ f: 820 + i * 90, to: 1050 + i * 90, dur: 0.07, type: 'triangle', vol: 0.12, delay: i * 0.09 }));
    },
    phew() { hiss({ dur: 0.4, vol: 0.2, from: 1800, to: 500, kind: 'bandpass' }); },
    sizzle() { hiss({ dur: 0.9, vol: 0.28, from: 6000, to: 1800, kind: 'highpass' }); },
    trip() { tone({ f: 240, to: 90, dur: 0.16, type: 'square', vol: 0.1 }); },
    hit() {
      tone({ f: 900, to: 140, dur: 0.5, type: 'sawtooth', vol: 0.12, vib: 60 });
      hiss({ dur: 0.7, vol: 0.45, from: 1200, to: 50 });
    },
    win() {
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone({ f, dur: 0.24, type: 'triangle', vol: 0.18, delay: i * 0.12 }));
    },
    lose() {
      [494, 466, 440, 392].forEach((f, i) => tone({ f, to: f * 0.96, dur: 0.34, type: 'triangle', vol: 0.16, delay: i * 0.28, vib: 8 }));
    },
    // ---- intro
    swish() { hiss({ dur: 0.2, vol: 0.4, from: 900, to: 3800, kind: 'bandpass' }); },
    notes(list, gap = 0.16, vol = 0.12) { list.forEach((f, i) => tone({ f, dur: 0.5, type: 'triangle', vol, delay: i * gap })); },
    tick() { tone({ f: 260, to: 200, dur: 0.05, type: 'square', vol: 0.06 }); },
    crack(n) { hiss({ dur: 0.07 + n * 0.05, vol: 0.25 + n * 0.12, from: 5200, to: 900, kind: 'highpass' }); tone({ f: 180 + n * 40, to: 70, dur: 0.08, type: 'square', vol: 0.09 }); },
    pop() { tone({ f: 260, to: 1150, dur: 0.13, type: 'triangle', vol: 0.3 }); hiss({ dur: 0.12, vol: 0.2, from: 3000, to: 900 }); },
    roar(dur) { hiss({ dur, vol: 1.1, from: 220, to: 1500 }); tone({ f: 52, to: 120, dur, type: 'sawtooth', vol: 0.12 }); },
    scream() { tone({ f: 900, to: 1500, dur: 0.95, type: 'triangle', vol: 0.24, vib: 110 }); tone({ f: 1350, to: 1900, dur: 0.95, type: 'triangle', vol: 0.1, vib: 130 }); },
    clonk() { tone({ f: 330, to: 110, dur: 0.12, type: 'square', vol: 0.16 }); hiss({ dur: 0.08, vol: 0.25, from: 1800, to: 300 }); },
    catch() { hiss({ dur: 0.2, vol: 0.5, from: 1600, to: 90 }); tone({ f: 150, to: 60, dur: 0.22, vol: 0.45 }); [523, 659, 784, 1047].forEach((f, i) => tone({ f, dur: 0.9, type: 'triangle', vol: 0.13, delay: 0.12 + i * 0.05 })); },
    star(i) { tone({ f: 660 * Math.pow(1.26, i), dur: 0.3, type: 'triangle', vol: 0.18 }); },
  };
})();
