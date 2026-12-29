'use strict';

/* Bối cảnh kỷ Jura, cố ý ít chi tiết để mắt luôn tìm thấy nhóc khủng long:
   trời phẳng → MỘT điểm nhấn mờ ở xa → dải tối trơn ngay sau lưng nhóc → cây ở sát hai mép → đất.
   Muốn thêm gì thì thêm ở xa hoặc ở mép, đừng đặt gì vào dải tối đó.
   Mỗi vùng đất có một bảng màu lúc tận thế (night); khi thắng thì cùng địa hình đó
   được vẽ lại bằng bảng màu ban ngày (DAY). */

/* ---------- Bảng màu ---------- */
const DAY = {
  sky: [[0, '#2f9be3'], [0.45, '#86d6ff'], [0.82, '#dff8ff'], [1, '#fff9dc']], haze: '#cfeee0',
  sun: { x: 0.7, y: 0.2, r: 44, core: '#ffffff', glow: '#fff3b8' }, stars: 0, clouds: ['#ffffff', '#cfeaf7', 4],
  far: '#8cc6c4', mid: '#4c9f7a', near: '#27704f', rim: '#eaffc0', leaf: ['#1f6a48', '#3f9a56', '#86cf5c'], front: '#14503c',
  grass: ['#9be35f', '#4b9b45'], soil: ['#a06f46', '#573829'], bone: '#fff6e2', water: ['#8fe0ee', '#3f9fc0'],
  mote: '255,255,210', rainbow: true, blades: 1,
};
const MORNING = { ...DAY,
  sky: [[0, '#4a86c0'], [0.45, '#9fd2d2'], [0.8, '#ffe6b8'], [1, '#ffd49a']], haze: '#ffe9c4',
  sun: { x: 0.72, y: 0.72, r: 50, core: '#fffdf0', glow: '#ffe6a0' }, clouds: ['#fff6e6', '#d9c9cf', 3],
  far: '#8fb9b4', mid: '#4f8f80', near: '#25584f', rim: '#ffe9ae', rainbow: false,
};

const THEMES = {
  /* 1. Thung lũng dương xỉ, hoàng hôn */
  valley: {
    night: {
      sky: [[0, '#181a40'], [0.45, '#3a3163'], [0.8, '#7b5079'], [1, '#b67f86']], haze: '#a8748a',
      sun: { x: 0.74, y: 0.42, r: 54, core: '#f0cdb0', glow: '#c98a92' }, stars: 0.4, clouds: ['#8a5f8c', '#3f3568', 2],
      far: '#5d4272', mid: '#33274f', near: '#231b3c', rim: '#c99aa0', leaf: ['#1a1430', '#241c40', '#33284f'], front: '#120e24',
      grass: ['#7d8a52', '#3f4a3c'], soil: ['#4a3340', '#241a2c'], bone: '#c9a898', water: ['#b98592', '#5d4272'],
      mote: '255,214,160', lava: true, blades: 1,
    },
    tombs: [[0.07, 'T-Rex', 'tiny arms']],
    build(S) {
      const { W, gy, u } = S;
      volcano(S, S.far, { x: W * 0.26, w: 540 * u, h: 330 * u }); veil(S, S.far, 0.62);
      stage(S, { h: 156, amp: 40, r: 21, seed: 21 });
      treeFern(S, S.near, W * 0.012, gy + 6, 235 * u, 22, 1); treeFern(S, S.near, W * 0.988, gy + 6, 262 * u, -24, 1.1);
    },
  },
  /* 2. Đầm lầy mù sương */
  swamp: {
    night: {
      sky: [[0, '#0c1c30'], [0.45, '#17404e'], [0.8, '#397068'], [1, '#7f9f84']], haze: '#557f76',
      sun: { x: 0.3, y: 0.4, r: 62, core: '#d9e6bd', glow: '#86ad8c' }, stars: 0.25, clouds: ['#4f8078', '#173c4a', 2],
      far: '#2f665f', mid: '#143a48', near: '#0e2a38', rim: '#9cc0a0', leaf: ['#0a202c', '#103040', '#1a4450'], front: '#07161f',
      grass: ['#5f8f5e', '#2a5448'], soil: ['#2c3c38', '#13211f'], bone: '#a9bda4', water: ['#8fb69a', '#2f665f'],
      mote: '210,255,150', blades: 1,
    },
    tombs: [[0.93, 'Raptor', 'too clever']],
    build(S) {
      const { W, gy, u } = S;
      pillars(S, S.far, [[0.1, 140, 330], [0.76, 150, 390], [0.9, 110, 300]], 31); veil(S, S.far, 0.62);
      stage(S, { h: 150, amp: 30, r: 16, seed: 71 });
      horsetails(S, S.near, W * 0.01, 7, 215 * u, 13); horsetails(S, S.near, W * 0.985, 8, 240 * u, 17);
    },
  },
  /* 3. Dãy núi lửa */
  lava: {
    night: {
      sky: [[0, '#130a18'], [0.45, '#331425'], [0.8, '#64272f'], [1, '#8f4138']], haze: '#7c3536',
      sun: null, stars: 0.2, clouds: ['#5f2530', '#220e1c', 2],
      far: '#4a1c2a', mid: '#29111f', near: '#1c0c18', rim: '#b0523c', leaf: ['#120710', '#1c0c18', '#2b1220'], front: '#0c050b',
      grass: ['#6e4038', '#381f26'], soil: ['#331a22', '#150a12'], bone: '#a87c70', water: ['#b0523c', '#4a1c2a'],
      mote: '255,170,100', lava: true, cracks: true, blades: 0.45,
    },
    tombs: [[0.07, 'Stego', 'tiny brain']],
    build(S) {
      const { W, gy, u } = S;
      volcano(S, S.far, { x: W * 0.74, w: 680 * u, h: 380 * u, seed: 4 }); veil(S, S.far, 0.62);
      stage(S, { h: 146, amp: 56, seed: 12 });
      deadTree(S, S.near, W * 0.015, gy + 4, 215 * u, 3); deadTree(S, S.near, W * 0.985, gy + 4, 245 * u, 8);
    },
  },
  /* 4. Hẻm núi xương */
  canyon: {
    night: {
      sky: [[0, '#23224e'], [0.45, '#54406f'], [0.8, '#96667a'], [1, '#c99a8c']], haze: '#b98586',
      sun: { x: 0.3, y: 0.46, r: 58, core: '#f3d9bd', glow: '#cf9a92' }, stars: 0.3, clouds: ['#94677f', '#4d3d6c', 2],
      far: '#7f5270', mid: '#4a2f4c', near: '#33203a', rim: '#d9a898', leaf: ['#26182e', '#33203a', '#452c48'], front: '#1a1022',
      grass: ['#b58a62', '#7a5546'], soil: ['#7c5044', '#40262e'], bone: '#d9bda4', water: ['#cf9a92', '#7f5270'],
      mote: '255,226,180', blades: 0.3,
    },
    tombs: [[0.92, 'Dilo', 'forgot to duck']],
    build(S) {
      const { W, gy, u } = S;
      mesas(S, S.far, [[0.05, 270, 330], [0.92, 280, 370]], 0.3, 7); veil(S, S.far, 0.6);
      const bones = sheet(W, S.H, S.q); longneck(S, bones, W * 0.66, gy - 142 * u, 0.8 * u); veil(S, bones, 0.66); S.far.save(); S.far.setTransform(1, 0, 0, 1, 0, 0); S.far.drawImage(bones.canvas, 0, 0); S.far.restore();
      stage(S, { h: 150, amp: 18, seed: 11 }); cycad(S, S.near, W * 0.005, gy + 4, 1.1); cycad(S, S.near, W * 0.995, gy + 4, 1.25);
    },
  },
  /* 5. Bãi làm tổ dưới tán bạch quả */
  nest: {
    night: {
      sky: [[0, '#1c2656'], [0.45, '#474b88'], [0.8, '#8a74a2'], [1, '#c39fae']], haze: '#a88fb0',
      sun: { x: 0.7, y: 0.4, r: 52, core: '#f4dfd0', glow: '#c39fb8' }, stars: 0.45, clouds: ['#8577a8', '#3f4480', 2],
      far: '#62609a', mid: '#2f3466', near: '#232750', rim: '#d0b4c4', leaf: ['#1a1d40', '#232750', '#343a68'], front: '#12142e',
      grass: ['#8a9a62', '#46584e'], soil: ['#443a52', '#201c34'], bone: '#c4b4c0', water: ['#b39ab4', '#62609a'],
      mote: '255,222,140', blades: 1, gold: ['#564a5c', '#7a6658', '#97805a'],
    },
    tombs: [[0.07, 'Bronto', 'or was it?']],
    build(S) {
      const { W, gy, u } = S;
      mountains(S, S.far, { base: gy - 130 * u, amp: 190 * u, freq: 0.0036, seed: 91, haze: 0.3 }); veil(S, S.far, 0.6);
      stage(S, { h: 148, amp: 44, r: 24, seed: 33 });
      ginkgo(S, S.near, W * 0.005, gy + 6, 285 * u, 5); ginkgo(S, S.near, W * 0.995, gy + 6, 300 * u, 9);
    },
  },
  /* 6. Đêm cuối cùng */
  doom: {
    night: {
      sky: [[0, '#07050f'], [0.45, '#1c0f2c'], [0.8, '#431a38'], [1, '#74303c']], haze: '#5c2438',
      sun: null, stars: 0.5, clouds: ['#4a1c38', '#150b20', 2],
      far: '#3a1532', mid: '#1c0c22', near: '#130818', rim: '#a04848', leaf: ['#0d0612', '#14091a', '#210e26'], front: '#07030b',
      grass: ['#5e3444', '#2c1626'], soil: ['#28122a', '#0d0510'], bone: '#8f6a70', water: ['#a04848', '#3a1532'],
      mote: '255,150,110', lava: true, cracks: true, blades: 0.5,
    },
    tombs: [[0.93, 'Everyone', 'literally']],
    build(S) {
      const { W, gy, u } = S;
      mountains(S, S.far, { base: gy - 110 * u, amp: 150 * u, freq: 0.006, seed: 17, haze: 0.2 }); veil(S, S.far, 0.5);
      stage(S, { h: 140, amp: 44, seed: 25 });
      deadTree(S, S.near, W * 0.01, gy + 4, 250 * u, 21); deadTree(S, S.near, W * 0.99, gy + 4, 225 * u, 4);
    },
  },
};

/* ---------- Công cụ ---------- */
const PAD = 28; // phần thừa hai bên để lớp trượt được
function seeded(s) { return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
const rgbOf = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function mix(a, b, t) {
  const A = rgbOf(a), B = rgbOf(b);
  return `#${A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join('')}`;
}
const alpha = (h, a) => `rgba(${rgbOf(h).join(',')},${a})`;
/* nhiễu mượt 1 chiều, dùng cho sườn núi và mép đất */
function wave(seed) {
  const R = seeded(seed * 733 + 1), v = Array.from({ length: 256 }, R);
  const n = (x) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return v[i & 255] * (1 - k) + v[(i + 1) & 255] * k; };
  return (x, oct = 4) => { let s = 0, a = 0.5, f = 1; for (let o = 0; o < oct; o++) { s += a * n(x * f + o * 17); a *= 0.5; f *= 2.03; } return s; };
}
function sheet(W, H, q) {
  const cv = document.createElement('canvas'); cv.width = Math.ceil((W + PAD * 2) * q); cv.height = Math.ceil(H * q);
  const c = cv.getContext('2d'); c.scale(q, q); c.translate(PAD, 0); c.lineJoin = c.lineCap = 'round'; return c;
}
function vgrad(c, y0, y1, a, b) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
/* tô bóng có viền sáng ở mép hướng về mặt trời */
function lit(c, path, fill, rim, dx = 2, dy = 3) {
  c.fillStyle = rim; c.fill(path); c.save(); c.clip(path); c.translate(dx, dy); c.fillStyle = fill; c.fill(path); c.restore();
}

/* phủ một lớp sương lên cả lớp vẽ: giữ dáng, xoá chi tiết bên trong */
function veil(S, c, a) { c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = vgrad(c, S.gy - 380 * S.u, S.gy - 100 * S.u, alpha(S.P.haze, a), alpha(S.P.haze, Math.min(1, a + 0.3))); c.fillRect(-PAD, 0, S.W + PAD * 2, S.H); c.restore(); }
/* dải tối trơn sau lưng nhóc, cao hơn đầu nhóc một chút, bên trong không vẽ gì cả */
function stage(S, { h, amp, r = 0, seed }) {
  const { W, H, gy, P, u } = S, c = S.mid, n = wave(seed), R = seeded(seed * 13 + 5), p = new Path2D(), top = gy - Math.max(h * u, 136), Y = (x) => top - amp * u * (n(x * 0.0075 + 5, r ? 2 : 4) - 0.3) * 1.5;
  p.moveTo(-60, H); for (let x = -60; x <= W + 60; x += 8) p.lineTo(x, Y(x)); p.lineTo(W + 60, H); p.closePath();
  if (r) for (let x = -60; x <= W + 60; x += r * u * 1.15) { const q = r * u * (0.7 + R() * 0.6); p.moveTo(x + q * 1.2, Y(x)); p.ellipse(x, Y(x) + q * 0.25, q * 1.2, q, 0, 0, TAU); }
  c.fillStyle = vgrad(c, top - amp * u, gy, mix(P.mid, P.haze, S.day ? 0.45 : 0.16), P.mid); c.fill(p);
}

/* ---------- Trời ---------- */
function paintSky(S) {
  const { sky: c, W, H, gy, P, u } = S, R = seeded(77);
  let g = c.createLinearGradient(0, 0, 0, gy);
  P.sky.forEach(([o, col]) => g.addColorStop(o, col)); c.fillStyle = g; c.fillRect(-PAD, 0, W + PAD * 2, H);
  for (let i = 0; i < 130 * P.stars; i++) {
    const y = R() * gy * 0.55, r = 0.5 + R() * 1.3;
    c.fillStyle = `rgba(255,240,220,${(0.2 + R() * 0.7) * (1 - y / (gy * 0.6))})`; ellipse(c, R() * W, y, r, r); c.fill();
  }
  const sun = P.sun;
  if (sun) {
    const x = W * sun.x, y = gy * sun.y, r = sun.r * u;
    g = c.createRadialGradient(x, y, r * 0.5, x, y, r * 7.5);
    g.addColorStop(0, alpha(sun.glow, S.day ? 0.95 : 0.6)); g.addColorStop(0.18, alpha(sun.glow, S.day ? 0.5 : 0.34)); g.addColorStop(0.5, alpha(sun.glow, 0.16)); g.addColorStop(1, alpha(sun.glow, 0));
    c.fillStyle = g; c.fillRect(-PAD, 0, W + PAD * 2, H);
    if (S.day) for (let i = 0; i < 15; i++) { // tia nắng, chỉ có lúc thắng
      const a = -Math.PI * (0.04 + 0.92 * (i / 14)) + (R() - 0.5) * 0.12, w = 0.018 + R() * 0.045, L = r * (6 + R() * 6);
      g = c.createRadialGradient(x, y, r, x, y, L); g.addColorStop(0, alpha(sun.core, 0.26)); g.addColorStop(1, alpha(sun.core, 0)); c.fillStyle = g;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a - w) * L, y + Math.sin(a - w) * L); c.lineTo(x + Math.cos(a + w) * L, y + Math.sin(a + w) * L); c.fill();
    }
    for (const [k, a] of [[1.55, 0.16], [1.25, 0.28]]) { c.fillStyle = alpha(sun.core, a); ellipse(c, x, y, r * k, r * k); c.fill(); }
    c.fillStyle = sun.core; ellipse(c, x, y, r, r); c.fill();
  } else {
    g = c.createRadialGradient(W / 2, gy, 10, W / 2, gy, gy * 0.95); g.addColorStop(0, alpha(P.rim, 0.3)); g.addColorStop(1, alpha(P.rim, 0));
    c.fillStyle = g; c.fillRect(-PAD, 0, W + PAD * 2, H);
  }
  if (P.rainbow) {
    const cx = W * 0.5, cy = gy + 70, r0 = Math.min(W * 0.5, gy * 0.95);
    ['#ff7f7f', '#ffb65f', '#ffe97a', '#8be68f', '#7fc4ff', '#bd98f5'].forEach((col, i) => { c.strokeStyle = alpha(col, 0.42); c.lineWidth = 12; c.beginPath(); c.arc(cx, cy, r0 - i * 11, Math.PI, TAU); c.stroke(); });
  }
  const [top, low, n] = P.clouds;
  for (let i = 0; i < n; i++) cloud(c, W * ((i + R() * 0.8) / n), gy * (0.1 + R() * 0.46), (120 + R() * 190) * u, top, low, S.day, R);
}

function cloud(c, x, y, w, litCol, shade, day, R) {
  const p = new Path2D(), n = 9, h = w * 0.17, a = day ? 0.95 : 0.34;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - 0.5, r = Math.max(2, h * (0.45 + (1 - Math.abs(t) * 1.7) * 0.75 + R() * 0.3));
    p.moveTo(x + t * w + r * 1.25, y - r * 0.4); p.ellipse(x + t * w, y - r * 0.4, r * 1.25, r, 0, 0, TAU);
  }
  c.save(); c.globalAlpha = a; c.beginPath(); c.rect(x - w, y - w, w * 2, w + h * 0.2); c.clip();
  c.fillStyle = day ? vgrad(c, y - h * 1.4, y + h * 0.2, litCol, shade) : vgrad(c, y - h * 1.5, y + h * 0.2, shade, litCol); c.fill(p); c.restore();
  c.save(); c.globalAlpha = a * 0.6; c.fillStyle = day ? shade : litCol;
  for (let i = 0; i < 3; i++) { ellipse(c, x + (R() - 0.5) * w, y + h * (0.32 + i * 0.16), w * (0.18 + R() * 0.24), h * 0.055); c.fill(); }
  c.restore();
}

/* ---------- Địa hình ---------- */
function mountains(S, c, { base, amp, freq, seed, haze }) {
  const { W, H, gy, P } = S, n = wave(seed), p = new Path2D(); p.moveTo(-60, H);
  for (let x = -60; x <= W + 60; x += 5) { const v = 1 - Math.abs(2 * n(x * freq + 3) - 1) * 1.15; p.lineTo(x, base - amp * Math.pow(clamp(v, 0, 1), 2.1) - n(x * freq * 9, 2) * 9); }
  p.lineTo(W + 60, H); p.closePath();
  const col = mix(P.far, P.haze, haze);
  lit(c, p, vgrad(c, base - amp, gy, col, mix(col, P.haze, 0.75)), mix(col, P.rim, 0.45), 1.5, 2.5);
  c.save(); c.clip(p);
  for (let i = 1; i < 5; i++) { c.save(); c.translate(i * 13, i * 23); c.fillStyle = alpha(mix(P.far, '#000000', 0.2), 0.07); c.fill(p); c.restore(); }
  c.restore();
}

/* cột đá phủ cây, dáng như vịnh Hạ Long */
function pillars(S, c, list, seed) {
  const { H, W, gy, P, u } = S, R = seeded(seed * 101);
  for (const [fx, w0, h0] of list) {
    const x = W * fx, w = w0 * u, h = h0 * u, top = gy - h, n = wave(seed + Math.round(fx * 90)), p = new Path2D(); p.moveTo(x - w * 0.62, H);
    const edge = (s, t, o) => x + s * w * (0.6 - 0.2 * Math.pow(t, 0.7)) + (n(t * 7 + o) - 0.5) * w * 0.26;
    for (let k = 0; k <= 22; k++) p.lineTo(edge(-1, k / 22, 0), lerp(gy, top + w * 0.2, k / 22));
    p.quadraticCurveTo(x - w * 0.3, top - 6, x + w * 0.02, top); p.quadraticCurveTo(x + w * 0.36, top + 2, x + w * 0.4, top + w * 0.24);
    for (let k = 22; k >= 0; k--) p.lineTo(edge(1, k / 22, 40), lerp(gy, top + w * 0.24, k / 22));
    p.lineTo(x + w * 0.62, H); p.closePath();
    const depth = 0.12 + R() * 0.26, col = mix(P.far, P.haze, depth); lit(c, p, vgrad(c, top, gy, col, mix(col, P.haze, 0.72)), mix(col, P.rim, 0.6), 3, 3);
    c.save(); c.clip(p);
    for (let k = 0; k < 9; k++) {
      const sx = x + (R() - 0.5) * w; c.strokeStyle = alpha(mix(P.far, '#000000', 0.35), 0.12 + R() * 0.12); c.lineWidth = 2 + R() * 6;
      c.beginPath(); c.moveTo(sx, top + R() * h * 0.4); c.quadraticCurveTo(sx + (R() - 0.5) * 20, top + h * 0.5, sx + (R() - 0.5) * 24, gy - R() * h * 0.3); c.stroke();
    }
    c.restore();
    const bush = (bx, by, bw, m) => {
      const q = new Path2D(), k0 = mix(mix(P.mid, P.haze, depth), P.leaf[1], 0.4);
      for (let k = 0; k < m; k++) { const r = (7 + R() * 9) * u, ox = bx + (k / (m - 1) - 0.5) * bw, oy = by - R() * 7; q.moveTo(ox + r * 1.15, oy); q.ellipse(ox, oy, r * 1.15, r, 0, 0, TAU); }
      lit(c, q, k0, mix(k0, P.rim, 0.45), 1.5, 2.5);
    };
    bush(x, top + 5, w * 0.72, 8); bush(x - w * 0.36, top + h * (0.3 + R() * 0.15), w * 0.24, 4); bush(x + w * 0.4, top + h * (0.42 + R() * 0.2), w * 0.26, 4); bush(x, gy - 22 * u, w * 1.3, 11);
  }
}

function volcano(S, c, { x, w, h, seed = 1 }) {
  const { H, gy, P, u } = S, n = wave(seed + 200), R = seeded(seed * 57 + 3), cr = w * 0.075, top = gy - h, hot = P.lava, p = new Path2D(); p.moveTo(x - w * 0.56, H);
  for (let k = 0; k <= 40; k++) { const t = k / 40; p.lineTo(lerp(x - w * 0.56, x - cr, t), gy - h * Math.pow(t, 1.75) + (n(t * 11) - 0.5) * 15 * (1 - t * 0.6)); }
  p.quadraticCurveTo(x - cr * 0.4, top + 13, x, top + 9); p.quadraticCurveTo(x + cr * 0.5, top + 14, x + cr, top - 3);
  for (let k = 40; k >= 0; k--) { const t = k / 40; p.lineTo(lerp(x + w * 0.56, x + cr, t), gy - h * Math.pow(t, 1.6) + (n(t * 11 + 60) - 0.5) * 15 * (1 - t * 0.6)); }
  p.lineTo(x + w * 0.56, H); p.closePath();

  const sm = S.day ? '#ffffff' : mix(P.sky[1][1], P.sky[2][1], 0.35), N = hot ? 30 : 12; // cột khói
  for (let i = N; i >= 0; i--) {
    const t = i / N, r = (13 + t * 62) * u * (0.8 + R() * 0.4), px = x + (Math.pow(t, 1.35) * 190 + Math.sin(i * 1.3) * 18 * t) * u, py = top - 6 - t * h * 0.95, k = mix(sm, P.rim, hot ? Math.max(0, 0.65 - t * 1.1) : 0);
    const g = c.createRadialGradient(px - r * 0.25, py + r * 0.4, r * 0.1, px, py, r);
    g.addColorStop(0, alpha(mix(k, P.haze, 0.35 * (1 - t)), 0.8 * (1 - t * 0.75))); g.addColorStop(0.75, alpha(k, 0.55 * (1 - t * 0.8))); g.addColorStop(1, alpha(k, 0));
    c.fillStyle = g; ellipse(c, px, py, r, r); c.fill();
  }
  if (hot) {
    const g = c.createRadialGradient(x, top, 4, x, top, w * 0.34); g.addColorStop(0, 'rgba(255,190,90,.6)'); g.addColorStop(0.3, 'rgba(255,110,40,.16)'); g.addColorStop(1, 'rgba(255,80,30,0)');
    c.fillStyle = g; c.fillRect(x - w, top - w * 0.4, w * 2, w * 0.8);
  }
  const col = mix(P.far, P.haze, 0.08);
  lit(c, p, vgrad(c, top, gy, mix(col, '#000000', 0.12), mix(col, P.haze, 0.55)), mix(col, P.rim, 0.65), P.sun ? -3 : 2, 3);
  c.save(); c.clip(p);
  for (let k = 0; k < 15; k++) { // khe rãnh trên sườn
    const f = k / 14 - 0.5 + (R() - 0.5) * 0.05, x1 = x + f * w * 1.05, sway = (R() - 0.5) * 26;
    c.fillStyle = k % 2 ? alpha(mix(col, '#000000', 0.45), 0.2) : alpha(mix(col, P.rim, 0.5), 0.1);
    c.beginPath(); c.moveTo(x + f * cr * 1.8, top + 4); c.quadraticCurveTo(x + f * w * 0.3 + sway, gy - h * 0.35, x1 - 20 * u, gy + 8); c.lineTo(x1 + 17 * u, gy + 8); c.quadraticCurveTo(x + f * w * 0.34 + sway, gy - h * 0.4, x + f * cr * 2 + 3, top + 4); c.fill();
  }
  if (hot) { // dòng dung nham
    const flow = (f, len, wd, sd) => {
      const Q = seeded(sd), pts = [];
      for (let k = 0; k <= 16; k++) { const t = (k / 16) * len; pts.push([x + f * cr * 1.3 * (1 - t) + f * w * 0.42 * Math.pow(t, 1.3) + (Q() - 0.5) * 13 * t * u, top + 8 + h * (1 - Math.pow(1 - t, 1.75))]); }
      return { pts, wd };
    };
    const flows = [flow(-0.55, 0.62, 9, 5 + seed), flow(0.12, 0.86, 13, 11 + seed), flow(0.72, 0.5, 8, 19 + seed)];
    for (const [k, kc, blur] of [[1, '#ff4a1c', 26], [0.62, '#ff9a2e', 8], [0.28, '#fff0a0', 0]]) {
      c.shadowColor = '#ff5a1f'; c.shadowBlur = blur * S.q; c.strokeStyle = kc;
      for (const { pts, wd } of flows) for (let i = 1; i < pts.length; i++) { c.lineWidth = Math.max(0.8, wd * u * k * (1 - 0.72 * (i / pts.length))); c.beginPath(); c.moveTo(...pts[i - 1]); c.lineTo(...pts[i]); c.stroke(); }
    }
    c.shadowBlur = 0; c.fillStyle = '#ffd36a'; ellipse(c, x, top + 5, cr * 0.95, 7 * u); c.fill(); c.fillStyle = '#fffbd8'; ellipse(c, x, top + 5, cr * 0.6, 4 * u); c.fill();
  }
  c.restore();
}

/* núi mặt bàn nhiều tầng địa chất */
function mesas(S, c, list, haze, seed) {
  const { W, H, gy, P, u } = S, pro = [[1.3, 0], [0.98, 0.3], [0.86, 0.34], [0.8, 0.62], [0.7, 0.66], [0.66, 1]];
  list.forEach(([fx, w0, h0], j) => {
    const n = wave(seed + j * 7), x = W * fx, w = w0 * u, h = h0 * u, top = gy - h, col = mix(P.far, P.haze, haze), p = new Path2D(); p.moveTo(x - w * 0.72, H);
    const side = (s) => {
      const out = [];
      for (let i = 0; i < pro.length - 1; i++) for (let k = 0; k < 5; k++) { const t = k / 5, a = lerp(pro[i][0], pro[i + 1][0], t), b = lerp(pro[i][1], pro[i + 1][1], t); out.push([x + s * (w * 0.5 * a + (n(b * 13 + s * 9 + 20) - 0.5) * 14), gy - h * b]); }
      out.push([x + s * w * 0.32, top + (n(s * 5 + 20) - 0.5) * 8]); return out;
    };
    side(-1).forEach((q) => p.lineTo(...q)); side(1).reverse().forEach((q) => p.lineTo(...q)); p.lineTo(x + w * 0.72, H); p.closePath();
    lit(c, p, vgrad(c, top, gy, col, mix(col, P.haze, 0.6)), mix(col, P.rim, 0.7), 3, 3); c.save(); c.clip(p);
    for (let k = 0; k < 9; k++) {
      const y = top + 12 + (k / 9) * h + n(k) * 8; c.fillStyle = k % 2 ? alpha(P.rim, 0.13) : alpha(mix(P.far, '#000000', 0.4), 0.13);
      c.beginPath(); c.moveTo(x - w, y); for (let q = -w; q <= w; q += 24) c.lineTo(x + q, y + (n(q * 0.03 + k + 60) - 0.5) * 9); c.lineTo(x + w, y + h * 0.055); c.lineTo(x - w, y + h * 0.055); c.fill();
    }
    c.fillStyle = alpha(mix(P.near, P.far, 0.3), 0.2); c.fillRect(x + w * 0.12, top, w, h * 1.1); c.restore();
  });
}

/* ---------- Cây cỏ kỷ Jura ---------- */
/* một tàu lá dương xỉ: sống lá cong, lá chét hai bên */
function frond(c, x, y, len, a, curl, w, col, n = 22) {
  let px = x, py = y; const ds = len / n, spine = new Path2D(); spine.moveTo(x, y); c.fillStyle = c.strokeStyle = col; c.beginPath();
  for (let i = 1; i <= n; i++) {
    const u = i / n, t = a + curl * u * u; px += Math.cos(t) * ds; py += Math.sin(t) * ds; spine.lineTo(px, py); if (u < 0.12) continue;
    const L = w * Math.pow(Math.max(0, Math.sin(Math.PI * (0.14 + 0.86 * u))), 0.72), hx = Math.cos(t) * ds * 0.46, hy = Math.sin(t) * ds * 0.46;
    for (const s of [-1, 1]) {
      const b = t + s * lerp(1.2, 0.62, u), k = b - s * 0.28; c.moveTo(px - hx, py - hy); c.quadraticCurveTo(px + Math.cos(k) * L * 0.55, py + Math.sin(k) * L * 0.55, px + Math.cos(b) * L, py + Math.sin(b) * L + L * 0.14);
      c.quadraticCurveTo(px + hx + Math.cos(b) * L * 0.4, py + hy + Math.sin(b) * L * 0.4, px + hx, py + hy); c.closePath();
    }
  }
  c.fill(); c.lineWidth = Math.max(1, len * 0.014); c.stroke(spine);
}
/* chùm lá xoè: ba lớp từ tối tới sáng, phía có nắng sáng hơn */
function crown(S, c, x, y, len, w, stiff = 0) {
  const [d, m, l] = S.P.leaf, sun = S.P.sun ? S.P.sun.x * S.W : S.W / 2;
  for (const [N, k, col, off] of [[9, 1, d, 0], [8, 0.9, m, 0.18], [6, 0.72, l, 0.32]]) for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N - 0.5, s = Math.sign(t) || 1, a = -Math.PI / 2 + t * (3.3 - off), sunny = (sun - x) * s > 0;
    frond(c, x, y, len * k * (0.86 + 0.2 * Math.cos(t * 5)), a, s * (1.55 - stiff) * (0.55 + Math.abs(t)), w * k, col === l && !sunny ? mix(l, m, 0.55) : col, 20);
  }
}
function treeFern(S, c, x, y, h, lean, s) {
  if (S.W < 800) s *= 0.8;
  const { P } = S, tx = x + lean, ty = y - h, w = 17 * s, p = new Path2D();
  p.moveTo(x - w, y); p.quadraticCurveTo(x - w * 0.45, y - h * 0.5, tx - w * 0.42, ty); p.lineTo(tx + w * 0.42, ty); p.quadraticCurveTo(x + w * 0.62, y - h * 0.5, x + w, y); p.closePath();
  lit(c, p, vgrad(c, ty, y, P.leaf[0], P.near), mix(P.near, P.rim, 0.45), lean > 0 ? -2.5 : 2.5, 0);
  c.save(); c.clip(p); c.strokeStyle = alpha(P.rim, 0.17); c.lineWidth = 2;
  for (let k = 0; k < h / 9; k++) { const yy = y - k * 9; c.beginPath(); c.moveTo(x - w, yy); c.quadraticCurveTo(x + (lean * k * 9) / h, yy + 9, tx + w * 1.4, yy - 4); c.stroke(); }
  c.restore(); crown(S, c, tx, ty + 4, 118 * s, 23 * s);
  c.strokeStyle = P.leaf[2]; c.lineWidth = 3.4 * s; // đọt non cuộn tròn
  for (const d of [-1, 1]) { c.beginPath(); for (let a = 0; a < 7; a += 0.3) { const r = (7.4 - a) * 1.25 * s; c.lineTo(tx + d * (7 * s + Math.cos(a) * r), ty - 26 * s + Math.sin(a) * r); } c.stroke(); }
}
function cycad(S, c, x, y, s) {
  const { P } = S, p = new Path2D(), w = 19 * s, h = 33 * s;
  p.moveTo(x - w * 0.9, y); p.bezierCurveTo(x - w * 1.35, y - h * 0.5, x - w * 0.9, y - h, x, y - h); p.bezierCurveTo(x + w * 0.9, y - h, x + w * 1.35, y - h * 0.5, x + w * 0.9, y); p.closePath();
  crown(S, c, x, y - h + 4, 82 * s, 13 * s, 0.75); lit(c, p, P.leaf[0], mix(P.near, P.rim, 0.5), 2.4, 2.4);
  c.save(); c.clip(p); c.strokeStyle = alpha(P.rim, 0.24); c.lineWidth = 1.6;
  for (let k = -5; k < 6; k++) { const o = x + k * 9 * s; c.beginPath(); c.moveTo(o - h, y); c.lineTo(o + h * 0.4, y - h * 1.4); c.moveTo(o + h, y); c.lineTo(o - h * 0.4, y - h * 1.4); c.stroke(); }
  c.restore();
}
/* cỏ tháp bút */
function horsetails(S, c, x, n, h, seed) {
  const { P, gy } = S, R = seeded(seed * 97);
  for (let i = 0; i < n; i++) {
    const px = x + (i - n / 2) * 13 + R() * 7, tall = h * (0.5 + R() * 0.55), lean = (R() - 0.5) * 24, seg = 9 + R() * 2, N = Math.floor(tall / seg); c.strokeStyle = P.leaf[i % 3 === 2 ? 2 : i % 2];
    for (let k = 0; k < N; k++) {
      const t = k / N, X = px + lean * t * t, Y = gy + 4 - k * seg; c.lineWidth = Math.max(1.6, 6.4 * (1 - t * 0.75)); c.beginPath(); c.moveTo(X, Y); c.lineTo(px + lean * ((k + 1) / N) ** 2, Y - seg + 1.6); c.stroke(); if (k < 2) continue;
      const L = 21 * (1 - t) + 4; c.lineWidth = 1.5; for (const s of [-1, 1]) for (const q of [0.5, 1]) { c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + s * L * q * 0.7, Y - 1, X + s * L * q, Y - 9 * q - 3); c.stroke(); }
    }
    ellipse(c, px + lean, gy + 1 - N * seg, 3, 7); c.fillStyle = P.leaf[2]; c.fill();
  }
}
/* bạch quả lá vàng */
function ginkgo(S, c, x, y, h, seed) {
  const { P, u, W } = S, G3 = P.gold || ['#3f8f4a', '#74c052', '#b7e36a'], R = seeded(seed * 71), s = x < W / 2 ? 1 : -1, tips = []; c.strokeStyle = P.near;
  const branch = (bx, by, a, L, w, d) => {
    const ex = bx + Math.cos(a) * L, ey = by + Math.sin(a) * L; c.lineWidth = w; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + Math.cos(a - 0.25) * L * 0.5, by + Math.sin(a - 0.25) * L * 0.5, ex, ey); c.stroke();
    if (d > 0) for (let i = 0; i < 3; i++) branch(ex, ey, a + (i - 1) * 0.55 + (R() - 0.5) * 0.35, L * 0.68, w * 0.56, d - 1); if (d < 2) tips.push([ex, ey]);
  };
  branch(x, y, -Math.PI / 2 + s * 0.1, h * 0.42, 26 * u, 3);
  const blobs = (k, dx, dy, z, a) => { c.fillStyle = k; c.globalAlpha = a; for (const [tx, ty] of tips) { ellipse(c, tx + dx, ty + dy, 25 * u * z, 19 * u * z); c.fill(); } c.globalAlpha = 1; };
  blobs(G3[0], 3, 6, 1.12, 1); blobs(G3[1], 0, 0, 0.95, 0.95); blobs(G3[2], s * 5, -7, 0.55, 0.75);
  for (let i = 0; i < 150; i++) { const [tx, ty] = tips[(R() * tips.length) | 0]; fan(c, tx + (R() - 0.5) * 62 * u, ty + (R() - 0.5) * 46 * u, (5 + R() * 4) * u, R() * TAU, G3[(R() * 3) | 0]); }
}
function fan(c, x, y, r, a, col) {
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0, r * 0.9); c.quadraticCurveTo(-r * 0.4, 0, -r, -r * 0.35); c.quadraticCurveTo(-r * 0.5, -r, 0, -r * 0.45);
  c.quadraticCurveTo(r * 0.5, -r, r, -r * 0.35); c.quadraticCurveTo(r * 0.4, 0, 0, r * 0.9); c.fill(); c.restore();
}
/* cây cháy trụi; ban ngày thì hồi sinh thành dương xỉ thân gỗ */
function deadTree(S, c, x, y, h, seed) {
  const { P, u, W } = S, s = x < W / 2 ? 1 : -1; if (S.day) { treeFern(S, c, x, y, h * 0.85, s * 26, 1); return; }
  const tree = (k, dx) => {
    const R = seeded(seed * 41); c.strokeStyle = k;
    const b = (bx, by, a, L, w, d) => {
      const ex = bx + Math.cos(a) * L, ey = by + Math.sin(a) * L; c.lineWidth = w; c.beginPath(); c.moveTo(bx + dx, by); c.quadraticCurveTo(bx + dx + Math.cos(a + 0.3) * L * 0.55, by + Math.sin(a + 0.3) * L * 0.55, ex + dx, ey); c.stroke();
      if (d > 0) for (let i = 0; i < 2 + (R() > 0.5); i++) b(ex, ey, a + (R() - 0.5) * 1.7, L * (0.5 + R() * 0.25), w * 0.55, d - 1);
    };
    b(x, y, -Math.PI / 2 + s * 0.12, h * 0.46, 21 * u, 4);
  };
  tree(mix(P.near, P.rim, 0.6), s * 2); tree(P.near, 0);
}
/* ---------- Xương ---------- */
/* bộ xương cổ dài, đứng giữa rừng */
function longneck(S, c, x, y, s, flip) {
  const { P } = S, bone = mix(P.bone, P.haze, 0.32), dark = mix(P.mid, bone, 0.35), A = [[-215, 2], [-150, -22], [-110, -88], [-52, -98]], B = [[-52, -98], [-20, -106], [14, -104], [44, -92]], N = [[44, -92], [92, -72], [92, -188], [146, -206]];
  const bez = (p, t) => { const m = 1 - t; return [0, 1].map((i) => m * m * m * p[0][i] + 3 * m * m * t * p[1][i] + 3 * m * t * t * p[2][i] + t * t * t * p[3][i]); };
  c.save(); c.translate(x, y); c.scale(flip ? -s : s, s);
  for (const [k, o] of [[dark, 2.5], [bone, 0]]) {
    c.strokeStyle = c.fillStyle = k; c.save(); c.translate(o, o);
    [[A, 24], [B, 13], [N, 21]].forEach(([p, n], j) => {
      for (let i = 0; i <= n; i++) {
        const t = i / n, [bx, by] = bez(p, t), [nx, ny] = bez(p, t + 0.02), z = j === 0 ? 0.35 + t * 0.75 : j === 2 ? 1 - t * 0.35 : 1.15;
        c.save(); c.translate(bx, by); c.rotate(Math.atan2(ny - by, nx - bx)); c.beginPath(); c.roundRect(-3.4 * z, -4.4 * z, 6.8 * z, 8.8 * z, 2.4); c.fill(); c.lineWidth = 2.4 * z; c.beginPath(); c.moveTo(0, 0); c.lineTo(-2.5, -11 * z); c.stroke(); c.restore();
      }
    });
    c.lineWidth = 4.2; for (let i = 0; i < 9; i++) { const [bx, by] = bez(B, 0.08 + i * 0.105), L = 74 - Math.abs(i - 4.6) * 7; c.beginPath(); c.moveTo(bx, by); c.bezierCurveTo(bx - 17, by + L * 0.3, bx - 13, by + L * 0.8, bx + 7, by + L); c.stroke(); }
    const leg = (lx, ly, kx, ky, fx) => { c.lineWidth = 9; c.beginPath(); c.moveTo(lx, ly); c.lineTo(kx, ky); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(kx, ky); c.lineTo(fx, 0); c.stroke(); for (const [ax, ay, r] of [[lx, ly, 7], [kx, ky, 6.5], [fx, -1, 6]]) { ellipse(c, ax, ay, r, r * 0.85); c.fill(); } };
    leg(-54, -84, -42, -42, -50); leg(38, -80, 30, -40, 40); ellipse(c, -54, -88, 17, 10, -0.4); c.fill();
    c.translate(150, -208); c.rotate(0.35); c.beginPath(); c.moveTo(-10, -9); c.quadraticCurveTo(2, -16, 12, -8); c.quadraticCurveTo(27, -5, 30, 2); c.lineTo(8, 5); c.lineTo(-9, 5); c.closePath(); c.fill(); c.lineWidth = 3; c.beginPath(); c.moveTo(-6, 9); c.lineTo(25, 9); c.stroke(); c.restore();
  }
  c.fillStyle = dark; ellipse(c, 153, -210, 3.4, 3.4); c.fill(); c.restore();
}
const SKULL = new Path2D('M-95-20C-106-70-80-112-40-113C-10-117 10-100 40-98C82-92 106-74 107-50C108-36 101-29 92-27L-28-22C-40-9-62 0-80-4Z');
/* ---------- Mặt đất cắt ngang ---------- */
/* 0 ốc cúc, 1 xương, 2 bọ ba thuỳ, 3 lá in, 4 dấu chân, 5 sọ nhỏ */
function fossil(c, kind, x, y, s, rot, col, dark) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.strokeStyle = c.fillStyle = col;
  if (kind === 0) {
    c.lineWidth = 6.4; c.beginPath(); for (let a = 0.6; a < 15; a += 0.2) c.lineTo(Math.cos(a) * a * 1.12, Math.sin(a) * a * 1.12); c.stroke(); c.strokeStyle = dark; c.lineWidth = 1.1;
    for (let a = 5; a < 15; a += 0.34) { const r = a * 1.12; c.beginPath(); c.moveTo(Math.cos(a) * (r - 3), Math.sin(a) * (r - 3)); c.lineTo(Math.cos(a) * (r + 3), Math.sin(a) * (r + 3)); c.stroke(); }
  } else if (kind === 1) {
    c.lineWidth = 6; c.beginPath(); c.moveTo(-15, 0); c.lineTo(15, 0); c.stroke(); for (const e of [-1, 1]) for (const f of [-1, 1]) { ellipse(c, e * 17, f * 3.6, 5, 4.4); c.fill(); }
  } else if (kind === 2) {
    ellipse(c, 0, 0, 10, 15); c.fill(); c.strokeStyle = dark; c.lineWidth = 1.2; for (let k = -2; k < 5; k++) { c.beginPath(); c.moveTo(-9, k * 3); c.quadraticCurveTo(0, k * 3 + 2.4, 9, k * 3); c.stroke(); }
    c.beginPath(); c.moveTo(-3, -7); c.lineTo(-3, 13); c.moveTo(3, -7); c.lineTo(3, 13); c.stroke(); c.fillStyle = dark; ellipse(c, -5, -9, 1.7, 1.7); c.fill(); ellipse(c, 5, -9, 1.7, 1.7); c.fill();
  } else if (kind === 3) frond(c, -20, 0, 42, 0, 0.35, 11, col, 13);
  else if (kind === 4) {
    for (const [a, L] of [[-0.6, 15], [0, 19], [0.6, 15]]) { c.save(); c.rotate(a); c.beginPath(); c.moveTo(-3.4, 2); c.quadraticCurveTo(-4.6, -L * 0.6, 0, -L); c.quadraticCurveTo(4.6, -L * 0.6, 3.4, 2); c.fill(); c.restore(); } ellipse(c, 0, 4, 6.4, 5); c.fill();
  } else {
    c.scale(0.21, 0.21); c.fill(SKULL); c.fillStyle = dark; ellipse(c, -38, -76, 17, 20); c.fill(); ellipse(c, 17, -65, 18, 13); c.fill(); c.fillStyle = col; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(-20 + i * 12, -26); c.lineTo(-14 + i * 12, -6); c.lineTo(-9 + i * 12, -26); c.fill(); }
  }
  c.restore();
}

function paintGround(S, tombs) {
  const { ground: c, W, H, gy, P } = S, R = seeded(123 + S.name.length * 7), n = wave(66), room = H - gy; c.fillStyle = vgrad(c, gy, H, P.soil[0], P.soil[1]); c.fillRect(-PAD, gy - 3, W + PAD * 2, room + 3);
  for (let k = 0; k < 2; k++) { // tầng địa chất
    const y = gy + 34 + k * ((room - 20) / 2); c.fillStyle = alpha(P.soil[1], 0.3); c.beginPath(); c.moveTo(-PAD, y);
    for (let x = -PAD; x <= W + PAD; x += 18) c.lineTo(x, y + (n(x * 0.011 + k * 9 + 5) - 0.5) * 18); for (let x = W + PAD; x >= -PAD; x -= 18) c.lineTo(x, y + 12 + (n(x * 0.013 + k * 5 + 5) - 0.5) * 17); c.fill();
  }
  for (let i = 0; i < W / 70; i++) { const r = 2 + R() * 6; c.fillStyle = alpha(i % 2 ? mix(P.soil[0], P.rim, 0.3) : P.soil[1], 0.6); ellipse(c, R() * W, gy + 30 + R() * (room - 34), r * 1.35, r, R()); c.fill(); }
  if (P.cracks) { // khe nứt dung nham
    for (const [w, col, b] of [[5, '#a8331f', 10], [1.8, '#e07a3e', 0]]) {
      const Q = seeded(8); c.shadowColor = '#ff5a1f'; c.shadowBlur = b * S.q; c.strokeStyle = alpha(col, 0.9); c.lineWidth = w;
      for (let k = 0; k < W / 420; k++) { let x = (k + Q()) * 420, y = gy + 18; c.beginPath(); c.moveTo(x, y); while (y < H) { x += (Q() - 0.5) * 38; y += 9 + Q() * 16; c.lineTo(x, y); if (Q() > 0.7) { c.lineTo(x + (Q() - 0.5) * 34, y + 9); c.moveTo(x, y); } } c.stroke(); }
    }
    c.shadowBlur = 0;
  }
  const fc = alpha(mix(P.bone, P.soil[0], 0.62), 0.8), fd = mix(P.soil[1], P.soil[0], 0.4);
  for (let x = 46 + R() * 40, k = (R() * 6) | 0; x < W - 24; x += 300 + R() * 160, k++) fossil(c, k % 6, x, gy + 40 + R() * Math.max(6, room - 66), 0.9 + R() * 0.35, (R() - 0.5) * (k % 6 === 5 ? 0.5 : 2.2), fc, fd);
  const turf = new Path2D(); turf.moveTo(-PAD, gy - 3); // thảm cỏ
  for (let x = -PAD; x <= W + PAD; x += 7) turf.lineTo(x, gy - 3 + (n(x * 0.05 + 9) - 0.5) * 3); for (let x = W + PAD; x >= -PAD; x -= 7) turf.lineTo(x, gy + 11 + n(x * 0.045 + 30, 3) * 17); turf.closePath();
  c.save(); c.translate(0, 5); c.fillStyle = alpha(P.soil[1], 0.55); c.fill(turf); c.restore(); lit(c, turf, vgrad(c, gy - 4, gy + 24, P.grass[0], P.grass[1]), mix(P.grass[0], '#ffffff', 0.22), 0, 2);
  const cols = [P.grass[1], mix(P.grass[0], P.grass[1], 0.5), P.grass[0], mix(P.grass[0], P.rim, 0.4)];
  for (let i = 0; i < (W / 9) * P.blades; i++) { const x = R() * (W + 40) - 20, h = 4 + R() * R() * 9, l = (R() - 0.5) * 9; c.fillStyle = cols[(R() * 4) | 0]; c.beginPath(); c.moveTo(x - 1.7, gy + 2); c.quadraticCurveTo(x + l * 0.2, gy - h * 0.6, x + l, gy - h); c.quadraticCurveTo(x + l * 0.4 + 1.6, gy - h * 0.5, x + 1.9, gy + 2); c.fill(); }
  for (let i = 0; i < 6 * P.blades; i++) { const x = i % 2 ? W * (1 - R() * 0.1) : W * R() * 0.1, s = 0.7 + R() * 0.6; for (const [a, z] of [[-2.7, 0.8], [-2.15, 1], [-1.57, 0.95], [-1, 1], [-0.45, 0.8]]) frond(c, x, gy + 1, 31 * s * z, a, (a + 1.57) * 0.9, 7 * s, cols[(R() * 3) | 0], 10); }
  tombs.forEach(([fx, name, joke]) => tomb(S, c, clamp(W * fx, 62, W - 62), name, joke, fx < 0.5 ? -0.06 : 0.05));
}
/* bia mộ họ hàng, kèm lý do ra đi */
function tomb(S, c, x, name, joke, tilt) {
  const { gy, P } = S, w = 66, h = 70, R = seeded(name.length * 37), line = mix(P.near, '#000000', 0.25), st = mix(mix('#b8aeb0', P.haze, 0.22), P.near, S.day ? 0.05 : 0.2), ink = mix(line, st, 0.12), p = new Path2D();
  p.moveTo(-w / 2 - 2, 4); p.lineTo(-w / 2 + 1, -h * 0.55); p.quadraticCurveTo(-w / 2 + 3, -h * 0.94, -w * 0.12, -h); p.quadraticCurveTo(w * 0.32, -h * 1.02, w / 2 - 2, -h * 0.66); p.lineTo(w / 2 + 2, 4); p.closePath();
  c.save(); c.translate(x, gy + 3); c.rotate(tilt); c.strokeStyle = line; c.lineWidth = 5; c.stroke(p); lit(c, p, vgrad(c, -h, 0, st, mix(st, line, 0.35)), mix(st, P.rim, 0.75), 2.5, 3);
  c.save(); c.clip(p); c.strokeStyle = alpha(line, 0.35); c.lineWidth = 1.6; c.beginPath(); c.moveTo(w * 0.32, -h); c.lineTo(w * 0.2, -h * 0.78); c.lineTo(w * 0.33, -h * 0.66); c.stroke(); c.restore();
  fossil(c, 4, 0, -h + 19, 0.5, 0, ink, line); c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.font = `900 ${name.length > 7 ? 11 : 12.5}px "Segoe UI", system-ui, sans-serif`; c.fillText(name, 0, -31); c.font = 'italic 700 8.6px "Segoe UI", system-ui, sans-serif'; c.fillText(joke, 0, -19.5);
  for (let i = 0; i < 9; i++) { c.fillStyle = P.grass[(i + 1) % 2]; ellipse(c, -w / 2 + R() * 16 + (i % 3 === 0 ? 46 : 0), -R() * 7, 4 + R() * 4, 3 + R() * 2); c.fill(); }
  if (S.day) for (const dx of [-w / 2 - 7, w / 2 + 6]) { // ban ngày có hoa viếng
    c.strokeStyle = '#3f8f45'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(dx, 2); c.lineTo(dx, -17); c.stroke(); c.fillStyle = dx < 0 ? '#ff8fb0' : '#ffd95a'; for (let k = 0; k < 5; k++) { ellipse(c, dx + Math.cos(k * 1.257) * 4.8, -20 + Math.sin(k * 1.257) * 4.8, 3.6, 3.6); c.fill(); } c.fillStyle = '#fff6d0'; ellipse(c, dx, -20, 3, 3); c.fill();
  }
  c.restore();
}

/* ---------- Ráp cảnh ---------- */
function buildScene(name, mode, W, H, gy, q) {
  const T = THEMES[name], P = mode === 'night' ? T.night : mode === 'day' ? DAY : MORNING;
  const S = { name, P, W, H, gy, q, u: clamp(Math.min(H / 720, 0.5 + W / 1700), 0.74, 1.4), day: mode !== 'night', };
  for (const k of ['sky', 'far', 'mid', 'near', 'ground']) S[k] = sheet(W, H, q);
  paintSky(S); T.build(S); paintGround(S, T.tombs);

  const L = 250, leaf = document.createElement('canvas'); leaf.width = Math.ceil(L * 1.1 * q); leaf.height = Math.ceil(130 * q);
  const f = leaf.getContext('2d'); f.scale(q, q); f.lineCap = 'round'; frond(f, 6, 42, L, -0.06, 0.62, 46, mix(P.front, P.leaf[1], 0.16), 26); S.leaf = { cv: leaf, w: L * 1.1, h: 130 };

  const fog = document.createElement('canvas'), R = seeded(31); fog.width = 1024; fog.height = 150; const g = fog.getContext('2d');
  for (let i = 0; i < 46; i++) {
    const x = R() * 1024, y = 50 + R() * 60, r = 40 + R() * 70, a = 0.05 + R() * 0.12;
    for (const o of [-1024, 0, 1024]) { const z = g.createRadialGradient(0, 0, 0, 0, 0, r); z.addColorStop(0, alpha(P.haze, a)); z.addColorStop(1, alpha(P.haze, 0)); g.save(); g.translate(x + o, y); g.scale(2.1, 0.6); g.fillStyle = z; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); }
  }
  S.fog = fog; return S;
}

function put(c, L, S, off = 0) { c.drawImage(L.canvas, -PAD + off, 0, S.W + PAD * 2, S.H); }
function fogBand(c, S, y, h, speed, t, a) {
  const w = Math.max(900, S.W * 0.9), o = (((t * speed) % w) + w) % w; c.save(); c.globalAlpha *= a; for (let x = -o; x < S.W; x += w) c.drawImage(S.fog, x, y, w, h); c.restore();
}
/* Thằn lằn bay. Về mặt kỹ thuật thì không phải khủng long. */
function pterosaur(c, x, y, s, t, col) {
  const f = Math.sin(t * 5) * (Math.sin(t * 0.7) > -0.2 ? 1 : 0.15); c.save(); c.translate(x, y - f * 3 * s); c.scale(s, s); c.fillStyle = col;
  for (const d of [-1, 1]) { c.beginPath(); c.moveTo(0, -2); c.quadraticCurveTo(d * 13, -9 - f * 9, d * 21, -5 - f * 11); c.quadraticCurveTo(d * 34, -5 - f * 13, d * 47, 5 - f * 17); c.quadraticCurveTo(d * 27, 1 - f * 6, d * 17, 6 - f * 3); c.quadraticCurveTo(d * 8, 4, 0, 6); c.fill(); }
  c.beginPath(); c.moveTo(-9, 5); c.quadraticCurveTo(-2, -5, 9, -4); c.quadraticCurveTo(14, -11, 5, -15); c.quadraticCurveTo(17, -13, 20, -7); c.lineTo(35, -2); c.lineTo(18, -1); c.quadraticCurveTo(8, 5, -9, 5); c.fill(); c.restore();
}

function birds(c, S, t) {
  const { W, gy, P, u } = S, fly = mix(P.far, P.near, 0.5);
  for (let i = 0; i < 3; i++) {
    const x = ((t * (15 + i * 7) + i * 470) % (W + 300)) - 150; c.save(); if (i === 1) { c.translate(W, 0); c.scale(-1, 1); }
    pterosaur(c, x, gy * (0.2 + i * 0.12) + Math.sin(t * 0.5 + i) * 16, (0.42 + i * 0.17) * u, t + i * 3, fly); c.restore();
  }
}
/* pan: -1..1 theo vị trí khủng long, lớp càng xa trượt càng nhiều */
function drawScene(c, S, t, pan = 0, live = true) {
  const { gy, u } = S; put(c, S.sky, S, pan * -10); if (live && S.day) birds(c, S, t);
  put(c, S.far, S, pan * -8); fogBand(c, S, gy - 250 * u, 190 * u, 5, t, 0.5); put(c, S.mid, S, pan * -5); put(c, S.near, S, pan * -3); put(c, S.ground, S);
}
/* lá dương xỉ tiền cảnh, đung đưa ở hai góc trên */
function drawFront(c, S, t) {
  const { W, leaf } = S, z = clamp(W / 1100, 0.62, 1);
  for (const d of [1, -1]) { c.save(); if (d < 0) { c.translate(W, 0); c.scale(-1, 1); } c.translate(-16, -34); c.rotate(0.6 + Math.sin(t * 0.7 + d) * 0.03); c.scale(0.8 * z, 0.8 * z); c.drawImage(leaf.cv, -6, -42, leaf.w, leaf.h); c.restore(); }
}

/* gộp cả cảnh vào một canvas, dùng cho ảnh tĩnh: bầu trời lúc thắng, khung intro, ảnh trên bản đồ */
function flatScene(name, mode, W, H, gy, q) {
  const S = buildScene(name, mode, W, H, gy, q), cv = document.createElement('canvas'); cv.width = Math.ceil(W * q); cv.height = Math.ceil(H * q);
  const c = cv.getContext('2d'); c.scale(q, q); drawScene(c, S, 0, 0, false); S.flat = cv; for (const k of ['sky', 'far', 'mid', 'near', 'ground']) S[k] = null;
  return S;
}

/* ---------- Đá ---------- */
const ROCK_LOOK = { // sáng, giữa, tối, viền
  rock: ['#b98071', '#86524f', '#55303f', '#2a1424'], heavy: ['#a9b4c6', '#66708a', '#363c56', '#171a2c'], fire: ['#3f4a72', '#262c4e', '#141833', '#0a0c1f'],
  split: ['#d3a06a', '#9a6440', '#5f3a34', '#2c1520'], sneaky: ['#c79be6', '#8a5cb8', '#54347e', '#22113c'], shard: ['#d3a06a', '#9a6440', '#5f3a34', '#2c1520'], boss: ['#8d5a5c', '#5c3142', '#2e1428', '#12060f'],
};
function paintRock(seed, px = 160, kind = 'rock') {
  const R = seeded(seed * 991), cv = document.createElement('canvas'), boss = kind === 'boss', [a, b, d, line] = ROCK_LOOK[kind], path = new Path2D(), n = kind === 'shard' ? 7 : boss ? 26 : 11;
  cv.width = cv.height = px; const c = cv.getContext('2d'); c.scale(px / 160, px / 160); c.translate(80, 80);
  for (let i = 0; i < n; i++) { const t = (i / n) * TAU, r = boss ? 63 + R() * 8 : 60 + R() * 12; path.lineTo(Math.cos(t) * r, Math.sin(t) * r); } path.closePath();
  c.lineJoin = c.lineCap = 'round'; c.strokeStyle = line; c.lineWidth = boss ? 5 : 13; c.stroke(path);
  const g = c.createRadialGradient(-20, -24, 8, 0, 0, 78); g.addColorStop(0, a); g.addColorStop(0.55, b); g.addColorStop(1, d); c.fillStyle = g; c.fill(path); c.save(); c.clip(path);
  for (let i = 0; i < (boss ? 16 : kind === 'sneaky' ? 0 : 6); i++) { // hố
    const t = R() * TAU, e = R() * (boss ? 66 : 46), r = (boss ? 4 : 7) + R() * (kind === 'heavy' ? 15 : boss ? 7 : 12), x = Math.cos(t) * e, y = Math.sin(t) * e;
    c.fillStyle = alpha(line, 0.5); ellipse(c, x, y, r, r * 0.86); c.fill(); c.fillStyle = alpha(a, 0.3); ellipse(c, x + 2, y + 3, r * 0.76, r * 0.6); c.fill();
  }
  const veins = (cols, m, w) => { // vết nứt phát sáng
    for (const [k, col, blur] of cols) {
      const Q = seeded(seed * 17 + 3); c.shadowColor = col; c.shadowBlur = blur; c.strokeStyle = col; c.lineWidth = w * k;
      for (let i = 0; i < m; i++) { let t = (i / m) * TAU + Q() * 0.5, r = 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(t) * r, Math.sin(t) * r); while (r < 74) { r += 13 + Q() * 9; t += (Q() - 0.5) * 0.7; c.lineTo(Math.cos(t) * r, Math.sin(t) * r); } c.stroke(); }
    }
    c.shadowBlur = 0;
  };
  if (kind === 'fire') veins([[1, '#2f7dff', 12], [0.55, '#6fe0ff', 6], [0.2, '#f2ffff', 0]], 6, 9);
  if (kind === 'split') veins([[1, line, 0], [0.5, '#ffd24a', 10]], 3, 11);
  if (boss) veins([[1, '#ff4a1c', 12], [0.45, '#ffc04a', 0]], 9, 3.2);
  if (kind === 'heavy') { c.strokeStyle = alpha('#dfe7f5', 0.5); c.lineWidth = 3; for (const [x, y, w] of [[-34, -30, 22], [10, -44, 16], [-46, 4, 12]]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y - 6); c.stroke(); } }
  c.restore(); return cv;
}
