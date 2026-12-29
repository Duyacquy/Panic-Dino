'use strict';

/* Hình vẽ cho phần giao diện: tên game, lá trang trí, bản đồ các vùng đất, biểu tượng món mới. */
const $ = (id) => document.getElementById(id);

/* ---------- Tên game: chữ đá và hổ phách, chữ O là quả trứng ---------- */
function drawTitle() {
  const cv = $('title'), q = 2, W = 640, H = 316; cv.width = W * q; cv.height = H * q;
  const c = cv.getContext('2d'); c.scale(q, q); c.lineCap = c.lineJoin = 'round';
  for (const [k, col] of [[1, '#173f2c'], [0.86, '#2c7140'], [0.66, '#6fb84e']]) for (const d of [-1, 1]) for (const [a, L, y] of [[-2.75, 210, 170], [-3.12, 236, 196], [2.72, 196, 222]]) frond(c, W / 2 + d * 92, y, L * k, d < 0 ? a : Math.PI - a, d * 0.45, 44 * k, col, 22);

  const word = (str, y, size, look, egg) => {
    const F = document.createElement('canvas'); F.width = W * q; F.height = H * q; const f = F.getContext('2d'); f.scale(q, q); f.font = c.font = `900 ${size}px ${FONT}`; f.textAlign = c.textAlign = 'center'; f.textBaseline = c.textBaseline = 'alphabetic';
    const ws = [...str].map((ch) => c.measureText(ch).width * 0.97), total = ws.reduce((a, b) => a + b, 0), R = seeded(size * 7); let x = W / 2 - total / 2;
    const L = [...str].map((ch, i) => { const o = { ch, x: x + ws[i] / 2, y: y + (i % 2 ? 5 : -5) + (R() - 0.5) * 5, r: (R() - 0.5) * 0.14 }; x += ws[i]; return o; });
    const each = (g, fn) => L.forEach((o) => { g.save(); g.translate(o.x, o.y); g.rotate(o.r); fn(o); g.restore(); });
    const hole = (o) => egg && o.ch === 'O';
    c.strokeStyle = INK; c.lineWidth = size * 0.19; each(c, (o) => { if (hole(o)) return; c.strokeText(o.ch, 0, 0); c.strokeText(o.ch, 0, size * 0.09); });
    c.fillStyle = look.side; each(c, (o) => { if (!hole(o)) for (let d = 1; d <= size * 0.085; d++) c.fillText(o.ch, 0, d); });
    f.fillStyle = vgrad(f, y - size * 0.75, y + 4, ...look.face); each(f, (o) => { if (!hole(o)) f.fillText(o.ch, 0, 0); });
    f.globalCompositeOperation = 'source-atop'; look.grain(f, y, size, R); c.drawImage(F, 0, 0, W, H);
    if (egg) each(c, (o) => { if (!hole(o)) return; const k = size / 62; c.translate(0, -size * 0.35); c.rotate(0.1); c.scale(k, k); c.strokeStyle = INK; c.lineWidth = 17; c.stroke(EGG); eggBody(c, true, 0); });
  };
  const chip = (f, y, size, R, n, col) => { f.strokeStyle = col; f.lineWidth = 2.2; for (let i = 0; i < n; i++) { let x = W * 0.1 + R() * W * 0.8, yy = y - size * 0.75; f.beginPath(); f.moveTo(x, yy); for (let k = 0; k < 3; k++) f.lineTo(x += (R() - 0.5) * 22, yy += 6 + R() * 13); f.stroke(); } };
  word('SCAREDY', 122, 96, { face: ['#fffaf0', '#d8c4a0'], side: '#8a6a4a', grain(f, y, size, R) { chip(f, y, size, R, 9, 'rgba(110,80,55,.65)'); for (let i = 0; i < 60; i++) { f.fillStyle = 'rgba(120,88,60,.28)'; ellipse(f, R() * W, y - R() * size * 0.75, 1 + R() * 3, 1 + R() * 2); f.fill(); } } });
  word('DINO', 262, 150, { face: ['#ffe27a', '#f08a12'], side: '#a04a0a', grain(f, y, size, R) { // hổ phách: bọt khí, vệt sáng và một chú muỗi
    f.fillStyle = 'rgba(255,250,210,.5)'; f.beginPath(); f.moveTo(0, y - size * 0.6); for (let x = 0; x <= W; x += 20) f.lineTo(x, y - size * 0.6 + Math.sin(x * 0.03) * 7); f.lineTo(W, y - size); f.lineTo(0, y - size); f.fill();
    for (let i = 0; i < 46; i++) { const r = 1.5 + R() * 4; f.strokeStyle = 'rgba(255,248,200,.6)'; f.lineWidth = 1.4; ellipse(f, R() * W, y - R() * size * 0.7, r, r); f.stroke(); }
    f.save(); f.translate(W * 0.268, y - size * 0.33); f.rotate(-0.4); f.strokeStyle = f.fillStyle = 'rgba(80,30,8,.8)'; f.lineWidth = 1.7; ellipse(f, 0, 0, 7.5, 2.8); f.fill(); ellipse(f, 8.5, -1, 2.8, 2.8); f.fill(); for (const [a, b, e, g] of [[-4, 1, -12, 11], [0, 2, -2, 12], [4, 1, 7, 11], [11, 0, 19, 4]]) { f.beginPath(); f.moveTo(a, b); f.lineTo(e, g); f.stroke(); } f.fillStyle = 'rgba(80,30,8,.35)'; ellipse(f, -3, -6, 9, 3.2, -0.5); f.fill(); f.restore();
  } }, true);
}

/* lá dương xỉ dán vào góc các tấm bảng đá */
function makeFrondArt() {
  const cv = document.createElement('canvas'); cv.width = 360; cv.height = 300; const c = cv.getContext('2d'); c.lineCap = 'round';
  for (const [k, col] of [[1, '#173f2c'], [0.88, '#2f7a45'], [0.68, '#78c052']]) for (const [a, L] of [[-0.1, 300], [0.42, 250], [-0.62, 230]]) frond(c, 30, 180, L * k, a, 0.5, 46 * k, col, 20);
  document.documentElement.style.setProperty('--frond', `url(${cv.toDataURL()})`);
}

/* ---------- Tiến độ ---------- */
const Save = {
  stars: LEVELS.map(() => 0), deaths: 0, skilled: false,
  load() { try { const d = JSON.parse(localStorage.getItem('dino-progress')); if (d) { this.deaths = Math.max(0, d.deaths | 0); this.skilled = !!d.skilled; } if (d && Array.isArray(d.stars)) this.stars = LEVELS.map((_, i) => clamp(d.stars[i] | 0, 0, 3)); } catch (e) { /* bỏ qua */ } },
  write() { try { localStorage.setItem('dino-progress', JSON.stringify({ stars: this.stars, deaths: this.deaths, skilled: this.skilled })); } catch (e) { /* bỏ qua */ } },
  put(i, s) { this.stars[i] = Math.max(this.stars[i], s); this.write(); },
  lost() { this.deaths++; this.write(); },
  learned() { if (!this.skilled) { this.skilled = true; this.write(); } }, // đã biết cách dùng skill thì thôi nhắc
  open(i) { return i === 0 || this.stars[i - 1] > 0; },
};

/* ---------- Bản đồ ---------- */
function buildMap(onPick) {
  const box = $('lands');
  LEVELS.forEach((L, i) => {
    const b = document.createElement('button'), cv = document.createElement('canvas'), name = document.createElement('span'), stars = document.createElement('span'), no = document.createElement('b');
    b.className = 'land'; cv.width = 336; cv.height = 204; name.className = 'name'; name.textContent = L.name; no.textContent = i + 1; stars.className = 'mini-stars'; stars.append(...[0, 1, 2].map(() => document.createElement('i')));
    b.append(cv, no, name, stars); b.addEventListener('click', () => { if (Save.open(i)) onPick(i); else { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); Sfx.init(); Sfx.slip(); } }); box.append(b);
  });
}
let mapPainted = false;
function refreshMap() {
  const bs = [...$('lands').children]; $('tally').textContent = Save.deaths ? `Extinctions so far: ${Save.deaths}` : '';
  if (!mapPainted) { mapPainted = true; bs.forEach((b, i) => { const c = b.querySelector('canvas').getContext('2d'), S = flatScene(LEVELS[i].theme, 'night', 960, 583, 500, 0.36); c.drawImage(S.flat, 0, 0, 336, 204); if (LEVELS[i].boss) { c.save(); c.scale(0.35, 0.35); drawBoss(c, { x: 480, y: 190, r: 150, hp: 9, max: 9, hurt: 0, talk: 0, home: 0 }); c.restore(); } }); }
  bs.forEach((b, i) => {
    const open = Save.open(i), n = Save.stars[i]; b.classList.toggle('locked', !open); b.classList.toggle('next', open && n === 0); b.setAttribute('aria-disabled', !open);
    b.setAttribute('aria-label', open ? `Level ${i + 1}, ${LEVELS[i].name}, ${n} of 3 stars` : `Level ${i + 1}, ${LEVELS[i].name}, locked`); [...b.querySelectorAll('i')].forEach((s, k) => s.classList.toggle('on', k < n));
  });
}

/* ---------- Thẻ giới thiệu đầu màn ---------- */
function fillCard() {
  const L = level(); $('card-no').textContent = L.boss ? 'Final level' : `Level ${G.level + 1}${G.level < 4 ? ` · New skill: ${SKILLS[L.skills[L.skills.length - 1]].name}` : ''}`; $('card-name').textContent = L.name; $('card-title').textContent = L.title; $('card-tip').textContent = L.tip;
}
function drawCardIcon() {
  const cv = $('card-icon'), c = cv.getContext('2d'), k = level().isNew, t = G.clock; if (cv.width !== 220) cv.width = cv.height = 220;
  c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, 110, 110);
  if (k === 'boss') { c.save(); c.translate(55, 64); c.scale(0.4, 0.4); drawBoss(c, { x: 0, y: 0, r: 100, hp: 9, max: 9, hurt: 0, talk: 0, home: 0 }); c.restore(); return; }
  const r = { heavy: 34, egg: 22, fire: 25, split: 30 }[k] || 28;
  drawMeteor(c, { kind: k, x: k === 'egg' ? 55 : 46, y: k === 'egg' ? 82 : 72, vx: -90, vy: 90, r, rot: k === 'egg' ? Math.sin(t * 2) * 0.12 : t * 0.6, img: rockSet[k][0], held: null, thrown: false, chute: k === 'egg', holdT: 0, age: 0, seed: 3 });
}
