'use strict';

/* Skill: lâu lâu một giọt hổ phách rơi xuống. Chụp lấy, ném trúng nhóc thì nhóc nuốt và được buff vài giây.
   Tên, thời lượng và lời thoại của từng skill nằm trong SKILLS ở config.js. */
const SHELL_R = 64; // bán kính lớp vỏ của Hard Shell
const buffed = (k) => !!G.buff && G.buff.k === k;
const harmless = (m) => m.kind === 'egg' || m.kind === 'amber';
const heroY = () => V.gy - dino.y - 52;
/* Inner Peace làm chậm mọi thứ trên trời, trừ viên đang nằm trong tay hoặc vừa được ném đi */
const skyPace = () => (buffed('slow') ? CFG.slowPace : 1);

/* ---------- Giọt hổ phách ---------- */
function dropAmber(skill, x) {
  const pool = level().skills, far = 240 * V.room, left = dino.x > V.W / 2;
  const k = skill || (G.ambers === 0 ? pool[pool.length - 1] : pick(pool.length > 1 ? pool.filter((s) => s !== G.lastSkill) : pool)); // giọt đầu luôn là skill mới của màn
  x = x ?? (left ? rand(60, Math.max(70, dino.x - far)) : rand(Math.min(V.W - 70, dino.x + far), V.W - 60)); // luôn rơi xa nhóc, phải ném mới tới
  G.meteors.push({ kind: 'amber', skill: k, x, y: -50, vx: 0, vy: CFG.amberFall * (V.H / 720), r: KINDS.amber.r[0], g: 0, rot: 0, vr: 0, img: null, held: null, thrown: false, chute: false, holdT: 0, age: 0, seed: rand(0, 99) });
  G.ambers++; G.lastSkill = k; Sfx.notes([880, 1175], 0.09, 0.1);
}
const nextAmber = (k = 1) => { G.skillIn = rand(...CFG.amberEvery) * k; };

function amberLost(m) {
  m.dead = true; nextAmber(0.8); Sfx.crack(2);
  for (let i = 0; i < 8; i++) part({ kind: 'chunk', color: i % 2 ? '#ffc43d' : '#e58a14', x: clamp(m.x, 0, V.W), y: Math.min(m.y, V.gy - 6), vx: rand(-200, 200), vy: rand(-280, -60), g: 900, life: rand(0.5, 0.9), r: rand(4, 8), vr: rand(-10, 10) });
  if (dino.state !== 'hit') { dino.feel('pout', 1.4); dino.say(LINES.amberLost, { force: true }); }
}

function gulp(m) {
  const S = SKILLS[m.skill], bonk = Math.hypot(m.vx, m.vy) > 850; m.dead = true;
  G.buff = { k: m.skill, t: 0, dur: S.dur, hit: 0, shot: 0.35 }; G.shots = []; nextAmber(); Save.learned();
  dino.calm(70); dino.lastTier = dino.tier; dino.steer = null; dino.buffMood = S.mood; if (dino.state !== 'hit') dino.go('walk', 1);
  dino.feel('star', 0.8); dino.hop(250); dino.shellV += bonk ? 14 : 5; dino.say(bonk ? LINES.amberBonk : S.say, { force: true });
  sparkle(dino.x, heroY(), 12, 220); G.freeze = 0.05; Sfx.pop(); Sfx.notes([523, 784, 1047, 1319], 0.07, 0.15);
  floatText(`${S.name}!`, dino.x, V.gy - 206, '#ffe27a', 32); floatText(S.what, dino.x, V.gy - 176, '#ffffff', 18);
}

function endBuff(quiet) {
  const b = G.buff; G.buff = null; G.shots = []; dino.steer = null; dino.buffMood = null; if (!b || quiet) return;
  Sfx.phew(); dino.say([SKILLS[b.k].end], { force: true }); dino.emit('phew');
}

/* ---------- Mỗi khung hình ---------- */
function updateSkills(dt) {
  const b = G.buff;
  if (!b && G.encore !== 1 && !(G.boss && G.boss.dead) && !G.meteors.some((m) => m.kind === 'amber') && (G.skillIn -= dt) <= 0) dropAmber();
  if (!b) return;
  b.t += dt; b.hit = Math.max(0, b.hit - dt); if (b.t >= b.dur) { endBuff(); return; }
  if (b.k === 'brain') dino.steer = dodgePlan();
  else if (b.k === 'slow') dino.steer = 0;
  else if (b.k === 'fire') breathe(b, dt);
}
function hover() { // ngồi thiền thì bay lơ lửng
  if (buffed('slow') && dino.vy <= 0 && dino.y < 24 && dino.state !== 'hit') { dino.y = 15 + Math.sin(G.clock * 3) * 5; dino.vy = 0; }
}

/* Big Brain: thử vài chỗ đứng quanh mình, chọn chỗ ít đá rơi trúng nhất rồi chạy tới */
function dodgePlan() {
  let best = dino.x, low = 1e9;
  for (let k = -8; k <= 8; k++) {
    const x = dino.x + k * 42; if (x < 62 || x > V.W - 62) continue; let cost = Math.abs(k) * 0.12;
    for (const m of G.meteors) if (m.land && !m.held && !harmless(m) && m.land.t < 2.4) cost += (Math.max(0, m.r + 62 - Math.abs(x - m.land.x)) / 20) * (3 / (0.35 + m.land.t));
    if (cost < low) { low = cost; best = x; }
  }
  return clamp((best - dino.x) * 7, -330, 330);
}

/* Hard Shell: đá chạm vỏ thì bật ra. Bật lên trời thì... nó vẫn rơi lại. */
function bounce(m) {
  const s = Math.sign(m.x - dino.x) || (Math.random() < 0.5 ? -1 : 1); if (m.held) m.held.spent = true;
  release(m, s * rand(480, 820), -rand(380, 620)); m.thrown = m.bounced = true; m.thrownAt = G.clock; m.slick = 0.25; m.dash = null;
  G.buff.hit = 0.25; Sfx.clonk(); sparkle(m.x, m.y, 5, 160); shake(4); if (Math.random() < 0.6) floatText('Boing!', m.x, m.y - 26, '#ffe27a', 24);
}

/* Spicy Fern: cứ một nhịp lại phun một cầu lửa vào viên nguy hiểm nhất, rảnh thì phun boss */
function breathe(b, dt) {
  const mx = dino.x + dino.f * 20 * Dino.SCALE, my = V.gy - dino.y - 62 * Dino.SCALE;
  if ((b.shot -= dt) <= 0 && dino.state !== 'hit') {
    let aim = null, top = 0;
    for (const m of G.meteors) { if (harmless(m) || m.held || m.thrown || m.aimed || !m.land || m.y < 20) continue; const v = 1 / (0.4 + m.land.t) / (1 + near(m.land.x) / 260); if (v > top) { top = v; aim = m; } }
    if (!aim && G.boss && !G.boss.dead && G.boss.t > 2) aim = G.boss;
    if (aim) { b.shot = CFG.fireEvery; if (aim !== G.boss) aim.aimed = true; dino.dir = aim.x < dino.x ? -1 : 1; G.shots.push({ x: mx, y: my, aim, t: 0 }); Sfx.sizzle(); dino.squashV -= 1.4; } else b.shot = 0.08;
  }
  for (const s of G.shots) {
    s.t += dt; const dx = s.aim.x - s.x, dy = s.aim.y - s.y, d = Math.hypot(dx, dy), go = 1050 * dt; s.a = Math.atan2(dy, dx);
    if (s.aim.dead === true || s.t > 1.5) { s.done = true; if (s.aim !== G.boss) s.aim.aimed = false; continue; }
    if (d > s.aim.r * 0.7 + go) { s.x += (dx / d) * go; s.y += (dy / d) * go; continue; }
    s.done = true;
    if (s.aim === G.boss) { hitBoss({ kind: 'shard', x: s.x, y: s.y, r: 18 }); if (G.mode !== 'play') return; continue; }
    const m = s.aim; m.dead = true; if (m.held) { m.held.meteor = null; m.held.spent = true; m.held = null; } G.smashed++; explode(m.x, m.y, m.r * 0.8, 'hot'); Sfx.boom(0.3); shake(4);
  }
  G.shots = G.shots.filter((s) => !s.done); G.meteors = G.meteors.filter((m) => !m.dead);
}

/* ---------- Hình vẽ ---------- */
const AMBER = new Path2D('M0-40C6-26 25-12 25 6C25 20 14 29 0 29C-14 29-25 20-25 6C-25-12-6-26 0-40Z');
function skillIcon(c, k, col, bg) {
  c.lineCap = c.lineJoin = 'round'; c.fillStyle = c.strokeStyle = col; c.lineWidth = 3.2;
  if (k === 'shell') { c.beginPath(); c.moveTo(0, -13); c.quadraticCurveTo(7, -8, 13, -9); c.quadraticCurveTo(14, 7, 0, 14); c.quadraticCurveTo(-14, 7, -13, -9); c.quadraticCurveTo(-7, -8, 0, -13); c.fill(); c.strokeStyle = bg; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-1.5, 5); c.lineTo(6.5, -4); c.stroke(); }
  else if (k === 'fire') { c.beginPath(); c.moveTo(1, -15); c.bezierCurveTo(3, -7, 12, -4, 11, 5); c.bezierCurveTo(10, 12, 5, 14, 0, 14); c.bezierCurveTo(-7, 14, -11, 10, -11, 4); c.bezierCurveTo(-11, -1, -7, -3, -6, -8); c.bezierCurveTo(-2, -6, 0, -10, 1, -15); c.fill(); c.fillStyle = bg; c.beginPath(); c.moveTo(1, -1); c.bezierCurveTo(6, 4, 5, 10, 0, 10); c.bezierCurveTo(-5, 10, -5, 5, 1, -1); c.fill(); }
  else if (k === 'slow') { // con ốc sên
    c.beginPath(); c.moveTo(-14, 12); c.lineTo(9, 12); c.quadraticCurveTo(14, 11, 13, 1); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(12, 1); c.lineTo(9, -5); c.moveTo(13, 1); c.lineTo(16, -5); c.stroke();
    ellipse(c, -2, 1, 9.5, 9.5); c.fill(); c.strokeStyle = bg; c.lineWidth = 2.2; c.beginPath(); for (let a = 0; a < 9; a += 0.4) c.lineTo(-2 + Math.cos(a) * a * 0.75, 1 + Math.sin(a) * a * 0.75); c.stroke();
  } else { for (const d of [-1, 1]) { ellipse(c, d * 8, 1, 6.4, 6.4); c.stroke(); c.beginPath(); c.moveTo(d * 14, -1); c.lineTo(d * 17, -5); c.stroke(); } c.beginPath(); c.moveTo(-2, 0); c.quadraticCurveTo(0, -3, 2, 0); c.stroke(); }
}
function drawAmber(c, m) {
  const t = G.clock, sway = m.held || m.thrown ? 0 : Math.sin(m.age * 1.6 + m.seed) * 0.12, spin = m.thrown ? m.age * 9 : sway, glow = 62 + Math.sin(t * 5) * 6;
  c.save(); c.translate(m.x, m.y); const g = c.createRadialGradient(0, 0, 10, 0, 0, glow); g.addColorStop(0, 'rgba(255,214,90,.65)'); g.addColorStop(1, 'rgba(255,190,60,0)'); c.fillStyle = g; c.fillRect(-glow, -glow, glow * 2, glow * 2);
  c.save(); c.rotate(spin); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 7; c.stroke(AMBER); const b = c.createLinearGradient(-14, -30, 14, 28); b.addColorStop(0, '#fff3a8'); b.addColorStop(0.45, '#ffc43d'); b.addColorStop(1, '#e58a14'); c.fillStyle = b; c.fill(AMBER);
  c.fillStyle = 'rgba(255,255,255,.7)'; ellipse(c, -13, -4, 3.4, 8, 0.45); c.fill(); c.restore();
  c.save(); c.translate(0, 5); skillIcon(c, m.skill, '#5a2a08', '#ffd05a'); c.restore();
  if (!m.thrown) { text(c, SKILLS[m.skill].name, 0, 47, 16, '#fff3c4', INK, 5); if (!Save.skilled) text(c, 'Throw it at the little one!', clamp(0, 150 - m.x, V.W - 150 - m.x), 72, 19, '#ffe27a', INK, 6); }
  c.restore(); if (m.held) holdRing(c, m, 1 - m.holdT / KINDS.amber.hold);
}

/* phần hiệu ứng nằm sau lưng nhóc */
function drawBuffBack(c) {
  const b = G.buff; if (!b || b.k !== 'slow') return; const y = heroY(), k = Math.min(1, b.t * 3) * Math.min(1, (b.dur - b.t) * 3);
  c.save(); c.globalAlpha = 0.14 * k; c.fillStyle = '#6fb4ff'; c.fillRect(-60, -60, V.W + 120, V.H + 120); c.strokeStyle = '#cfe9ff'; c.lineWidth = 3;
  for (let i = 0; i < 2; i++) { const q = (b.t * 0.45 + i / 2) % 1; c.globalAlpha = (1 - q) * 0.55 * k; ellipse(c, dino.x, y, 50 + q * 150, 50 + q * 150); c.stroke(); } c.restore();
}
/* phần nằm trước nhóc, và thanh thời gian còn lại ngay dưới chân */
function drawBuffFront(c) {
  const b = G.buff; if (!b) return; const y = heroY(), left = b.dur - b.t, blink = left < 1.5 && Math.sin(G.clock * 22) < -0.2;
  c.save();
  if (b.k === 'shell' && !blink) {
    const r = SHELL_R * (1 + b.hit * 0.5) * Math.min(1, b.t * 6 + 0.4); c.fillStyle = `rgba(255,206,80,${0.14 + b.hit * 0.8})`; ellipse(c, dino.x, y, r, r); c.fill(); c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#ffd05a'; c.lineWidth = 3.6; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(dino.x, y, r - 11, -2.7, -2.05); c.stroke(); c.beginPath(); c.arc(dino.x, y, r - 11, -1.9, -1.8); c.stroke();
  }
  if (b.k === 'slow') { c.strokeStyle = INK; c.lineWidth = 8; ellipse(c, dino.x, V.gy - dino.y - 132, 22, 6.5); c.stroke(); c.strokeStyle = '#ffe27a'; c.lineWidth = 4; c.stroke(); }
  for (const s of G.shots) {
    c.save(); c.translate(s.x, s.y); c.rotate(s.a || 0); for (const [r, col] of [[15, '#ff4a2e'], [10.5, '#ff9838'], [6, '#fff0a0']]) { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); c.quadraticCurveTo(-r * 1.6, r * 0.7, -r * 3 - Math.sin(G.clock * 40) * 4, 0); c.quadraticCurveTo(-r * 1.6, -r * 0.7, 0, -r); c.fill(); } c.restore();
  }
  const w = 84, x = clamp(dino.x, 70, V.W - 70) - w / 2 + 12, by = V.gy + 34; c.beginPath(); c.roundRect(x, by - 6, w, 12, 6); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); c.fillStyle = '#4b2e20'; c.fill();
  c.save(); c.clip(); c.fillStyle = blink ? '#fff3c4' : '#ffc43d'; c.fillRect(x, by - 6, w * (left / b.dur), 12); c.restore();
  c.translate(x - 12, by); ellipse(c, 0, 0, 15, 15); c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.fillStyle = '#ffd05a'; c.fill(); c.scale(0.72, 0.72); skillIcon(c, b.k, '#5a2a08', '#ffd05a'); c.restore();
}
