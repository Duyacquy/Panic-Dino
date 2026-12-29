'use strict';

/* Điều khiển, luật chơi và các bảng. */

/* ---------- Con trỏ / cảm ứng ---------- */
function at(e) { return { x: e.clientX / V.scale, y: e.clientY / V.scale }; }

function tryGrab(p) {
  if (p.meteor || p.spent || p.hot > 0 || G.mode !== 'play') return;
  let best = null, bd = 1e9;
  const pad = p.touch ? CFG.grabPadTouch : CFG.grabPad;
  for (const m of G.meteors) {
    if (m.held || m.slick > 0 || (m.thrown && (m.vy < 0 || G.clock - m.thrownAt < 0.4))) continue; // viên vừa ném thì chờ nó rơi xuống mới bắt lại được
    const d = Math.hypot(m.x - p.x, m.y - p.y) - m.r;
    if (d < pad && d < bd) { bd = d; best = m; }
  }
  if (best && best.kind === 'sneaky' && !best.dodged) { dodge(best, p); return; }
  if (best) { best.held = p; best.thrown = false; best.holdT = 0; best.g = 0; best.chute = best.bounced = best.aimed = best.back = best.gone = false; p.meteor = best; Sfx.grab(); }
}

function track(p, e) {
  Object.assign(p, at(e));
  const now = performance.now();
  p.hist.push({ x: p.x, y: p.y, t: now });
  while (p.hist.length > 2 && now - p.hist[0].t > 160) p.hist.shift();
}

canvas.addEventListener('pointerdown', (e) => {
  Sfx.init();
  if (G.mode === 'intro') { Intro.next(); return; }
  if (G.ready > 0.35) G.ready = 0.35; // chạm để bỏ qua thẻ giới thiệu
  const p = pointers.get(e.pointerId) || { hist: [] };
  Object.assign(p, { down: true, spent: false, meteor: null, touch: e.pointerType === 'touch', hist: [], hot: p.hot || 0 });
  track(p, e); pointers.set(e.pointerId, p);
  try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* sự kiện giả lập */ }
  tryGrab(p);
});
canvas.addEventListener('pointermove', (e) => {
  let p = pointers.get(e.pointerId);
  if (!p) { p = { hist: [], down: false, touch: e.pointerType === 'touch', hot: 0 }; pointers.set(e.pointerId, p); }
  const ox = p.x ?? 0, oy = p.y ?? 0;
  track(p, e);
  if (p.down) { tryGrab(p); if (!p.meteor) stroke(p, Math.hypot(p.x - ox, p.y - oy)); }
});
function up(e) {
  const p = pointers.get(e.pointerId); if (!p) return;
  if (p.meteor) throwRock(p);
  p.down = false; p.spent = false;
  if (p.touch) pointers.delete(e.pointerId);
}
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
canvas.addEventListener('pointerleave', (e) => { const p = pointers.get(e.pointerId); if (p && !p.down) pointers.delete(e.pointerId); });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

/* Tay rảnh thì vuốt ve nhóc cho bớt sợ */
function stroke(p, dist) {
  if (dist < 1 || (G.mode !== 'play' && G.mode !== 'menu')) return;
  if (Math.hypot(p.x - dino.x, p.y - (V.gy - 58)) > 58 || dino.state === 'hit' || dino.state === 'trip') return;
  dino.petting = 0.35; dino.feel('pet', 0.6);
  if (dino.state === 'cower') dino.go('walk', 0.5);
}
function updatePet(dt) {
  G.petCd -= dt;
  if (dino.petting <= 0) return;
  dino.calm(CFG.petCalm * dt);
  if (G.petCd <= 0) { G.petCd = 0.45; hearts(dino.x, V.gy - 105, 2); Sfx.giggle(); dino.squashV -= 1.6; dino.say(LINES.pet, { chance: 0.6 }); }
}

/* ---------- Diễn biến ---------- */
dino.emit = (what) => {
  if (what === 'land') dust(dino.x, 4);
  else if (what === 'step') dust(dino.x - dino.dir * 14, 1);
  else if (what === 'trip') { Sfx.trip(); dust(dino.x + dino.dir * 40, 8); }
  else if (what === 'shake') for (let i = 0; i < 12; i++) { const a = rand(0, TAU); part({ kind: 'puff', x: dino.x, y: V.gy - 55, vx: Math.cos(a) * 130, vy: Math.sin(a) * 100, life: rand(0.35, 0.7), r: rand(5, 11), cols: ['#6c6474', '#3a3340'] }); }
  else if (what === 'phew') part({ kind: 'puff', x: dino.x + dino.dir * 36, y: V.gy - 60, vx: dino.dir * 46, vy: -8, life: 0.8, r: 9, cols: ['#ffffff', '#f3e6f2'] });
};

function resetWorld() {
  Object.assign(G, { time: 0, spawnIn: 0.7, ready: 0, meteors: [], parts: [], craters: [], fires: [], nests: [], minis: [], boss: null, crushed: false, dawn: 0, combo: 0, comboT: 0, thrown: 0, smashed: 0, eggs: 0, fearSum: 0, spawned: 0, endT: 0, shownResult: false, flash: 0, freeze: 0, shake: 0, queue: [], wave: 0, banner: null, encore: 0, endAt: level().duration, dumbCd: 0, ownGoal: false, shots: [], skillIn: CFG.amberFirst, ambers: 0, lastSkill: null });
  pointers.forEach((p) => { p.meteor = null; }); endBuff(true); dino.reset(V.W * 0.5);
}
function openLevel(i) { if (i !== G.level) { G.level = i; G.motes = []; buildLevelScene(); } }

function start(i = G.level, retry = false) { // chơi lại thì vào ngay, không bắt đọc lại thẻ
  openLevel(i); resetWorld(); G.mode = 'play'; G.tries = retry ? G.tries + 1 : 1; G.ready = retry ? 0.9 : 3.6;
  if (retry) { G.banner = { text: `Attempt ${G.tries}`, t: 0 }; showPanel(null); } else { fillCard(); showPanel('card', false); } syncButtons();
}
function beginRound() { // hết thẻ giới thiệu, bắt đầu tính giờ
  if (level().boss) { G.boss = makeBoss(); G.spawnIn = 3.4; Sfx.roar(1.6); shake(10); dino.say(LINES.boss, { force: true, dur: 2.4 }); dino.scare(40); }
  showPanel(null);
}
function toMenu(panel) { resetWorld(); G.mode = 'menu'; if (panel === 'map') refreshMap(); showPanel(panel); syncButtons(); }

function clearSky(fn) { for (const m of G.meteors) { if (m.held) { m.held.meteor = null; } fn(m); } G.meteors = []; G.fires = []; }

function win() {
  G.mode = 'win'; endBuff(true); G.endT = 0; G.banner = null; G.tries = 0;
  clearSky((m) => { if (m.kind === 'egg') { G.eggs++; G.nests.push({ x: clamp(m.x, 70, V.W - 70), t: 0 }); } sparkle(m.x, m.y, 12, 220); hearts(m.x, m.y, 3); });
  if (level().boss) for (const k of [0.18, 0.34, 0.68, 0.84]) G.nests.push({ x: V.W * k, t: 0 }); // trứng cứu được ở màn trước nở ra ăn mừng
  dino.fear = 0; dino.lastTier = 0; dino.soot = 0; dino.inv = 0; dino.alert = 0; dino.tilt = 0;
  dino.go('dance', 1e9); dino.feel('happy', 1e9);
  dino.say(LINES.win, { force: true, dur: 3 }); Sfx.win(); Save.put(G.level, rating().stars); syncButtons();
}

function lose() {
  G.mode = 'lose'; endBuff(true); G.endT = 0; G.ghostY = 0; G.banner = null; Save.lost();
  clearSky((m) => explode(m.x, m.y, m.r * 0.7, 'hot'));
  setTimeout(() => Sfx.lose(), 450); syncButtons();
}

/* lúc thắng, trứng đã cứu nở thành những nhóc con nhảy múa theo */
function hatch(n, i) {
  n.hatched = true; const d = new Dino(n.x); d.size = 0.46; d.go('dance', 1e9); d.feel(i % 2 ? 'star' : 'happy', 1e9); d.lookWant = { x: 0, y: -0.4 }; G.minis.push(d);
  for (let k = 0; k < 7; k++) part({ kind: 'shell', x: n.x, y: V.gy - 24, vx: rand(-130, 130), vy: rand(-260, -80), g: 900, life: 0.8, r: rand(4, 7), vr: rand(-10, 10) }); Sfx.pop();
}

/* số giây hiện trên thanh thời gian; ở đoạn "thêm giờ" thì đếm phần thêm */
function secondsLeft() { return Math.max(0, Math.ceil((G.encore === 2 ? G.endAt : level().duration) - G.time)); }

function rating() {
  const avg = G.fearSum / Math.max(1, G.time);
  const s = dino.hp <= 0 ? 0 : dino.hp === CFG.hearts && avg < 45 ? 3 : dino.hp >= 2 || avg < 45 ? 2 : 1;
  return { stars: s, avg: Math.round(avg) };
}

function step(dt) {
  G.clock += dt;
  if (G.mode === 'intro') { Intro.update(dt); return; }
  if (G.freeze > 0) { G.freeze -= dt; return; }
  const margin = 62, L = level(), waiting = G.mode === 'play' && G.ready > 0;
  if (waiting && (G.ready -= dt) <= 0) beginRound();
  else if (G.mode === 'play' && !waiting) {
    G.time += dt; G.fearSum += dino.fear * dt;
    if ((G.comboT -= dt) <= 0) G.combo = 0;
    G.queue = G.queue.filter((q) => { if (G.time < q.at) return true; const L2 = level(), k2 = clamp(G.time / L2.duration, 0, 1); spawn({ target: dino.x + q.off, speed: lerp(...L2.fallSpeed, k2) * rand(0.95, 1.1) * (V.H / 720) }); return false; });
    if (L.waves && G.wave < L.waves.length && G.time >= L.waves[G.wave][0] * L.duration) shower(L.waves[G.wave++][1]);
    if (L.encore && G.encore === 0 && G.time >= L.duration) { // giả vờ hết màn
      G.encore = 1; G.endAt = 1e9; G.spawnIn = 1e9; G.banner = { text: 'You did it!', t: 0 }; dino.calm(50); dino.feel('happy', 1.4); dino.hop(300); Sfx.notes([523, 659, 784], 0.1, 0.16);
    } else if (G.encore === 1 && G.time >= L.duration + 1.7) { G.encore = 2; G.endAt = G.time + L.encore; G.spawnIn = 1.5; shower(4, `Just kidding. ${L.encore} more seconds!`, 0.8); }
    if (!(G.boss && G.boss.dead) && (G.spawnIn -= dt * skyPace()) <= 0) {
      const k = clamp(G.time / L.duration, 0, 1), first = G.spawned === 0;
      if (first) spawn({ target: L.isNew === 'egg' ? V.W * 0.3 : dino.x + 60 * dino.dir, speed: (L.isNew === 'heavy' || L.isNew === 'rock' ? 150 : 175) * (V.H / 720) }); else spawn(); // viên đầu rơi chậm để làm quen
      G.spawnIn = lerp(L.spawnEvery[0], L.spawnEvery[1], k) * rand(0.75, 1.25) * (first ? 1.4 : 1) * (1.75 - 0.75 * V.room) * (V.H < 600 ? 1.14 : 1) / CFG.rage; // màn hẹp hoặc thấp thì nới tay
    }
  }
  if (G.mode !== 'lose') {
    if (G.mode === 'play') { if (G.boss) updateBoss(dt * skyPace()); if (G.mode === 'play' && G.ready <= 0) updateSkills(dt); if (G.mode === 'play') { updateFires(dt); updateMeteors(dt); } } else if (G.mode === 'menu') dino.lookWant = menuLook();
    updatePet(dt); if (G.mode !== 'lose') { dino.update(dt, margin, V.W - margin); hover(); }
  } else { dino.soot = 1; dino.t += dt; dino.y = Math.max(0, dino.y - 300 * dt); G.ghostY += dt; }
  if (G.mode === 'play' && !L.boss && G.time >= G.endAt) win();
  if (G.mode === 'win') {
    G.endT += dt; G.dawn = Math.min(1, G.dawn + dt / 1.6);
    G.nests.forEach((n, i) => { if (!n.hatched && G.endT > 1.1 + i * 0.22) hatch(n, i); }); G.minis.forEach((d) => d.update(dt, margin, V.W - margin));
    if (Math.random() < dt * 9) part({ kind: 'confetti', x: rand(0, V.W), y: -10, vx: rand(-20, 20), vy: rand(70, 150), life: 6, r: rand(7, 12), vr: rand(-6, 6), color: pick(['#ff8fa3', '#ffd95a', '#8be0a8', '#ffb347', '#b7e36a']) });
    if (Math.random() < dt * 2.4) hearts(dino.x, V.gy - 112, 1);
    if (G.endT > 2.6 && !G.shownResult) result(true);
  }
  if (G.mode === 'lose') { G.endT += dt; if (G.endT > 1.7 && !G.shownResult) result(false); }

  for (const p of G.parts) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; if (p.kind === 'puff') { p.vx *= 1 - 3 * dt; p.vy *= 1 - 3 * dt; } }
  G.parts = G.parts.filter((p) => p.t < p.life);
  G.craters.forEach((k) => { k.t += dt; }); G.craters = G.craters.filter((k) => k.t < 4); if (G.banner && (G.banner.t += dt) > 1.6) G.banner = null; G.nests.forEach((n) => { n.t += dt; });
  pointers.forEach((p) => { p.hot = Math.max(0, (p.hot || 0) - dt); });
  G.shake = Math.max(0, G.shake - 38 * dt); G.flash = Math.max(0, G.flash - 5 * dt);

  const fall = V.scene.P.gold ? -1 : 1; // tàn lửa bay lên, lá bạch quả rơi xuống
  if (G.motes.length < 9) G.motes.push({ x: rand(0, V.W), y: rand(0, V.gy), v: rand(12, 40) * fall, s: rand(0, 9), r: rand(1, 2.6) });
  for (const e of G.motes) { e.y -= e.v * dt; e.x += Math.sin(G.clock + e.s) * 14 * dt; if (e.y < -8) { e.y = V.gy; e.x = rand(0, V.W); } else if (e.y > V.gy) { e.y = -6; e.x = rand(0, V.W); } }
}

function menuLook() {
  for (const p of pointers.values()) if (p.x != null) { const a = Math.atan2(p.y - (V.gy - 70), p.x - dino.x); return { x: Math.cos(a), y: Math.sin(a) }; }
  return { x: dino.f * 0.5, y: 0 };
}

/* ---------- Bảng thông báo ---------- */
const PANELS = ['menu', 'map', 'card', 'pause', 'result'];
function showPanel(id, focus = true) {
  PANELS.forEach((n) => { $(n).hidden = n !== id; }); document.body.dataset.panel = id || '';
  if (id && focus) { const b = $(id).querySelector('.next') || $(id).querySelector('.big:not([hidden])') || $(id).querySelector('button'); if (b) b.focus({ preventScroll: true }); }
}
function syncButtons() { document.body.dataset.mode = G.mode; $('btn-pause').hidden = G.mode !== 'play'; $('btn-skip').hidden = G.mode !== 'intro'; $('btn-mute').setAttribute('aria-pressed', Sfx.muted); $('btn-mute').setAttribute('aria-label', Sfx.muted ? 'Unmute' : 'Mute'); }

function result(won) {
  G.shownResult = true;
  const r = rating(), L = level(), last = G.level === LEVELS.length - 1, left = secondsLeft();
  $('result-title').textContent = won ? (last ? 'You saved the dinosaurs!' : 'The little one lives!') : 'Someone is here to see you';
  $('result-text').textContent = won ? L.won
    : G.crushed ? 'It landed. The dinosaur would like a word about your aim.'
      : L.boss ? `The Big One had ${G.boss ? G.boss.hp : 0} of ${CFG.bossHp} health left. ${G.boss && G.boss.psyched ? 'Yes, it cheats.' : pick(LINES.tease)}`
        : left <= 4 ? `${left} second${left === 1 ? '' : 's'} left. ${left === 1 ? 'One. Single. Second.' : 'You could almost taste it.'}`
          : G.ownGoal ? `You threw that one. Just saying. ${left} seconds left.` : `Only ${left} seconds left to go. ${pick(LINES.tease)}`;
  $('stars').hidden = !won;
  [...$('stars').children].forEach((el, i) => { el.className = ''; if (won && i < r.stars) setTimeout(() => { el.className = 'on'; Sfx.star(i); }, 250 + i * 300); });
  $('stars').setAttribute('aria-label', `${r.stars} out of 3 stars`);
  $('stat-thrown').textContent = G.thrown; $('stat-smash').textContent = G.smashed; $('stat-fear').textContent = `${r.avg}%`; $('stat-lost').textContent = Save.deaths;
  $('btn-next').hidden = !won || last; $('btn-again').textContent = won ? 'Play again' : 'Rewind time'; $('btn-again').className = won && !last ? 'link' : 'big';
  showPanel('result');
}

function setPaused(v) {
  if (v && G.mode === 'play') { G.mode = 'paused'; pointers.forEach((p) => { if (p.meteor) { const m = p.meteor; release(m, 0, 0); if (harmless(m)) { m.chute = m.kind === 'egg'; m.g = 0; m.vy = (m.chute ? CFG.eggFall : CFG.amberFall) * (V.H / 720); } } p.down = false; }); showPanel('pause'); }
  else if (!v && G.mode === 'paused') { G.mode = 'play'; showPanel(G.ready > 0 ? 'card' : null, false); }
  syncButtons();
}

/* Lần đầu bấm chơi thì xem intro rồi vào màn 1, những lần sau mở bản đồ */
const introSeen = {
  get() { try { return localStorage.getItem('dino-intro-seen') === '1'; } catch (e) { return false; } },
  set() { try { localStorage.setItem('dino-intro-seen', '1'); } catch (e) { /* bỏ qua */ } $('btn-intro').hidden = false; },
};
function playIntro() {
  Sfx.init(); openLevel(0); resetWorld(); G.mode = 'intro'; showPanel(null); syncButtons();
  Intro.play(() => { introSeen.set(); start(0); dino.dir = dino.f = 1; dino.feel('star', 1.2); dino.go('walk', 1.6); });
}
Save.load(); buildMap((i) => { Sfx.init(); start(i); });
$('btn-intro').hidden = !introSeen.get();
$('btn-start').addEventListener('click', () => { Sfx.init(); if (introSeen.get()) toMenu('map'); else playIntro(); });
$('btn-intro').addEventListener('click', playIntro);
$('btn-skip').addEventListener('click', () => Intro.skip());
$('btn-again').addEventListener('click', () => { Sfx.init(); start(G.level, G.mode === 'lose'); });
$('btn-next').addEventListener('click', () => { Sfx.init(); start(G.level + 1); });
$('btn-map').addEventListener('click', () => toMenu('map'));
$('btn-quit').addEventListener('click', () => toMenu('map'));
$('btn-back').addEventListener('click', () => toMenu('menu'));
$('btn-resume').addEventListener('click', () => setPaused(false));
$('btn-pause').addEventListener('click', () => setPaused(true));
$('btn-mute').addEventListener('click', () => { Sfx.init(); Sfx.setMuted(!Sfx.muted); syncButtons(); });
window.addEventListener('keydown', (e) => {
  if (G.mode === 'intro') {
    if (e.key === 'Escape') Intro.skip();
    else if ((e.key === ' ' || e.key === 'ArrowRight' || e.key === 'Enter') && e.target === document.body) { e.preventDefault(); Intro.next(); }
  }
  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') setPaused(G.mode === 'play');
  if ((e.key === 'r' || e.key === 'R') && (G.mode === 'lose' || G.mode === 'play') && !e.ctrlKey && !e.metaKey) start(G.level, true);
  if (e.key === 'm' || e.key === 'M') $('btn-mute').click();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) setPaused(true); });

/* ---------- Vòng lặp ---------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  if (G.mode !== 'paused') step(dt);
  draw(); if (!$('card').hidden) drawCardIcon();
  requestAnimationFrame(frame);
}
resize(); dino.x = V.W / 2; drawTitle(); makeFrondArt(); syncButtons(); showPanel('menu', false);
requestAnimationFrame(frame);
