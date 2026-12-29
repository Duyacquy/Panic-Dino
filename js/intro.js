'use strict';

/* Intro truyện tranh chuyển động: 7 khung trên một trang giấy, máy quay lia từ khung
   này sang khung kia. Mọi thứ đều là hàm của (khung i, giây t) nên bấm qua khung nào
   cũng được. Khung cuối chính là cảnh trong game, phóng đầy màn hình rồi chơi luôn. */
const Intro = (() => {
  const INK = '#1d1024', PAPER = '#f8edda';
  const SFX_FONT = 'Impact, "Arial Black", "Segoe UI", system-ui, sans-serif';
  const DUR = [2.7, 2.0, 2.4, 1.9, 2.2, 3.7, 4.2];
  const PAN = 0.5; // giây máy quay lia sang khung mới

  let i = 0, t = 0, panels = [], art = [], paper = null, done = null, fired = 0;
  const hero = new Dino(0);
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Hàm phụ ---------- */
  const k01 = (a, b, x) => clamp((x - a) / (b - a), 0, 1);
  const ease = (x) => x * x * (3 - 2 * x);
  const outBack = (x) => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2);
  const jit = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5; return (s - Math.floor(s)) * 2 - 1; };
  const boil = (time, n) => jit(Math.floor(time * 12) + n * 31); // rung kiểu vẽ tay, 12 hình/giây

  function poly(c, p) {
    c.beginPath();
    c.moveTo(p.x + p.l, p.y); c.lineTo(p.x + p.w + p.r, p.y);
    c.lineTo(p.x + p.w - p.r, p.y + p.h); c.lineTo(p.x - p.l, p.y + p.h); c.closePath();
  }

  function halftone(c, w, h, color, size, step = 13) {
    c.fillStyle = color; c.beginPath();
    for (let y = 0, row = 0; y < h + step; y += step * 0.86, row++) {
      for (let x = row % 2 ? step / 2 : 0; x < w + step; x += step) {
        const r = clamp(size(x / w, y / h), 0, 1) * step * 0.6;
        if (r > 0.5) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }
      }
    }
    c.fill();
  }

  function rays(c, x, y, R, n, color, spin = 0) {
    c.fillStyle = color; c.beginPath();
    for (let k = 0; k < n; k++) { const a = spin + (k / n) * TAU; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); c.lineTo(x + Math.cos(a + Math.PI / n) * R, y + Math.sin(a + Math.PI / n) * R); }
    c.fill();
  }

  /* vệt tốc độ chụm về một điểm */
  function rush(c, x, y, R, inner, n, color, time) {
    c.fillStyle = color; c.beginPath();
    const f = Math.floor(time * 14);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + jit(k + f * 7) * 0.06, r = inner * (1 + 0.5 * Math.abs(jit(k * 3 + f))), d = 0.008 + 0.017 * Math.abs(jit(k * 5 + f));
      c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.lineTo(x + Math.cos(a - d) * R, y + Math.sin(a - d) * R); c.lineTo(x + Math.cos(a + d) * R, y + Math.sin(a + d) * R);
    }
    c.fill();
  }

  function spiky(c, w, h, n, depth, seed = 0) {
    c.beginPath();
    for (let k = 0; k < n * 2; k++) { const a = (k / (n * 2)) * TAU - Math.PI / 2, q = k % 2 ? 1 - depth : 1 + jit(k + seed) * 0.1; c.lineTo(Math.cos(a) * w * q, Math.sin(a) * h * q); }
    c.closePath();
  }

  /* Chữ tượng thanh: từng chữ cái xô lệch, viền mực, đổ khối */
  function sfx(c, str, x, y, size, time, { rot = -0.08, fill = ['#fff27a', '#ff9a2e'], maxW = 1e9, arc = 0.16, burst = null, seed = 0 } = {}) {
    if (time <= 0) return;
    c.save();
    c.font = `${size}px ${SFX_FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const ws = [...str].map((ch) => c.measureText(ch).width + size * 0.05), W = ws.reduce((a, b) => a + b, 0);
    const pop = still ? 1 : lerp(1.9, 1, outBack(k01(0, 0.2, time))), s = pop * Math.min(1, maxW / W);
    c.translate(x + (still ? 0 : boil(time, 1) * 1.6), y + (still ? 0 : boil(time, 2) * 1.6)); c.rotate(rot); c.scale(s, s);
    c.globalAlpha = k01(0, 0.06, time);
    if (burst) { spiky(c, W * 0.72, size * 1.2, 15, 0.27, seed); c.strokeStyle = INK; c.lineWidth = 9; c.stroke(); c.fillStyle = burst; c.fill(); }
    const each = (fn) => {
      let px = -W / 2;
      [...str].forEach((ch, n) => {
        const u = str.length > 1 ? n / (str.length - 1) : 0.5; c.save();
        c.translate(px + ws[n] / 2, -Math.sin(u * Math.PI) * size * arc + jit(n + seed) * size * 0.06); c.rotate((u - 0.5) * arc * 1.4 + jit(n * 3 + seed) * 0.07);
        const q = 1 + jit(n * 7 + seed) * 0.1; c.scale(q, q); fn(ch); c.restore(); px += ws[n];
      });
    };
    const g = c.createLinearGradient(0, -size * 0.5, 0, size * 0.5); g.addColorStop(0.1, fill[0]); g.addColorStop(0.9, fill[1]);
    c.strokeStyle = INK;
    each((ch) => { c.lineWidth = size * 0.17; c.strokeText(ch, size * 0.055, size * 0.075); });
    each((ch) => { c.lineWidth = size * 0.15; c.strokeText(ch, 0, 0); });
    each((ch) => { c.fillStyle = g; c.fillText(ch, 0, 0); });
    c.restore();
  }

  function wrap(c, str, maxW) {
    const out = []; let line = '';
    for (const w of str.split(' ')) { const next = line ? `${line} ${w}` : w; if (line && c.measureText(next).width > maxW) { out.push(line); line = w; } else line = next; }
    return out.concat(line);
  }

  /* Hộp lời dẫn màu vàng. (x, y) là góc neo, ax/ay = 0 trái/trên, 1 phải/dưới */
  function caption(c, str, x, y, size, time, { ax = 0, ay = 0, maxW = 600 } = {}) {
    if (time <= 0) return;
    c.save(); c.font = `italic 800 ${size}px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle';
    const L = wrap(c, str.toUpperCase(), maxW), lh = size * 1.22, w = Math.max(...L.map((s) => c.measureText(s).width)) + size * 1.3, h = L.length * lh + size * 0.75;
    c.translate(x - ax * w, y - ay * h + (still ? 0 : (1 - outBack(k01(0, 0.26, time))) * (ay ? 40 : -40))); c.globalAlpha = k01(0, 0.12, time);
    c.fillStyle = INK; c.fillRect(size * 0.2, size * 0.24, w, h);
    c.fillStyle = '#ffe27a'; c.fillRect(0, 0, w, h); c.strokeStyle = INK; c.lineWidth = size * 0.17; c.lineJoin = 'miter'; c.strokeRect(0, 0, w, h);
    c.fillStyle = INK; L.forEach((s, n) => c.fillText(s, size * 0.6, size * 0.4 + lh * (n + 0.5))); c.restore();
  }

  /* Bong bóng thoại, đuôi chỉ về (tx, ty) */
  function bubble(c, str, x, y, size, time, { tx = x, ty = y + 60, shout = false, maxW = 420 } = {}) {
    if (time <= 0) return;
    c.save(); c.font = `${shout ? 'italic 900' : '800'} ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const L = wrap(c, str, maxW), lh = size * 1.15, w = Math.max(...L.map((s) => c.measureText(s).width)) / 2 + size * (shout ? 1.25 : 0.95), h = (L.length * lh) / 2 + size * (shout ? 1 : 0.62);
    const s = still ? 1 : outBack(k01(0, 0.22, time)); c.translate(x, y); c.scale(s, s);
    if (shout && !still) c.translate(boil(time, 5) * 3, boil(time, 6) * 3);
    const a = Math.atan2(ty - y, tx - x), d = Math.hypot(tx - x, ty - y), b = size * 0.42;
    const shape = () => { if (shout) spiky(c, w, h, 17, 0.17, 3); else { c.beginPath(); c.ellipse(0, 0, w, h, 0, 0, TAU); } };
    const tail = () => { c.beginPath(); c.moveTo(-Math.sin(a) * b, Math.cos(a) * b); c.lineTo(Math.cos(a) * d, Math.sin(a) * d); c.lineTo(Math.sin(a) * b, -Math.cos(a) * b); c.closePath(); };
    c.strokeStyle = INK; c.lineWidth = size * 0.3; tail(); c.stroke(); shape(); c.stroke();
    c.fillStyle = '#fffdf6'; tail(); c.fill(); shape(); c.fill();
    c.fillStyle = shout ? '#c8202f' : INK; L.forEach((q, n) => c.fillText(q, 0, lh * (n - (L.length - 1) / 2) + size * 0.04)); c.restore();
  }

  /* ---------- Quả trứng. Gốc toạ độ ở tâm trứng, đáy tại y = 50 ---------- */
  const EGG = new Path2D('M0-58C28-58 45-18 45 10C45 36 25 50 0 50C-25 50-45 36-45 10C-45-18-28-58 0-58Z');
  const SEAM = [[-46, -3], [-33, 5], [-21, -8], [-8, 6], [6, -7], [19, 5], [32, -8], [46, -2]];
  const SPOTS = [[-20, -30, 7, 6], [10, -42, 6, 5], [24, -18, 5, 4.4], [-29, 19, 6, 5], [3, 25, 9, 7], [28, 25, 6, 5]];

  function eggPart(c, part) {
    c.save(); c.lineJoin = c.lineCap = 'round';
    if (part !== 'all') {
      const Y = part === 'low' ? 80 : -90; c.beginPath(); c.moveTo(-70, SEAM[0][1]); SEAM.forEach(([x, y]) => c.lineTo(x, y)); c.lineTo(70, SEAM[7][1]); c.lineTo(70, Y); c.lineTo(-70, Y); c.closePath(); c.clip();
    }
    c.strokeStyle = SKIN.line; c.lineWidth = 7.5; c.stroke(EGG); c.fillStyle = SKIN.shell; c.fill(EGG);
    c.save(); c.clip(EGG);
    c.fillStyle = 'rgba(214,150,130,.35)'; c.beginPath(); c.rect(-60, -70, 120, 140); c.ellipse(-9, -10, 45, 55, 0, 0, TAU, true); c.fill();
    c.fillStyle = SKIN.spot; SPOTS.forEach(([x, y, a, b]) => { ellipse(c, x, y, a, b); c.fill(); }); c.restore(); c.restore();
    if (part !== 'all') { c.save(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = SKIN.line; c.lineWidth = 3.8; c.beginPath(); SEAM.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); c.restore(); }
  }

  function cracks(c, k) {
    if (k <= 0) return;
    c.save(); c.clip(EGG); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = SKIN.line; c.lineWidth = 3.4;
    const mid = 3.5, reach = k * 4.2; c.beginPath(); let on = false;
    SEAM.forEach(([x, y], n) => { if (Math.abs(n - mid) <= reach) { on ? c.lineTo(x, y) : c.moveTo(x, y); on = true; } }); c.stroke();
    c.lineWidth = 2.4;
    if (k > 0.3) { c.beginPath(); c.moveTo(6, -7); c.lineTo(11, -20); c.lineTo(5, -29); c.stroke(); }
    if (k > 0.6) { c.beginPath(); c.moveTo(-8, 6); c.lineTo(-14, 17); c.lineTo(-7, 27); c.moveTo(-21, -8); c.lineTo(-25, -21); c.stroke(); }
    if (k > 0.85) { c.beginPath(); c.moveTo(19, 5); c.lineTo(25, 15); c.lineTo(20, 25); c.moveTo(32, -8); c.lineTo(33, -24); c.stroke(); }
    c.restore();
  }

  /* Nhóc ngồi trong nửa vỏ dưới. rise: nhô lên bao nhiêu */
  function hatchling(c, mood, f, time, { rise = 0, look = { x: 0, y: 0 }, blink = false, shell = 0, shellY = 0, grip = false } = {}) {
    ellipse(c, 0, -3, 43, 10); c.fillStyle = '#c99a86'; c.strokeStyle = SKIN.line; c.lineWidth = 7; c.stroke(); c.fill();
    ellipse(c, 0, 8 - rise, 23, 26); c.strokeStyle = SKIN.line; c.lineWidth = 6.4; c.stroke(); c.fillStyle = SKIN.body; c.fill();
    ellipse(c, f * 7, 12 - rise, 15, 20); c.fillStyle = SKIN.belly; c.fill();
    c.save(); c.translate(f * 5, -38 - rise); drawHead(c, SKIN, f, mood, { t: time, look, blink, shell, shellY }); c.restore();
    if (!grip) { c.save(); c.translate(0, 27 - rise); drawArms(c, SKIN, f, mood.arms, time, 0, 0, mood.arms !== 'walk' && mood.arms !== 'limp'); c.restore(); }
    eggPart(c, 'low');
    if (grip) for (const s of [-1, 1]) { ellipse(c, s * 23, -4, 7.5, 6.5); c.strokeStyle = SKIN.line; c.lineWidth = 6; c.stroke(); c.fillStyle = SKIN.body; c.fill(); }
  }

  /* Trứng đóng nắp, hé khe nhìn ra */
  function peeking(c, time, gap, look) {
    ellipse(c, 0, -2 - gap * 0.5, 42, 9 + gap * 0.5); c.fillStyle = '#24142e'; c.fill();
    if (gap > 3) {
      const shut = time % 1.7 > 1.58;
      for (const s of [-1, 1]) {
        const y = -1 - gap * 0.5;
        if (shut) { c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(s * 13 - 6, y); c.lineTo(s * 13 + 6, y); c.stroke(); continue; }
        ellipse(c, s * 13, y, 9.5, 10.5); c.fillStyle = '#fff'; c.fill(); ellipse(c, s * 13 + look.x * 3.4, y + look.y * 3.6, 3.6, 4); c.fillStyle = INK; c.fill();
      }
    }
    eggPart(c, 'low');
    c.save(); c.translate(0, -gap); c.rotate(Math.sin(time * 31) * 0.012 * gap / 14); eggPart(c, 'top'); c.restore();
  }

  function shade(c, w = 46, a = 0.28) { ellipse(c, 0, 51, w, 8); c.fillStyle = `rgba(30,10,34,${a})`; c.fill(); }

  function nest(c, front) {
    c.lineCap = 'round';
    for (const [lw, col] of [[8, SKIN.line], [4.4, '#d9a552']]) {
      c.strokeStyle = col; c.lineWidth = lw;
      for (let n = 0; n < 15; n++) { const u = n / 14 - 0.5, y = (front ? 47 : 37) + jit(n) * 4; c.beginPath(); c.moveTo(u * 108 - 13, y + 5 + jit(n + 9) * 4); c.quadraticCurveTo(u * 108, y - 4 + Math.abs(u) * -14, u * 108 + 15, y + 3 + jit(n + 4) * 5 - Math.abs(u) * 9); c.stroke(); }
    }
  }

  const rockBig = paintRock(19, 720);
  const rock = (x, y, r, vx, vy, extra = {}) => ({ x, y, r, vx, vy, rot: 0, img: rockBig, held: null, thrown: false, holdT: 0, seed: 3, ...extra });

  /* ---------- 7 khung tranh: bg vẽ một lần, draw nằm trong khung, over tràn ra ngoài khung ---------- */
  const unit = (w, h, dw = 430, dh = 330) => Math.min(w / dw, h / dh);

  const SCENES = [
    { // 1. Buổi sáng yên bình
      bg(c, w, h, q) { c.drawImage(flatScene('valley', 'morning', w, h, h * 0.8, q).flat, 0, 0, w, h); halftone(c, w, h * 0.55, 'rgba(255,255,255,.2)', (u, v) => 0.75 - v); },
      draw(c, w, h, t) {
        const s = unit(w, h, 520, 300); c.save(); c.translate(w * 0.5, h * 0.8 - 48 * s * 1.15); c.scale(s * 1.15, s * 1.15);
        const wob = Math.max(0, Math.sin((t - 1.1) * 5.2)) > 0 && t > 1.1 ? Math.sin((t - 1.1) * 27) * 0.11 : 0;
        shade(c, 62); nest(c, false); c.save(); c.translate(0, 50); c.rotate(wob); c.translate(0, -50); eggPart(c, 'all'); c.restore(); nest(c, true);
        if (wob) { c.strokeStyle = SKIN.line; c.lineWidth = 3.6; for (const d of [-1, 1]) for (const r of [60, 70]) { c.beginPath(); c.arc(0, -8, r, d > 0 ? -0.5 : Math.PI - 0.32, d > 0 ? 0.32 : Math.PI + 0.5); c.stroke(); } }
        c.restore();
      },
      over(c, w, h, t) {
        const s = clamp(unit(w, h, 760, 420), 0.8, 1.3);
        caption(c, '66 million years ago…', 18 * s, 18 * s, 25 * s, t - 0.25, { maxW: w * 0.8 });
        caption(c, 'The very last egg.', w - 18 * s, h - 16 * s, 25 * s, t - 1.15, { ax: 1, ay: 1, maxW: w * 0.8 });
      },
    },
    { // 2. Vỏ nứt
      bg(c, w, h) { c.fillStyle = '#ffce3d'; c.fillRect(0, 0, w, h); rays(c, w / 2, h * 0.55, w + h, 14, '#ffbd26', 0.1); halftone(c, w, h, '#ff8f33', (u, v) => Math.hypot(u - 0.5, (v - 0.55) * 0.9) * 1.5 - 0.3); },
      draw(c, w, h, t) {
        const s = unit(w, h, 200, 215) * 1.12, hit = [0.25, 0.75, 1.25].reduce((a, x) => a + (t > x ? Math.max(0, 1 - (t - x) * 6) : 0), 0);
        if (hit > 0) rush(c, w / 2, h * 0.56, w + h, 92 * s, 34, INK, t);
        c.save(); c.translate(w * 0.5 + boil(t, 3) * hit * 9, h * 0.57 + boil(t, 4) * hit * 6); c.scale(s * (1 + hit * 0.05), s * (1 + hit * 0.05)); c.rotate(boil(t, 8) * hit * 0.06);
        shade(c, 48, 0.22); eggPart(c, 'all'); cracks(c, t > 1.25 ? 1 : t > 0.75 ? 0.62 : t > 0.25 ? 0.24 : 0); c.restore();
      },
      over(c, w, h, t) {
        const s = unit(w, h, 430, 360);
        sfx(c, 'crik', w * 0.2, h * 0.24, 46 * s, t - 0.25, { rot: -0.25, fill: ['#fff', '#ffe9b0'], seed: 2 });
        sfx(c, 'crak', w * 0.8, h * 0.4, 60 * s, t - 0.75, { rot: 0.2, fill: ['#fff', '#ffe9b0'], seed: 5 });
        sfx(c, 'CRACK!', w * 0.5, h * 0.86, 104 * s, t - 1.25, { rot: -0.07, fill: ['#ff6a4a', '#d81f3c'], maxW: w * 1.02, seed: 9 });
      },
    },
    { // 3. Chào đời
      bg(c, w, h) { c.fillStyle = '#79d6ff'; c.fillRect(0, 0, w, h); },
      draw(c, w, h, t) {
        rays(c, w / 2, h * 0.6, w + h, 12, '#a9e6ff', t * 0.22);
        c.fillStyle = '#8ddc6a'; c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.ellipse(w / 2, h * 1.32, w * 0.95, h * 0.5, 0, 0, TAU); c.fill(); c.stroke();
        const s = unit(w, h, 250, 235), up = still ? 1 : outBack(k01(0.1, 0.42, t)), hop = Math.abs(Math.sin(Math.max(0, t - 0.5) * 7)) * 7 * (t < 1.9 ? 1 : 0);
        c.save(); c.translate(w * 0.5, h * 0.66); c.scale(s, s); shade(c);
        hatchling(c, t < 1.95 ? MOODS.star : MOODS.happy, Math.sin(t * 3) * 0.35, t, { rise: lerp(-34, 9, up) + hop, shellY: hop * 0.8 });
        for (let n = 0; n < 11; n++) { // mảnh vỏ văng
          const a = -Math.PI * (0.08 + 0.84 * (n / 10)), v = 190 + 60 * jit(n), q = t - 0.12; if (q < 0 || q > 1.6) continue;
          c.save(); c.translate(Math.cos(a) * v * q, -14 + Math.sin(a) * v * q * 1.25 + 300 * q * q); c.rotate(q * 9 * jit(n + 3)); c.beginPath(); c.moveTo(-7, 4); c.lineTo(1, -7); c.lineTo(8, 5); c.closePath();
          c.strokeStyle = SKIN.line; c.lineWidth = 4.4; c.lineJoin = 'round'; c.stroke(); c.fillStyle = SKIN.shell; c.fill(); c.restore();
        }
        c.restore();
      },
      over(c, w, h, t) {
        const s = unit(w, h, 460, 380);
        sfx(c, 'POP!', w * (w > h ? 0.17 : 0.27), h * 0.27, 84 * s, t - 0.12, { rot: -0.2, burst: '#ff5c7a', fill: ['#fff', '#ffe98a'], seed: 4 });
        bubble(c, 'HELLO, WORLD!', w * 0.72, h * 0.13, 33 * s, t - 0.75, { tx: w * 0.6, ty: h * 0.3, maxW: w * 0.42 });
      },
    },
    { // 4. Cận cảnh đôi mắt
      bg(c, w, h) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ff5a36'); g.addColorStop(1, '#ffb45a'); c.fillStyle = g; c.fillRect(0, 0, w, h); halftone(c, w, h, '#d9303a', (u, v) => 0.85 - v * 1.5); },
      draw(c, w, h, t) {
        const s = Math.min(w / 88, h / 42) * lerp(1, 1.1, ease(k01(0, 1.9, t))), scared = t > 1.15, shake = scared ? 0.35 : 0;
        c.save(); c.translate(w / 2 + boil(t, 1) * shake * s, h * 0.5 + 3.5 * s + boil(t, 2) * shake * s); c.scale(s, s);
        const up = ease(k01(0.15, 0.55, t));
        drawHead(c, SKIN, 0, scared ? { eyes: 'wide', eyeR: 11.5, pupil: lerp(5.5, 1.9, k01(1.15, 1.4, t)), mouth: 'wavy', blue: 0.85 * k01(1.15, 1.5, t), blush: 0.6, thin: true } : { eyes: 'dot', mouth: up > 0.5 ? 'o' : 'cat', blush: 1 }, { t, look: { x: 0.3 * up, y: -0.9 * up }, shellY: scared ? 2 : 0 });
        if (!scared && t > 0.45) { // thiên thạch phản chiếu trong mắt
          const g = k01(0.45, 1.15, t);
          for (const e of [-1, 1]) {
            c.save(); ellipse(c, e * 15.5 + 0.5, -7.2, 6.4, 8.2); c.clip(); c.translate(e * 15.5 + 1.4 - g * 0.8, -9.5 + g * 1.8); c.rotate(0.6);
            for (const [r, col] of [[1, '#ff4a2e'], [0.72, '#ffb03a'], [0.42, '#fff3b0']]) { const q = (0.8 + g * 4) * r; c.fillStyle = col; c.beginPath(); c.moveTo(-q, 0); c.quadraticCurveTo(-q * 0.8, -q * 1.6, 0, -q * 3.1); c.quadraticCurveTo(q * 0.8, -q * 1.6, q, 0); c.arc(0, 0, q, 0, Math.PI); c.fill(); }
            c.restore();
          }
        }
        c.restore();
        const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(255,90,30,${0.55 * k01(0.3, 0.9, t) * (1 - 0.75 * k01(1.15, 1.35, t))})`); g.addColorStop(1, 'rgba(255,70,30,0)'); c.fillStyle = g; c.fillRect(-60, 0, w + 120, h);
      },
      over(c, w, h, t) { const s = unit(w, h, 620, 330); bubble(c, 'Uh… what’s that?', w * (w > h * 2 ? 0.79 : 0.72), h * 0.93, 30 * s, t - 0.6, { tx: w * 0.6, ty: h * 0.8, maxW: w * 0.5 }); },
    },
    { // 5. Thiên thạch lao tới
      bg(c, w, h) {
        const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b0f45'); g.addColorStop(0.55, '#8e1f55'); g.addColorStop(1, '#ff6a3a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        halftone(c, w, h, 'rgba(255,190,90,.5)', (u, v) => v * 1.25 - 0.45);
        c.fillStyle = '#25102f'; c.beginPath(); c.moveTo(-40, h); c.lineTo(-40, h * 0.9); c.quadraticCurveTo(w * 0.25, h * 0.8, w * 0.5, h * 0.91); c.quadraticCurveTo(w * 0.8, h * 0.98, w + 40, h * 0.88); c.lineTo(w + 40, h); c.fill();
      },
      draw(c, w, h, t) {
        const m = Math.min(w, h), k = ease(k01(0, 1.9, t)), x = w * lerp(0.72, 0.62, k), y = h * lerp(0.2, 0.37, k), r = m * lerp(0.05, 0.3, k * k);
        rush(c, x, y, (w + h) * 1.1, m * 0.42, 46, 'rgba(255,225,160,.5)', t);
        for (let n = 0; n < 8; n++) { const p = (t * (0.55 + 0.1 * jit(n)) + n * 0.37) % 1.25, mx = w * (0.1 + 0.15 * n) + 90 - p * w * 0.3, my = h * (p - 0.2); drawMeteor(c, rock(mx, my, m * (0.022 + 0.012 * Math.abs(jit(n + 2))), -260, 420, { seed: n * 9 })); }
        drawMeteor(c, rock(x + boil(t, 1) * 4, y + boil(t, 2) * 4, r, -430, 520, { rot: t * 1.3 }));
        const s = unit(w, h, 430, 400); c.save(); c.translate(w * 0.2 + boil(t, 4) * 2, h * 0.84 - 26 * s); c.scale(s * 0.72, s * 0.72); shade(c);
        hatchling(c, MOODS.scared, 0.7, t, { look: { x: 0.7, y: -0.8 }, grip: true }); c.restore();
      },
      over(c, w, h, t) { const s = unit(w, h, 560, 420); sfx(c, 'FWOOOOSH!', w * (w > h * 0.9 ? 0.6 : 0.52), h * (w > h * 0.9 ? 0.86 : 0.67), 96 * s, t - 0.55, { rot: -0.1, fill: ['#fff27a', '#ff5a2e'], maxW: w * 0.82, arc: 0.1, seed: 7 }); },
    },
    { // 6. Hét lên rồi chui lại vào vỏ
      bg(c, w, h) { c.fillStyle = '#e4dcf4'; c.fillRect(0, 0, w, h); halftone(c, w, h, '#cdbfe8', (u, v) => v * 1.1 - 0.35); },
      draw(c, w, h, t) {
        const s = unit(w, h, 245, 275), cx = w * 0.5, cy = h * 0.68, loud = t < 1.4;
        if (loud) { c.fillStyle = '#7fb0ff'; c.fillRect(-60, 0, w + 120, h); rays(c, cx, cy - 40 * s, w + h, 18, '#a9caff', Math.floor(t * 12) * 0.17); rush(c, cx, cy - 40 * s, w + h, 100 * s, 44, INK, t); }
        const sh = loud ? 1 : t > 2.15 ? 0.35 : 0;
        c.save(); c.translate(cx + boil(t, 1) * 4 * sh, cy + boil(t, 2) * 3 * sh); c.scale(s, s); shade(c);
        if (loud) hatchling(c, MOODS.panic, 0.12 * Math.sin(t * 20), t, { rise: 8 + Math.sin(t * 40) * 2, look: { x: 0, y: -0.8 }, shell: Math.sin(t * 33) * 0.16, shellY: 5 });
        else if (t < 1.98) hatchling(c, { eyes: 'dot', mouth: 'flat', arms: 'walk' }, 0, 0, { rise: 4, blink: t > 1.7 && t < 1.8, grip: true });
        else if (t < 2.14) { const k = k01(1.98, 2.14, t); hatchling(c, { eyes: 'squeeze', mouth: 'flat' }, 0, 0, { rise: lerp(4, -46, k), grip: true }); c.save(); c.translate(0, lerp(-58, 0, k)); c.scale(lerp(0.6, 1, k), lerp(0.6, 1, k)); eggPart(c, 'top'); c.restore(); eggPart(c, 'low'); }
        else peeking(c, t, t < 2.6 ? 0 : 23 * outBack(k01(2.6, 2.8, t)), { x: Math.sin(t * 4) > 0 ? 0.8 : -0.8, y: -0.5 });
        c.restore();
      },
      over(c, w, h, t) {
        const s = unit(w, h, 430, 400);
        if (t < 1.4) bubble(c, 'AAAAAAAAAH!!!', w * 0.5, h * 0.13, 42 * s, t - 0.08, { tx: w * 0.52, ty: h * 0.42, shout: true, maxW: w });
        else if (t < 2.05) bubble(c, '…', w * 0.76, h * 0.2, 40 * s, t - 1.5, { tx: w * 0.62, ty: h * 0.36 });
        else { sfx(c, 'CLONK', w * 0.5, h * 0.2, 80 * s, t < 2.6 ? t - 2.12 : 0, { rot: 0.06, fill: ['#fff', '#cdb8ff'], seed: 3, maxW: w * 0.8 }); bubble(c, 'NOPE.', w * 0.72, h * 0.23, 42 * s, t - 2.8, { tx: w * 0.58, ty: h * 0.46 }); }
      },
    },
    { // 7. Bàn tay từ trên trời: đúng cảnh trong game, hệ toạ độ W x H
      draw(c, w, h, t) {
        const { W, H, gy } = V, S = Dino.SCALE, q = w / W; c.save(); c.scale(q, q); backdrop(c, 0);
        const x = W / 2, my = gy - 205, k = k01(0.1, 0.72, t), caught = t > 0.72, r = 44, bump = caught ? Math.exp(-(t - 0.72) * 9) * Math.cos((t - 0.72) * 34) * 16 : 0;
        const toss = k01(2.55, 2.95, t), rx = lerp(x, W + 200, toss * toss), ry = (caught ? my + bump : lerp(-90, my, k * k)) - Math.sin(toss * Math.PI * 0.5) * 210;
        if (caught && t < 1.15) rush(c, x, my, W + H, 120 + (t - 0.72) * 260, 40, 'rgba(255,240,180,.85)', t);
        ellipse(c, x, gy + 5, 52, 9); c.fillStyle = `rgba(255,60,40,${0.55 * (1 - toss)})`; c.fill();
        // trứng rồi nhóc nhảy ra
        const out = t > 3.05;
        if (!out) { c.save(); c.translate(x + (caught ? 0 : boil(t, 1) * 2), gy - 50 * S); c.scale(S, S); shade(c); if (t < 1.75) peeking(c, t, 21, { x: 0, y: -1 }); else hatchling(c, t < 2.05 ? MOODS.nervous : MOODS.star, 0.15, t, { rise: lerp(-30, 5, outBack(k01(1.75, 2, t))), look: { x: 0, y: -1 }, grip: t < 2.05 }); c.restore(); }
        else {
          const a = t - 3.05; hero.x = x; hero.t = t; hero.dir = hero.f = 1; hero.moodName = 'star'; hero.moodT = 1; hero.y = Math.max(0, 300 * a - 750 * a * a); hero.vy = 0; hero.state = 'walk'; drawHero(c, hero);
          for (let n = 0; n < 8; n++) { const v = 150 + 70 * jit(n), b = -Math.PI * (0.1 + 0.8 * n / 7); if (a > 0.7) break; c.save(); c.globalAlpha = 1 - a / 0.7; c.translate(x + Math.cos(b) * v * a, gy - 24 + Math.sin(b) * v * a + 330 * a * a); c.rotate(a * 8 * jit(n + 5)); c.beginPath(); c.moveTo(-9, 5); c.lineTo(0, -8); c.lineTo(10, 6); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = SKIN.line; c.lineWidth = 4; c.stroke(); c.fillStyle = SKIN.shell; c.fill(); c.restore(); }
        }
        const m = rock(rx, ry, r, toss ? -700 : -20, toss ? 160 : 420, { thrown: toss > 0, rot: toss * 4 }); drawMeteor(c, m); foreground(c);
        // tay: lao xuống chộp, ném đá đi rồi rút lên
        const hy = lerp(-160, 0, ease(k01(0.5, 0.72, t))), away = k01(2.75, 3.25, t);
        if (t > 0.5) drawHand(c, away > 0 ? { x: x + 150, y: lerp(my - 180, -160, ease(away)), down: false, hot: 0 } : { x: 0, y: 0, down: true, hot: 0, meteor: { x: Math.min(rx, x + 150), y: ry + hy, r } });
        c.restore();
      },
      over(c, w, h, t) {
        if (t > 3) return;
        const f = closeUp(), tall = V.W < V.H; c.save(); c.scale(w / V.W, w / V.W); c.translate(0, -60 * k01(2.7, 3, t)); c.globalAlpha = 1 - k01(2.75, 3, t);
        if (t < 2.75) sfx(c, 'GOTCHA!', f.x + f.w * (tall ? 0.5 : 0.755), f.y + f.h * (tall ? 0.43 : 0.27), tall ? 56 : 64, t - 0.74, { rot: 0.08, burst: '#ff4d5e', fill: ['#fff', '#ffe27a'], seed: 6, maxW: f.w * 0.6 });
        if (t < 2.75) caption(c, 'Luckily, someone up there was paying attention.', f.x + 30, f.y + (tall ? 74 : 28), tall ? 17 : 19, t - 1.2, { maxW: tall ? f.w * 0.72 : 290 }); c.restore();
      },
    },
  ];

  /* Tiếng động: [khung, giây, hàm] */
  const CUES = [
    [0, 0.2, () => Sfx.notes([523, 659, 784, 659, 880])], [0, 1.15, () => Sfx.tick()], [0, 1.4, () => Sfx.tick()], [0, 2.35, () => Sfx.tick()],
    [1, 0.25, () => Sfx.crack(0)], [1, 0.75, () => Sfx.crack(1)], [1, 1.25, () => Sfx.crack(3)],
    [2, 0.12, () => Sfx.pop()], [2, 0.75, () => { Sfx.giggle(); Sfx.notes([784, 988, 1175, 1568], 0.07); }],
    [3, 0.6, () => Sfx.squeak(0)], [3, 0.45, () => Sfx.roar(1.4)], [3, 1.15, () => Sfx.squeak(2)],
    [4, 0.05, () => Sfx.roar(2)], [4, 0.55, () => Sfx.fling()],
    [5, 0.08, () => Sfx.scream()], [5, 2.12, () => Sfx.clonk()], [5, 2.8, () => Sfx.squeak(0)],
    [6, 0.1, () => Sfx.roar(0.6)], [6, 0.72, () => Sfx.catch()], [6, 2.05, () => Sfx.giggle()], [6, 2.58, () => Sfx.fling()], [6, 3.05, () => Sfx.pop()],
  ].sort((a, b) => a[0] - b[0] || a[1] - b[1]);

  /* ---------- Trang giấy ---------- */
  function layout() {
    const { W, H } = V, wide = W > H * 0.95, sk = wide ? 24 : 9;
    const R = wide
      ? [[0, 0, 1, 0.74, 0, 1], [1.04, 0, 0.6, 0.74, 1, 0], [0, 0.8, 0.66, 0.74, 0, -1], [0.7, 0.8, 0.94, 0.74, -1, 0], [0, 1.6, 0.92, 0.86, 0, 1], [0.96, 1.6, 0.68, 0.86, 1, 0], [0, 2.52, 1.64, 1.64, 0, 0]]
      : [[0, 0, 1, 0.46, 0, 0], [0, 0.475, 0.47, 0.42, 0, 1], [0.5, 0.475, 0.5, 0.42, 1, 0], [0, 0.91, 1, 0.27, 0, 0], [0, 1.195, 0.51, 0.46, 0, -1], [0.54, 1.195, 0.46, 0.46, -1, 0], [0, 1.67, 1, 1, 0, 0]];
    panels = R.map(([x, y, w, h, l, r], n) => ({ x: x * W, y: y * H, w: w * W, h: h * H, l: l * sk, r: r * sk, sk, n }));
    art = panels.map((p, n) => {
      if (!SCENES[n].bg) return null;
      const q = Math.min(2.4, V.scale * V.dpr * Math.max(1, fit(p))), cv = document.createElement('canvas');
      cv.width = Math.ceil((p.w + sk * 2) * q); cv.height = Math.ceil(p.h * q);
      const c = cv.getContext('2d'); c.scale(q, q); SCENES[n].bg(c, p.w + sk * 2, p.h, q); return cv;
    });
    const d = document.createElement('canvas'); d.width = d.height = 14; const c = d.getContext('2d');
    c.fillStyle = PAPER; c.fillRect(0, 0, 14, 14); c.fillStyle = '#efdfc4'; for (const [x, y] of [[3.5, 3.5], [10.5, 10.5]]) { ellipse(c, x, y, 1.7, 1.7); c.fill(); }
    paper = ctx.createPattern(d, 'repeat');
  }

  /* phần cảnh cuối được quay cận: trứng và bàn tay */
  function closeUp() { const F = 1.5, w = V.W / F, h = V.H / F; return { x: (V.W - w) / 2, y: V.gy + Math.min(60, V.H - V.gy) - h, w, h }; }
  const fit = (p) => Math.min((V.W * 0.92) / p.w, (V.H * 0.88) / p.h);
  const TILT = [0, 0.014, -0.016, 0.006, 0.012, -0.012, 0];
  const LAST = DUR.length - 1;

  function shot(n, time) {
    const p = panels[n], drift = still ? 1 : 1 + 0.035 * clamp(time / DUR[n], 0, 1); let z = fit(p) * drift, r = TILT[n];
    if (n === LAST) { // cận cảnh, rồi lùi ra khít đúng màn hình game
      const f = closeUp(), k = ease(k01(2.8, 3.8, time)), q = p.w / V.W;
      return { x: p.x + p.w / 2, y: p.y + q * lerp(f.y + f.h / 2, V.H / 2, k), z: (V.W / p.w) * lerp(1.5 * drift, 1, k), r };
    }
    return { x: p.x + p.w / 2, y: p.y + p.h / 2, z, r };
  }
  function camera() {
    const b = shot(i, t); if (i === 0 || t >= PAN || still) return b;
    const a = shot(i - 1, DUR[i - 1]), k = ease(t / PAN), dip = 1 - Math.sin(k * Math.PI) * 0.1;
    return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k) * dip, r: lerp(a.r, b.r, k) };
  }

  function drawPanel(c, p, time, active) {
    const sc = SCENES[p.n], s = active && !still && i > 0 ? outBack(k01(0.08, 0.38, time)) : 1, z = lerp(0.8, 1, s);
    c.save(); c.translate(p.x + p.w / 2, p.y + p.h / 2); c.rotate((1 - s) * 0.07); c.scale(z, z); c.translate(-p.x - p.w / 2, -p.y - p.h / 2);
    c.globalAlpha = active && i > 0 ? k01(0.04, 0.14, time) : 1;
    c.save(); c.translate(9, 11); poly(c, p); c.fillStyle = 'rgba(29,16,36,.22)'; c.fill(); c.restore();
    c.save(); poly(c, p); c.clip(); c.translate(p.x, p.y); if (art[p.n]) c.drawImage(art[p.n], -p.sk, 0, p.w + p.sk * 2, p.h); sc.draw(c, p.w, p.h, time); c.restore();
    const lw = 9 * (p.n === LAST ? 1 - k01(3.4, 3.8, time) : 1);
    if (lw > 0) { poly(c, p); c.strokeStyle = INK; c.lineWidth = lw; c.lineJoin = 'miter'; c.stroke(); }
    c.translate(p.x, p.y); sc.over(c, p.w, p.h, time); c.restore();
  }

  function draw(c) {
    const { W, H } = V, cam = camera(); c.save();
    c.translate(W / 2, H / 2); c.rotate(cam.r); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y);
    const R = Math.hypot(W, H) / cam.z / 2 + 40; c.fillStyle = paper; c.fillRect(cam.x - R, cam.y - R, R * 2, R * 2);
    const seen = (p) => Math.abs(p.x + p.w / 2 - cam.x) < p.w / 2 + R && Math.abs(p.y + p.h / 2 - cam.y) < p.h / 2 + R;
    for (const p of panels) if (p.n > i && seen(p)) { // khung chưa tới: nét chì phác
      c.strokeStyle = 'rgba(110,160,215,.55)'; c.lineWidth = 2.4; poly(c, p); c.stroke(); c.lineWidth = 1.4; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + p.w, p.y + p.h); c.moveTo(p.x + p.w, p.y); c.lineTo(p.x, p.y + p.h); c.stroke();
    }
    for (const p of panels) if (p.n < i && seen(p)) drawPanel(c, p, DUR[p.n], false);
    drawPanel(c, panels[i], t, true); c.restore();
    if (i === 0 && t < 0.5) { c.fillStyle = INK; c.globalAlpha = 1 - t / 0.5; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }

  /* ---------- Điều khiển ---------- */
  function goTo(n) { i = n; t = 0; if (n > 0) Sfx.swish(); fired = CUES.findIndex((q) => q[0] === n); }
  function finish() { const f = done; done = null; if (f) f(); }

  return {
    layout, draw, DUR,
    get at() { return [i, t]; },
    seek(n, time) { i = n; t = time; fired = CUES.length; }, // xem thử một khung bất kỳ
    play(cb) { done = cb; layout(); goTo(0); },
    update(dt) {
      t += dt;
      while (fired < CUES.length && CUES[fired][0] === i && CUES[fired][1] <= t) CUES[fired++][2]();
      if (t >= DUR[i]) { if (i === LAST) finish(); else goTo(i + 1); }
    },
    next() { if (i === LAST) finish(); else goTo(i + 1); },
    skip: finish,
  };
})();
