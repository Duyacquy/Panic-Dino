'use strict';

/* Mọi thứ được vẽ trong lúc chơi. */
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const FONT = '"Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
const INK = '#2e1a12', BONE = '#fbefd5';

/* ---------- Khung hình ---------- */
let sceneTimer = 0;
function buildLevelScene() {
  clearTimeout(sceneTimer); sceneTimer = 0;
  const q = Math.min(V.scale * V.dpr, 2200 / V.W), name = level().theme; // chặn độ phân giải để đỡ tốn bộ nhớ
  V.scene = buildScene(name, 'night', V.W, V.H, V.gy, q);
  V.day = flatScene(name, 'day', V.W, V.H, V.gy, q);
}
function resize() {
  const cw = window.innerWidth || 1280, ch = window.innerHeight || 720;
  const base = Math.min(cw, ch) < 520 ? 520 : 720;
  V.scale = Math.min(cw, ch) / base;
  const oldW = V.W, oldG = V.gy;
  V.W = cw / V.scale; V.H = ch / V.scale;
  V.dpr = Math.min(window.devicePixelRatio || 1, 2);
  V.gy = V.H - Math.max(84, V.H * 0.145);
  V.room = clamp(V.W / 1000, 0.6, 1); // màn hẹp ít chỗ né nên nới tay một chút
  canvas.width = Math.round(cw * V.dpr); canvas.height = Math.round(ch * V.dpr);
  if (!V.scene) buildLevelScene(); else { clearTimeout(sceneTimer); sceneTimer = setTimeout(buildLevelScene, 140); } // đang kéo cửa sổ thì co giãn tạm cảnh cũ
  if (G.mode === 'intro') Intro.layout();
  const kx = V.W / oldW;
  dino.x *= kx; for (const k of ['meteors', 'craters', 'fires', 'nests', 'minis']) G[k].forEach((o) => { o.x *= kx; });
  if (G.boss) { const b = G.boss, n = makeBoss(), d = bossDepth(b); Object.assign(b, { r: n.r, home: n.home, speed: n.speed, y: lerp(n.home, V.gy - n.r * 0.86, d) }); }
}
window.addEventListener('resize', resize);

/* ---------- Phông nền ---------- */
function backdrop(c, pan, dawn = 0) {
  const S = V.scene; c.save(); c.scale(V.W / S.W, V.H / S.H); if (dawn < 1) drawScene(c, S, G.clock, pan);
  if (dawn > 0) { c.globalAlpha = dawn; c.drawImage(V.day.flat, 0, 0, V.day.W, V.day.H); birds(c, V.day, G.clock); }
  c.restore();
}
function foreground(c, dawn = 0) {
  const S = V.scene; c.save(); c.scale(V.W / S.W, V.H / S.H); if (dawn < 1) drawFront(c, S, G.clock); if (dawn > 0) { c.globalAlpha = dawn; drawFront(c, V.day, G.clock); } c.restore();
}

/* ---------- Nhóc khủng long: quầng sáng và viền trắng để không bao giờ lẫn vào nền ---------- */
const HERO = { w: 300, h: 300, a: document.createElement('canvas'), b: document.createElement('canvas') };
function drawHero(c, d = dino) {
  const q = V.scale * V.dpr, { w, h, a, b } = HERO, W = Math.ceil(w * q), H = Math.ceil(h * q), ox = d.x - w / 2, oy = V.gy - d.y - 232; if (a.width !== W || a.height !== H) { a.width = b.width = W; a.height = b.height = H; }
  const g = c.createRadialGradient(d.x, V.gy - 58, 10, d.x, V.gy - 58, 170); g.addColorStop(0, 'rgba(255,240,200,.34)'); g.addColorStop(0.5, 'rgba(255,240,200,.13)'); g.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = g; c.fillRect(d.x - 170, V.gy - 228, 340, 232);
  c.fillStyle = 'rgba(12,4,16,.45)'; ellipse(c, d.x, V.gy + 4, 40 * clamp(1 - d.y / 240, 0.35, 1), 8); c.fill();
  const A = a.getContext('2d'), B = b.getContext('2d'); A.setTransform(1, 0, 0, 1, 0, 0); A.clearRect(0, 0, W, H); A.setTransform(q, 0, 0, q, -ox * q, -oy * q); d.draw(A, V.gy, false);
  B.globalCompositeOperation = 'source-over'; B.clearRect(0, 0, W, H); B.drawImage(a, 0, 0); B.globalCompositeOperation = 'source-in'; B.fillStyle = '#fffaf0'; B.fillRect(0, 0, W, H);
  for (let i = 0; i < 12; i++) c.drawImage(b, ox + Math.cos((i / 12) * TAU) * 4.4, oy + Math.sin((i / 12) * TAU) * 4.4, w, h); c.drawImage(a, ox, oy, w, h);
}

/* ---------- Tiện ích vẽ ---------- */
function text(c, s, x, y, size, fill, line, lw = 5, align = 'center') {
  c.font = `900 ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (line) { c.strokeStyle = line; c.lineWidth = lw; c.strokeText(s, x, y); }
  c.fillStyle = fill; c.fillText(s, x, y);
}
function heartPath(c, x, y, r) { c.beginPath(); c.moveTo(x, y + r * 0.95); c.bezierCurveTo(x - r * 1.7, y - r * 0.25, x - r * 0.8, y - r * 1.25, x, y - r * 0.42); c.bezierCurveTo(x + r * 0.8, y - r * 1.25, x + r * 1.7, y - r * 0.25, x, y + r * 0.95); c.closePath(); }

/* ---------- Đá ---------- */
const FLAME = { hot: ['#ff4a2e', '#ff9838', '#ffe37d'], thrown: ['#ffc53a', '#ffec94', '#ffffff'], sneaky: ['#a43cf0', '#d98bff', '#fbe6ff'], blue: ['#2a63ff', '#4fc4ff', '#dcffff'], grey: ['#ff6a3a', '#ffb25a', '#ffe9a8'] };
function drawMeteor(c, m) {
  if (m.kind === 'egg') { drawEgg(c, m); return; }
  if (m.kind === 'amber') { drawAmber(c, m); return; }
  const K = KINDS[m.kind || 'rock'], sp = Math.hypot(m.vx, m.vy), t = G.clock * 20 + m.seed, heavy = m.kind === 'heavy';
  const ang = m.held ? -Math.PI / 2 : Math.atan2(-m.vy, -m.vx);
  const L = m.r * ((m.held ? 2 : 2 + Math.min(2.2, sp / 330)) - (heavy ? 0.45 : 0));
  const cols = m.kind === 'fire' ? FLAME.blue : m.kind === 'sneaky' && !m.thrown ? FLAME.sneaky : m.thrown ? FLAME.thrown : heavy ? FLAME.grey : FLAME.hot;
  let ox = 0; if (m.kind === 'split' && !m.held && !m.thrown) ox = Math.sin(t * 3) * 4 * clamp((m.y / V.gy - CFG.splitAt + 0.2) / 0.2, 0, 1); // rung trước khi vỡ
  c.save(); c.translate(m.x + ox, m.y); c.save(); c.rotate(ang);
  for (let i = 0; i < 3; i++) {
    const R = m.r * (1.24 - i * 0.12), l = L * (1.15 - i * 0.27) + Math.sin(t + i * 2) * m.r * 0.18, w = Math.sin(t * 0.7 + i) * m.r * 0.22;
    c.globalAlpha = i === 0 ? 0.85 : 0.95; c.fillStyle = cols[i]; c.beginPath(); c.arc(0, 0, R, Math.PI / 2, -Math.PI / 2);
    c.quadraticCurveTo(l * 0.45, -R * 0.95, l, w); c.quadraticCurveTo(l * 0.45, R * 0.95, 0, R); c.fill();
  }
  c.restore(); c.globalAlpha = 1; c.rotate(m.rot);
  const s = (m.r * 2 * 160) / 138; c.drawImage(m.img, -s / 2, -s / 2, s, s); c.restore();
  if (m.kind === 'sneaky') smirk(c, m, ox);
  if (m.held) holdRing(c, m, 1 - m.holdT / K.hold);
}
/* mặt gian của đá tinh ranh; bị tóm thì hết cười */
function smirk(c, m, ox) {
  const line = '#1c0a2c', lx = clamp((dino.x - m.x) / 200, -1, 1) * 3; c.save(); c.translate(m.x + ox, m.y); c.scale(m.r / 24, m.r / 24); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = line;
  for (const d of [-1, 1]) {
    c.save(); ellipse(c, d * 9.5, -4, 7, 7.6); c.fillStyle = '#fff6e0'; c.fill(); c.lineWidth = 2.4; c.stroke(); c.clip(); c.fillStyle = line; ellipse(c, d * 9.5 + lx, m.held ? -4 : -2, m.held ? 1.8 : 3.2, m.held ? 1.8 : 3.4); c.fill();
    if (!m.held) { c.fillStyle = '#8a5cb8'; c.beginPath(); c.moveTo(d * 9.5 - 9, -14); c.lineTo(d * 9.5 + 9, -14); c.lineTo(d * 9.5 + 9, d > 0 ? -7 : -3.5); c.lineTo(d * 9.5 - 9, d > 0 ? -3.5 : -7); c.fill(); c.stroke(); } c.restore();
  }
  c.lineWidth = 2.6; c.beginPath(); if (m.held) { ellipse(c, 0, 12, 4, 5); c.fillStyle = '#5a1440'; c.fill(); } else { c.moveTo(-10, 8); c.quadraticCurveTo(2, 12, 12, 5); c.quadraticCurveTo(9, 18, -1, 16); c.quadraticCurveTo(-8, 14, -10, 8); c.fillStyle = '#fff6e0'; c.fill(); } c.stroke(); c.restore();
}
function holdRing(c, m, k) {
  c.lineCap = 'round'; c.lineWidth = 9; c.strokeStyle = 'rgba(40,20,14,.6)'; c.beginPath(); c.arc(m.x, m.y, m.r + 17, 0, TAU); c.stroke();
  c.lineWidth = 5; c.strokeStyle = k > 0.4 ? '#ffe27a' : '#ff5a4a'; c.beginPath(); c.arc(m.x, m.y, m.r + 17, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(k, 0, 1)); c.stroke();
}

/* ---------- Trứng ---------- */
const EGG = new Path2D('M0 25C-15 25-21 14-21 3C-21-13-11-27 0-27C11-27 21-13 21 3C21 14 15 25 0 25Z');
function eggBody(c, awake, t) {
  c.lineJoin = 'round'; c.strokeStyle = SKIN.line; c.lineWidth = 7; c.stroke(EGG); c.fillStyle = SKIN.shell; c.fill(EGG); c.save(); c.clip(EGG);
  c.fillStyle = SKIN.spot; for (const [x, y, r] of [[-13, -9, 6], [12, -15, 4.5], [15, 9, 6], [-9, 19, 5]]) { ellipse(c, x, y, r, r * 0.86); c.fill(); }
  c.fillStyle = 'rgba(120,70,60,.13)'; c.beginPath(); c.ellipse(7, 5, 21, 27, 0.2, 0, TAU); c.rect(40, -40, -80, 80); c.fill('evenodd'); c.restore();
  c.strokeStyle = c.fillStyle = SKIN.line; c.lineWidth = 2.6; c.lineCap = 'round';
  for (const d of [-1, 1]) { if (awake) { ellipse(c, d * 7, 1, 2.7, 3.4); c.fill(); } else { c.beginPath(); c.arc(d * 7, 0, 3.4, 0.3, Math.PI - 0.3); c.stroke(); } c.save(); c.fillStyle = SKIN.blush; c.globalAlpha *= 0.6; ellipse(c, d * 12, 6, 3.4, 2.2); c.fill(); c.restore(); }
  c.beginPath(); if (awake) c.ellipse(0, 8, 2.4, 2.8 + Math.sin(t * 9) * 0.6, 0, 0, TAU); else c.arc(0, 5.5, 2.4, 0.2, Math.PI - 0.2); c.stroke();
}
function drawEgg(c, m) {
  const k = m.r / 24; c.save(); c.translate(m.x, m.y);
  if (m.chute) {
    const g = c.createRadialGradient(0, 0, 6, 0, 0, 70); g.addColorStop(0, 'rgba(255,240,170,.55)'); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; c.fillRect(-70, -70, 140, 140);
    c.rotate(m.rot); c.strokeStyle = '#3d6b35'; c.lineWidth = 2; for (const x of [-42, -16, 16, 42]) { c.beginPath(); c.moveTo(x, -62); c.lineTo(x * 0.24, -18); c.stroke(); }
    c.beginPath(); c.moveTo(-54, -58); c.bezierCurveTo(-46, -104, 46, -104, 54, -58); for (let i = 0; i < 4; i++) c.quadraticCurveTo(54 - (i + 0.5) * 27, -72, 54 - (i + 1) * 27, -58); c.closePath();
    c.lineJoin = 'round'; c.strokeStyle = '#24482a'; c.lineWidth = 6; c.stroke(); c.fillStyle = vgrad(c, -95, -58, '#a6e06a', '#4f9f4a'); c.fill();
    c.strokeStyle = 'rgba(36,72,42,.55)'; c.lineWidth = 2; for (const x of [-27, 0, 27]) { c.beginPath(); c.moveTo(0, -92); c.quadraticCurveTo(x * 0.9, -84, x, -60); c.stroke(); }
  } else c.rotate(m.age * 9 * (m.held ? 0 : 1));
  c.scale(k, k); eggBody(c, !m.chute || !!m.held, G.clock); c.restore();
}
function drawNest(c, n) {
  const pop = clamp(n.t * 5, 0, 1), wob = Math.sin(n.t * 2.2) * 0.05; c.save(); c.translate(n.x, V.gy + 2); c.scale(0.86, 0.86); ellipse(c, 0, 1, 40, 7); c.fillStyle = 'rgba(30,10,34,.3)'; c.fill();
  const R = seeded(77 + Math.round(n.x)), twig = (y0) => { for (let i = 0; i < 13; i++) { const t = R() - 0.5; c.strokeStyle = ['#c98f45', '#8a5a2e', '#f0c070'][i % 3]; c.lineWidth = 3.4; c.beginPath(); c.moveTo(t * 60 - 13, y0 - R() * 6); c.quadraticCurveTo(t * 60, y0 - 6 - R() * 5, t * 60 + 14, y0 - R() * 6); c.stroke(); } };
  c.lineCap = 'round'; twig(-6); if (!n.hatched) { c.save(); c.translate(0, -25); c.rotate(wob); c.scale(pop, pop); eggBody(c, false, 0); c.restore(); } twig(0); c.restore();
}

/* ---------- Lửa dưới đất ---------- */
function drawFire(c, f) {
  const k = Math.min(1, f.t * 6) * clamp((CFG.burnTime - f.t) * 1.6, 0, 1), y = V.gy + 6; c.save();
  const g = c.createRadialGradient(f.x, y, 4, f.x, y, 90); g.addColorStop(0, `rgba(90,190,255,${0.45 * k})`); g.addColorStop(1, 'rgba(60,120,255,0)'); c.fillStyle = g; c.fillRect(f.x - 90, y - 90, 180, 130);
  for (const [i, col] of FLAME.blue.entries()) { c.fillStyle = col; c.beginPath(); c.moveTo(f.x - f.w * (1 - i * 0.16), y); for (let n = 0; n < 5; n++) { const w = f.w * (1 - i * 0.16) * 2, x0 = f.x - w / 2 + (w * n) / 5, h = (36 + 17 * Math.sin(G.clock * 13 + n * 2.1 + f.seed + i)) * k * (1 - i * 0.28) * (n === 2 ? 1.35 : 1); c.quadraticCurveTo(x0 + w * 0.02, y - h * 0.6, x0 + w / 10 + Math.sin(G.clock * 9 + n) * 4, y - h); c.quadraticCurveTo(x0 + w * 0.17, y - h * 0.5, x0 + w / 5, y); } c.closePath(); c.fill(); }
  c.restore();
}

/* ---------- Boss: thiên thạch có mặt ---------- */
function drawBoss(c, b) {
  const t = G.clock, r = b.r, low = b.hp <= b.max * 0.35 && !b.dead, ow = b.hurt > 0 || b.dead > 0, depth = bossDepth(b), hx = b.x + (b.hurt > 0 ? Math.sin(t * 70) * 5 : 0); c.save(); c.translate(hx, b.y);
  const halo = c.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 2.1); halo.addColorStop(0, 'rgba(255,120,50,.6)'); halo.addColorStop(1, 'rgba(255,60,30,0)'); c.fillStyle = halo; c.fillRect(-r * 2.1, -r * 2.1, r * 4.2, r * 4.2);
  for (const [i, col] of ['#c92a2a', '#ff6a2e', '#ffc250'].entries()) { // lửa bùng ngược lên trời
    const R = r * (1.16 - i * 0.05); c.fillStyle = col; c.globalAlpha = 0.92; c.beginPath(); c.arc(0, 0, R, 0, Math.PI); for (let n = 0; n < 7; n++) { const x0 = -R + (2 * R * n) / 7, w = (2 * R) / 7, h = (b.dead > 0 ? 0.3 : 1) * (r * (1.35 - i * 0.26) + Math.sin(t * 8 + n * 1.9 + i * 2) * r * 0.2) * (1 - Math.abs(n - 3) * 0.13); c.quadraticCurveTo(x0 + w * 0.05, -h * 0.8, x0 + w / 2 + Math.sin(t * 5 + n) * 6, -h - r * 0.28); c.quadraticCurveTo(x0 + w * 0.8, -h * 0.7, x0 + w, n === 6 ? 0 : -r * 0.6); } c.fill();
  }
  c.globalAlpha = 1; c.save(); c.rotate(Math.sin(t * 0.5) * 0.06); const s = (r * 2 * 160) / 138; c.drawImage(bossImg, -s / 2, -s / 2, s, s); c.restore();
  if (b.hurt > 0) { c.globalAlpha = b.hurt * 0.55; c.fillStyle = '#ffe9c0'; ellipse(c, 0, 0, r * 0.97, r * 0.97); c.fill(); c.globalAlpha = 1; }
  c.scale(r / 100, r / 100); c.lineCap = c.lineJoin = 'round'; const line = '#1c0a14', lx = clamp((dino.x - b.x) / 300, -1, 1), ly = clamp((V.gy - 60 - b.y) / 260, 0.25, 1);
  // mắt
  for (const d of [-1, 1]) {
    if (ow) { c.strokeStyle = line; c.lineWidth = 9; c.beginPath(); c.moveTo(d * 50, -32); c.lineTo(d * 22, -16); c.lineTo(d * 50, 0); c.stroke(); continue; }
    ellipse(c, d * 34, -14, 21, 23); c.strokeStyle = line; c.lineWidth = 6; c.stroke(); c.fillStyle = '#fff3d6'; c.fill(); const q = low ? 5 : 8.5; c.fillStyle = line; ellipse(c, d * 34 + lx * 9, -14 + ly * 10, q, q); c.fill(); c.fillStyle = '#fff'; ellipse(c, d * 34 + lx * 9 - 2.5, -14 + ly * 10 - 3, 2.4, 2.4); c.fill();
    c.strokeStyle = line; c.lineWidth = 13; c.beginPath(); if (low) { c.moveTo(d * 14, -46); c.quadraticCurveTo(d * 34, -48, d * 58, -34); } else { c.moveTo(d * 10, -27); c.quadraticCurveTo(d * 32, -39, d * 60, -45); } c.stroke();
  }
  // miệng
  c.strokeStyle = line; c.lineWidth = 6; c.beginPath();
  if (b.dead > 0) { c.lineWidth = 8; c.moveTo(-22, 40); c.lineTo(22, 40); c.stroke(); c.fillStyle = '#ff7d86'; c.lineWidth = 5; c.beginPath(); c.roundRect(4, 41, 17, 24, 8); c.fill(); c.stroke(); }
  else if (ow) { ellipse(c, 0, 38, 17, 21); c.fillStyle = '#5a1420'; c.fill(); c.stroke(); c.fillStyle = '#ff7d86'; ellipse(c, 0, 50, 10, 7); c.fill(); }
  else if (low) { c.lineWidth = 8; c.moveTo(-27, 42); for (let i = 0; i < 5; i++) c.quadraticCurveTo(-21.5 + i * 11, i % 2 ? 50 : 33, -16 + i * 11, 42); c.stroke(); }
  else if (depth > 0.55) { c.moveTo(-36, 26); c.quadraticCurveTo(0, 34, 36, 26); c.quadraticCurveTo(26, 64, 0, 64); c.quadraticCurveTo(-26, 64, -36, 26); c.fillStyle = '#5a1420'; c.fill(); c.stroke(); c.fillStyle = '#fff3d6'; c.beginPath(); c.moveTo(-27, 30); for (let i = 0; i < 5; i++) { c.lineTo(-21.5 + i * 11, 42); c.lineTo(-16 + i * 11, 32); } c.fill(); }
  else { c.lineWidth = 9; c.moveTo(-30, 48); c.quadraticCurveTo(0, 24, 30, 48); c.stroke(); c.fillStyle = '#fff3d6'; c.lineWidth = 3.5; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 9, 37); c.lineTo(d * 14, 23); c.lineTo(d * 20, 41); c.closePath(); c.fill(); c.stroke(); } }
  if (b.hp <= b.max * 0.6) { c.save(); c.translate(38, -66); c.rotate(0.5); for (const a of [0.8, -0.8]) { c.save(); c.rotate(a); c.beginPath(); c.roundRect(-20, -6.5, 40, 13, 6); c.fillStyle = '#ffd9b0'; c.strokeStyle = line; c.lineWidth = 3.4; c.stroke(); c.fill(); c.restore(); } c.restore(); }
  if (low) { const y = (t * 40) % 30; c.fillStyle = '#9fe4ff'; c.strokeStyle = line; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-74, -48 + y); c.quadraticCurveTo(-65, -34 + y, -74, -31 + y); c.quadraticCurveTo(-83, -34 + y, -74, -48 + y); c.fill(); c.stroke(); }
  c.restore();
  if (b.talk > 0 && b.line) bubble(c, b.line, clamp(b.x + r * 0.9, 90, V.W - 90), b.y + r * 0.92, 24, Math.min(1, (1.5 - b.talk) * 9) * Math.min(1, b.talk * 8), { shout: true, tx: b.x + r * 0.35, up: true });
}

/* ---------- Đánh dấu chỗ rơi ---------- */
function drawMarker(c, m) {
  if (m.held || !m.land || m.land.t > 4 || m.land.x < 0 || m.land.x > V.W) return;
  const { x, t } = m.land, k = clamp(1 - t / 3.4, 0.08, 1), egg = harmless(m), hot = m.threat; if (m.kind === 'egg' && !m.chute) return;
  c.save(); c.globalAlpha = 0.2 + k * 0.6;
  c.fillStyle = egg ? '#ffd95a' : hot ? '#ff3b30' : '#26081f'; ellipse(c, x, V.gy + 5, m.r * (0.5 + k * 0.7), 4 + 4 * k); c.fill();
  c.strokeStyle = egg ? '#fff6c8' : hot ? '#ffd0b8' : 'rgba(255,220,190,.7)'; c.lineWidth = hot ? 3 : 2;
  ellipse(c, x, V.gy + 5, m.r * (2.7 - k * 1.4), 13 - k * 4); c.stroke();
  if (hot && t < 1.4) { const b = Math.abs(Math.sin(G.clock * 9)) * 6; c.globalAlpha = 1; text(c, '!', x, V.gy + 38 - b, 28, '#ffdf6b', '#7c1420', 6); }
  c.restore();
}

/* mũi tên vàng ở mép trên: viên bạn ném lên trời đang rơi lại */
function drawBack(c, m) {
  if (!m.thrown || m.y > -m.r || m.x < 0 || m.x > V.W) return;
  const y = 16 + Math.abs(Math.sin(G.clock * 8)) * 7; c.save(); c.translate(clamp(m.x, 24, V.W - 24), y); c.beginPath(); c.moveTo(-14, 0); c.lineTo(14, 0); c.lineTo(0, 18); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.fillStyle = '#ffd95a'; c.fill(); c.restore();
}
function drawBanner(c) {
  const b = G.banner; if (!b) return; const s = Math.min(1, b.t * 7), size = Math.min(50, (V.W * 1.36) / b.text.length + 7);
  c.save(); c.globalAlpha = clamp((1.6 - b.t) * 4, 0, 1); c.translate(V.W / 2, V.H * 0.3); c.rotate(-0.03); c.scale(1.5 - s * 0.5, 1.5 - s * 0.5); text(c, b.text, 0, 0, size, '#ffe27a', INK, size * 0.24); c.restore();
}

/* ---------- Hạt ---------- */
function drawPart(c, p) {
  const k = p.t / p.life; c.save(); c.globalAlpha = clamp((1 - k) * 2.2, 0, 1);
  switch (p.kind) {
    case 'puff': { const i = Math.min(p.cols.length - 1, Math.floor(k * p.cols.length)); c.globalAlpha = clamp((1 - k) * 3, 0, 1) * 0.92; c.fillStyle = p.cols[i]; const r = p.r * (0.6 + Math.sin(Math.min(1, k * 1.3) * Math.PI) * 0.6); ellipse(c, p.x, p.y, r, r); c.fill(); break; }
    case 'chunk': c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.color || '#4d2a38'; c.beginPath(); c.moveTo(-p.r, -p.r * 0.5); c.lineTo(p.r * 0.4, -p.r); c.lineTo(p.r, p.r * 0.5); c.lineTo(-p.r * 0.4, p.r); c.closePath(); c.fill(); break;
    case 'shell': c.translate(p.x, p.y); c.rotate(p.rot); c.beginPath(); c.moveTo(-p.r, p.r * 0.5); c.lineTo(0, -p.r); c.lineTo(p.r, p.r * 0.6); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = SKIN.line; c.lineWidth = 3.4; c.stroke(); c.fillStyle = SKIN.shell; c.fill(); break;
    case 'ring': c.strokeStyle = p.color; c.lineWidth = 9 * (1 - k) + 1; ellipse(c, p.x, p.y, p.r * Math.sqrt(k), p.r * Math.sqrt(k)); c.stroke(); break;
    case 'flash': c.fillStyle = '#fffbe0'; ellipse(c, p.x, p.y, p.r * (1 - k * 0.5), p.r * (1 - k * 0.5)); c.fill(); break;
    case 'heart': heartPath(c, p.x + Math.sin(p.t * 6 + p.rot) * 5, p.y, p.r * Math.min(1, k * 6)); c.strokeStyle = '#a02648'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#ff6f91'; c.fill(); break;
    case 'star': c.translate(p.x, p.y); c.rotate(p.rot); drawStar(c, 0, 0, p.r * (1 - k * 0.5), '#ffe978'); break;
    case 'confetti': c.globalAlpha = 1; c.translate(p.x + Math.sin(p.t * 3 + p.r) * 16, p.y); c.rotate(p.rot); c.scale(1, Math.cos(p.t * 7)); fan(c, 0, 0, p.r, 0, p.color); break;
    case 'text': { const s = Math.min(1, k * 8); c.translate(clamp(p.x, 110, V.W - 110), Math.max(p.y, 96)); c.scale(0.6 + s * 0.4, 0.6 + s * 0.4); text(c, p.text, 0, 0, p.r, p.color, INK, 7); break; }
  }
  c.restore();
}

function bubble(c, str, x, y, size, s, { shout = false, tx = x, up = false } = {}) {
  c.save(); c.font = `800 ${size}px ${FONT}`; const w = c.measureText(str).width + 32, h = size + 22; x = clamp(x, w / 2 + 10, V.W - w / 2 - 10); tx = clamp(tx - x, -w / 2 + 22, w / 2 - 22);
  c.translate(x, y); c.scale(s, s); if (shout) c.rotate(Math.sin(G.clock * 45) * 0.018); const e = up ? -1 : 1;
  c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 17); c.moveTo(tx - 9, e * (h / 2 - 2)); c.lineTo(tx + 2, e * (h / 2 + 13)); c.lineTo(tx + 10, e * (h / 2 - 2));
  c.strokeStyle = INK; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke(); c.fillStyle = shout ? '#fff0b8' : '#fffdf6'; c.fill();
  c.fillStyle = shout ? '#c22a34' : INK; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(str, 0, 0); c.restore();
}
function drawBubble(c) {
  const b = dino.bubble; if (!b) return;
  const shout = dino.tier === 3 && dino.state !== 'dance', low = dino.state === 'trip' ? 62 : 128;
  bubble(c, b.text, dino.x, V.gy - dino.y - low - 26, shout ? 20 : 18, Math.min(1, b.t * 9) * Math.min(1, (b.dur - b.t) * 8), { shout });
}

/* Bàn tay Thượng Đế thò xuống từ mây */
function drawHand(c, p) {
  if (p.x == null) return;
  const m = p.meteor, hold = !!m, press = p.down, strain = hold && m.kind === 'heavy';
  const x = hold ? m.x : p.x, y = hold ? m.y - m.r * 0.72 : p.y;
  c.save(); c.translate(x, y);
  const g = c.createRadialGradient(0, -14, 4, 0, -14, 76); g.addColorStop(0, 'rgba(255,238,160,.5)'); g.addColorStop(1, 'rgba(255,238,160,0)'); c.fillStyle = g; c.fillRect(-80, -94, 160, 160);
  c.rotate(0.3); if (p.hot > 0 || strain) c.translate(Math.sin(G.clock * 60) * (strain ? 1.6 : 3), 0);
  const skin = p.hot > 0 ? '#ff9c86' : strain ? '#ffd9b8' : '#fff3da', line = '#8a4f2c';
  c.lineCap = c.lineJoin = 'round';
  const fingers = hold || press ? [[-14, 7, -19, 15], [-5, 9, -6, 20], [5, 9, 6, 20], [14, 7, 18, 14]] : [[-13, 6, -22, 25], [-5, 9, -8, 34], [5, 9, 7, 35], [13, 6, 20, 27]];
  const thumb = hold || press ? [18, -12, 25, 3] : [17, -14, 34, -2];
  const seg = (f, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(f[0], f[1] - 6); c.lineTo(f[2], f[3]); c.stroke(); };
  c.translate(0, hold ? -8 : -22);
  seg(thumb, 17, line); fingers.forEach((f) => seg(f, 16, line));
  c.beginPath(); c.roundRect(-20, -30, 40, 40, 15); c.strokeStyle = line; c.lineWidth = 6; c.stroke(); c.fillStyle = skin; c.fill();
  seg(thumb, 11, skin); fingers.forEach((f) => seg(f, 10.5, skin));
  const puffs = [[-21, -38, 15], [0, -45, 19], [21, -38, 15], [-9, -33, 13], [11, -33, 13]];
  c.fillStyle = '#b8863a'; puffs.forEach(([a, b, r]) => { ellipse(c, a, b, r + 3, r + 2); c.fill(); });
  c.fillStyle = '#ffffff'; puffs.forEach(([a, b, r]) => { ellipse(c, a, b, r, r - 1); c.fill(); });
  c.restore();
}

/* ---------- Bảng điểm ---------- */
/* thanh đo hình khúc xương, ruột rỗng */
function boneBar(c, x, y, w, h, k, fill) {
  const r = h * 0.56, p = new Path2D(); p.roundRect(x, y, w, h, h * 0.4); for (const e of [x - r * 0.15, x + w + r * 0.15]) for (const d of [0.1, 0.9]) { p.moveTo(e + r, y + h * d); p.ellipse(e, y + h * d, r, r * 0.92, 0, 0, TAU); }
  c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 7; c.stroke(p); c.fillStyle = BONE; c.fill(p); c.save(); c.clip(p); c.fillStyle = 'rgba(160,110,70,.28)'; c.fillRect(x - r * 2, y + h * 0.72, w + r * 4, h); c.restore();
  const ix = x + r * 0.75, iw = w - r * 1.5, iy = y + h * 0.22, ih = h * 0.56; c.save(); c.beginPath(); c.roundRect(ix, iy, iw, ih, ih / 2); c.fillStyle = '#4b2e20'; c.fill(); c.clip(); c.fillStyle = fill; c.fillRect(ix, iy, iw * clamp(k, 0, 1), ih); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(ix, iy + 1.5, iw * clamp(k, 0, 1), ih * 0.28); c.restore();
  return ix + iw * clamp(k, 0, 1);
}
function drawHud(c) {
  const x0 = 26;
  for (let i = 0; i < CFG.hearts; i++) {
    const on = i < dino.hp, beat = on && dino.hp === 1 ? 1 + Math.abs(Math.sin(G.clock * 6)) * 0.16 : 1;
    heartPath(c, x0 + 12 + i * 36, 36, 14 * beat); c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.fillStyle = on ? '#ff5c6e' : 'rgba(96,66,50,.9)'; c.fill(); if (on) { c.fillStyle = 'rgba(255,255,255,.5)'; ellipse(c, x0 + 6 + i * 36, 31, 3.4, 2.6, -0.6); c.fill(); }
  }
  boneBar(c, x0 + 4, 64, 140, 20, dino.fear / 100, ['#8be0a8', '#ffd95a', '#ff9a4a', '#ff4d5e'][dino.tier]);
  text(c, ['Calm', 'Uneasy', 'Scared', 'PANIC!'][dino.tier], x0, 102, 15, '#fff', INK, 5, 'left');
  if (level().mix.egg) for (let i = 0; i < Math.min(G.eggs, 7); i++) { c.save(); c.translate(x0 + 8 + i * 23, 130); c.scale(0.42, 0.42); eggBody(c, false, 0); c.restore(); }

  const slim = V.W < 700, w = slim ? 148 : Math.min(360, V.W * 0.36), cx = V.W / 2 + (slim ? 14 : 0), x = cx - w / 2, y = 25, b = G.boss;
  if (level().boss) { // máu của boss
    const k = b ? b.hp / b.max : 1; boneBar(c, x, y, w, 22, k, vgrad(c, y, y + 22, '#ff7a4a', '#e0262e')); text(c, 'The Big One', cx, y + 42, 17, '#ffe3b0', INK, 6);
    if (b && bossDepth(b) > 0.55 && Math.sin(G.clock * 9) > -0.3) text(c, 'It is getting close!', cx, y + 66, 18, '#ff6a5a', INK, 6);
    return;
  }
  // thanh thời gian: nhóc đi về phía bình minh
  const L = level(), px = boneBar(c, x, y, w, 22, G.encore === 2 ? 1 - ((G.endAt - G.time) / L.encore) * 0.22 : G.time / L.duration, vgrad(c, y, y + 22, '#ffd36a', '#f08a2e'));
  drawStar(c, x + w + 8, y + 10, 16, '#ffe04a', INK);
  c.save(); c.translate(px, y + 12); c.scale(0.44, 0.44); drawHead(c, SKIN, 1, MOODS[['calm', 'nervous', 'scared', 'panic'][dino.tier]], { t: G.clock }); c.restore();
  text(c, `${secondsLeft()}s left`, cx, y + 44, 16, '#fff', INK, 5);
}

/* ---------- Bụi, đom đóm, lá rơi ---------- */
function drawMotes(c) {
  const P = V.scene.P;
  for (const e of G.motes) {
    if (P.gold) { fan(c, e.x, e.y, e.r * 2.4, e.s + G.clock * (e.s > 5 ? 0.9 : -0.8), P.gold[(e.s * 3 | 0) % 3]); continue; }
    const a = 0.25 + Math.sin(G.clock * 3 + e.s * 3) * 0.2; c.fillStyle = `rgba(${P.mote},${a * 0.28})`; ellipse(c, e.x, e.y, e.r * 3, e.r * 3); c.fill(); c.fillStyle = `rgba(${P.mote},${a})`; ellipse(c, e.x, e.y, e.r, e.r); c.fill();
  }
}

function draw() {
  const c = ctx, q = V.scale * V.dpr, dawn = G.dawn;
  c.setTransform(q, 0, 0, q, 0, 0); c.globalAlpha = 1;
  if (G.mode === 'intro') { Intro.draw(c); return; }
  backdrop(c, clamp((dino.x - V.W / 2) / (V.W / 2), -1, 1) * (1 - dawn), dawn);

  c.save();
  if (G.shake > 0) c.translate(rand(-1, 1) * G.shake, rand(-1, 1) * G.shake * 0.6);
  if (G.boss) drawBoss(c, G.boss);
  for (const k of G.craters) { c.globalAlpha = clamp((4 - k.t) / 2, 0, 0.5) * (1 - dawn); c.fillStyle = '#1c0a14'; ellipse(c, k.x, V.gy + 6, k.r, 9); c.fill(); }
  c.globalAlpha = 1;
  G.nests.forEach((n) => drawNest(c, n)); G.minis.forEach((d) => d.draw(c, V.gy));
  G.fires.forEach((f) => drawFire(c, f)); G.meteors.forEach((m) => drawMarker(c, m));
  if (G.mode === 'lose') {
    c.fillStyle = 'rgba(30,10,34,.4)'; ellipse(c, dino.x, V.gy + 3, 32, 6); c.fill();
    if (G.ghostY < 0.7) dino.draw(c, V.gy); else drawGhost(c, dino.x, V.gy - 24 - Math.min((G.ghostY - 0.7) * 34, V.H < 560 ? 18 : 70), G.clock);
  } else { drawBuffBack(c); drawHero(c); }
  G.meteors.forEach((m) => { drawMeteor(c, m); drawBack(c, m); });
  drawBuffFront(c); G.parts.forEach((p) => drawPart(c, p));
  if (dawn < 1) { c.globalAlpha = 1 - dawn; drawMotes(c); c.globalAlpha = 1; }
  c.restore();
  foreground(c, dawn);
  if (G.mode !== 'lose') drawBubble(c);
  if (G.mode === 'play' && G.level === 0 && G.thrown === 0 && G.meteors[0] && !G.meteors[0].held && G.meteors[0].y > 10) {
    const m = G.meteors[0], b = Math.sin(G.clock * 6) * 5; if (!harmless(m) && !m.thrown && !G.buff)
    text(c, 'Grab it, swipe, let go!', clamp(m.x, 175, V.W - 175), Math.max(m.y + m.r + 40, 130) + b, 23, '#fff6c8', INK, 7);
  }
  if (G.flash > 0) { c.fillStyle = `rgba(255,240,220,${G.flash * 0.55})`; c.fillRect(0, 0, V.W, V.H); }
  if ((G.mode === 'play' || G.mode === 'paused') && G.ready <= 0) drawHud(c);
  drawBanner(c); pointers.forEach((p) => drawHand(c, p));
}
