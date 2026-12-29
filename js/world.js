'use strict';

/* Thế giới của game: khung nhìn, đá các loại, trứng, boss và những gì chúng làm với nhóc. */
const calmMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = { W: 1280, H: 720, gy: 610, scale: 1, dpr: 1, room: 1, scene: null, day: null };
const rockSet = {
  rock: [3, 19, 42, 58].map((s) => paintRock(s)), heavy: [7, 23].map((s) => paintRock(s, 220, 'heavy')), fire: [11, 31].map((s) => paintRock(s, 160, 'fire')),
  split: [5, 27].map((s) => paintRock(s, 160, 'split')), sneaky: [15, 47].map((s) => paintRock(s, 160, 'sneaky')), shard: [13, 37, 61].map((s) => paintRock(s, 96, 'shard')), egg: [null], amber: [null],
};
const bossImg = paintRock(8, 640, 'boss');
const dino = new Dino(640);
const pointers = new Map();

const G = {
  mode: 'menu', level: 0, time: 0, clock: 0, spawnIn: 0.7, ready: 0, meteors: [], parts: [], craters: [], motes: [], fires: [], nests: [], minis: [], boss: null,
  shake: 0, flash: 0, freeze: 0, dawn: 0, combo: 0, comboT: 0,
  thrown: 0, smashed: 0, eggs: 0, fearSum: 0, spawned: 0, endT: 0, ghostY: 0, shownResult: false, petCd: 0,
  queue: [], wave: 0, banner: null, encore: 0, endAt: 1e9, dumbCd: 0, tries: 1, ownGoal: false, buff: null, shots: [], skillIn: 9, ambers: 0, lastSkill: null, // sóng đá, màn giả vờ hết, nhóc chạy nhầm, lần thử
};
const level = () => LEVELS[G.level];

/* ---------- Hiệu ứng ---------- */
function part(p) { if (G.parts.length < 420) G.parts.push(Object.assign({ t: 0, life: 0.6, vx: 0, vy: 0, g: 0, r: 6, rot: rand(0, TAU), vr: 0 }, p)); }
function floatText(text, x, y, color = '#fff', size = 24) { part({ kind: 'text', text, x, y, vy: -60, life: 1.1, color, r: size }); }
function hearts(x, y, n) { for (let i = 0; i < n; i++) part({ kind: 'heart', x: x + rand(-26, 26), y: y + rand(-12, 12), vx: rand(-22, 22), vy: rand(-95, -50), life: rand(0.7, 1.2), r: rand(6, 11) }); }
function sparkle(x, y, n, spread = 130) { for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(0.3, 1) * spread; part({ kind: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.4, 0.9), r: rand(4, 9), vr: rand(-6, 6) }); } }
function dust(x, n) { for (let i = 0; i < n; i++) part({ kind: 'puff', x: x + rand(-14, 14), y: V.gy - 3, vx: rand(-60, 60), vy: rand(-50, -10), life: rand(0.3, 0.55), r: rand(5, 10), cols: ['#f1c9a0', '#a77b73'] }); }
function shake(v) { if (!calmMotion) G.shake = Math.max(G.shake, v); }

const BLAST = { hot: ['#ffe08a', '#ff7a3a', '#5b3350'], gold: ['#fff6c0', '#ffb84d', '#c77a5a'], blue: ['#e8ffff', '#5cc8ff', '#2b3f8f'] };
function explode(x, y, r, look = 'hot') {
  part({ kind: 'ring', x, y, life: 0.35, r: r * 3.4, color: look === 'blue' ? '#a8ecff' : look === 'gold' ? '#fff0a0' : '#ffd08a' });
  part({ kind: 'flash', x, y, life: 0.16, r: r * 2.2 });
  for (let i = 0; i < 8; i++) { const a = rand(0, TAU), v = rand(30, 200); part({ kind: 'puff', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: rand(0.35, 0.65), r: rand(0.5, 1) * r, cols: BLAST[look] }); }
  for (let i = 0; i < 4; i++) { const a = rand(0, TAU), v = rand(150, 380); part({ kind: 'chunk', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 170, g: 1000, life: rand(0.6, 1.1), r: rand(3, 8), vr: rand(-12, 12) }); }
}

/* ---------- Đá rơi ---------- */
function landing(m) {
  const d = V.gy - m.y;
  const t = m.g ? (-m.vy + Math.sqrt(Math.max(0, m.vy * m.vy + 2 * m.g * d))) / m.g : d / m.vy;
  return { x: m.x + m.vx * t, t: Math.max(0, t) };
}
const near = (x) => Math.abs(x - dino.x);

function chooseKind() {
  const L = level();
  if (G.spawned === 0 && L.mix[L.isNew]) return L.isNew; // viên đầu tiên luôn là món mới
  const busy = (k) => G.meteors.filter((m) => m.kind === k).length;
  let r = Math.random();
  for (const [k, w] of Object.entries(L.mix)) if ((r -= w) <= 0) return (k === 'heavy' || k === 'egg') && busy(k) >= 2 ? 'rock' : k;
  return 'rock';
}

function spawn(opt = {}) {
  const L = level(), kind = opt.kind || chooseKind(), K = KINDS[kind], k = clamp(G.time / L.duration, 0, 1), egg = kind === 'egg', tall = V.H / 720;
  const r = opt.r || rand(...K.r), b = G.boss, shed = b && !b.dead && !egg && (opt.shed || Math.random() < 0.45); // boss tự rụng đá
  const tx = clamp(opt.target ?? (Math.random() < CFG.aimAtDino && !egg ? dino.x + rand(-1, 1) * CFG.aimSpread : rand(70, V.W - 70)), 30, V.W - 30);
  const sx = egg ? tx : shed ? clamp(b.x + rand(-0.8, 0.8) * b.r, 30, V.W - 30) : clamp(tx + rand(-1, 1) * Math.min(330, V.W * 0.35), 30, V.W - 30);
  const y = shed ? b.y + b.r * 0.5 : -r - 30;
  let vy = opt.speed || lerp(L.fallSpeed[0], L.fallSpeed[1], k) * K.fall * rand(0.86, 1.14) * tall * (0.7 + 0.3 * CFG.rage);
  if (shed) vy = Math.min(vy, (V.gy - y) / 1.15); // rụng ở thấp thì rơi chậm lại cho kịp trở tay
  if (egg) vy = CFG.eggFall * tall;
  G.meteors.push({ kind, x: sx, y, vx: egg ? 0 : (tx - sx) / ((V.gy - y) / vy), vy, r, g: 0, rot: egg ? 0 : rand(0, TAU), vr: egg ? 0 : rand(-2.4, 2.4) * (kind === 'heavy' ? 0.3 : 1), img: pick(rockSet[kind]), held: null, thrown: false, chute: egg, holdT: 0, age: 0, seed: rand(0, 99) });
  G.spawned++;
}

/* một loạt đá rơi liền nhau, có báo trước; viên đầu luôn nhắm vào nhóc */
function shower(n, say = pick(LINES.wave), wait = 0.9) {
  G.banner = { text: say, t: 0 }; Sfx.roar(0.5);
  for (let i = 0; i < n; i++) G.queue.push({ at: G.time + wait + i * 0.3 * (2 - V.room), off: i ? (i % 2 ? 1 : -1) * rand(70, 150) * Math.ceil(i / 2) * V.room : 0 });
}

/* đá tinh ranh: lần đầu bị với tay thì nhảy né, rồi nhắm lại vào nhóc */
function dodge(m, p) {
  const s = m.x + (m.x >= p.x ? 1 : -1) * CFG.dodge < 50 || m.x + (m.x >= p.x ? 1 : -1) * CFG.dodge > V.W - 50 ? -1 : 1;
  m.dodged = true; m.slick = 0.34; m.dash = { t: 0.2, v: ((m.x >= p.x ? 1 : -1) * s * CFG.dodge) / 0.2 }; m.vr = rand(-9, 9);
  Sfx.slip(); floatText(pick(LINES.dodge), m.x, m.y - m.r - 22, '#e6c4ff', 26);
}

function release(m, vx, vy) {
  if (m.held) { m.held.meteor = null; m.held = null; }
  m.vx = vx; m.vy = vy; m.g = CFG.gravity * (V.H / 720);
}

function throwRock(p) {
  const m = p.meteor, now = performance.now(), h = p.hist.filter((s) => now - s.t < 110);
  let vx = 0, vy = 0, top = CFG.throwMax;
  if (h.length > 1) {
    const a = h[0], b = h[h.length - 1], dt = Math.max(0.012, (b.t - a.t) / 1000);
    vx = (b.x - a.x) / dt; vy = (b.y - a.y) / dt;
  }
  if (m.kind === 'heavy') { vx = m.vx * 1.15; vy = m.vy * 1.15; top = CFG.heavyThrowMax; } // đá nặng bay theo đà của chính nó
  else { const k = Math.min(1.15, Math.sqrt(30 / m.r)); vx *= k; vy *= k; }
  const v = Math.hypot(vx, vy);
  if (v > top) { vx *= top / v; vy *= top / v; }
  const threat = m.threat;
  release(m, vx, vy);
  if (m.kind === 'egg') { // đặt nhẹ thì trứng bay dù tiếp, quăng mạnh là mất
    m.chute = v < 420; if (m.chute) { m.vx = clamp(vx, -120, 120); m.g = 0; } else { m.thrown = true; m.thrownAt = G.clock; Sfx.fling(); }
    return;
  }
  if (v > 260) {
    m.thrown = true; m.thrownAt = G.clock; G.thrown++; Sfx.fling(); sparkle(m.x, m.y, 5, 90);
    // chỉ mừng khi viên vừa ném thật sự không còn rơi gần nhóc
    if (threat && near(landing(m).x) > 170 && dino.state !== 'hit' && dino.tier < 3) { dino.feel('happy', 0.9); if (dino.bubble || Math.random() < 0.4) dino.say(LINES.saved, { force: true }); Sfx.giggle(); hearts(dino.x, V.gy - 118, 2); }
  }
}

function hitGround(m) {
  const K = KINDS[m.kind], d = near(m.x), fire = m.kind === 'fire';
  explode(m.x, V.gy - 6, m.r, fire ? 'blue' : 'hot');
  G.craters.push({ x: m.x, r: m.r * 1.25, t: 0 });
  shake(4 + m.r * (m.kind === 'heavy' ? 0.3 : 0.22));
  Sfx.boom(clamp(1 - d / 500, 0, 1));
  if (fire && m.x > -20 && m.x < V.W + 20) { G.fires.push({ x: m.x, t: 0, w: 44, seed: rand(0, 9) }); Sfx.sizzle(); }
  if (d < m.r * 0.6 + 26 && dino.y < 60) hitDino(m);
  else frighten(d, K.scare);
}

function frighten(d, power) {
  const R = CFG.scareRadius * V.room;
  if (d < R && dino.state !== 'dance' && !G.buff) dino.scare((1 - d / R) * CFG.scareMax * power);
}

function hitDino(m) {
  if (dino.inv > 0 || G.mode !== 'play') return;
  G.ownGoal = !!((m.thrown && !m.bounced) || m.held); dino.hurt(G.ownGoal);
  Sfx.hit(); shake(16); G.flash = 1; G.freeze = 0.09;
  for (let i = 0; i < 10; i++) part({ kind: 'puff', x: dino.x + rand(-26, 26), y: V.gy - rand(10, 90), vx: rand(-60, 60), vy: rand(-90, -20), life: rand(0.6, 1.2), r: rand(8, 16), cols: ['#5e5566', '#2c2531'] });
  if (dino.hp <= 0) lose();
}

function burst(m) { // đá nứt bung thành ba
  m.dead = true; Sfx.crack(3); explode(m.x, m.y, m.r * 0.5, 'gold');
  for (const d of [-1, 0, 1]) G.meteors.push({ kind: 'shard', x: m.x + d * 16, y: m.y, vx: m.vx * 0.5 + (d * 135 + rand(-26, 26)) * V.room, vy: m.vy * rand(0.85, 1.05), r: rand(...KINDS.shard.r), g: 0, rot: rand(0, TAU), vr: rand(-6, 6), img: pick(rockSet.shard), held: null, thrown: false, holdT: 0, age: 0, seed: rand(0, 99) });
}

/* ---------- Trứng ---------- */
function eggLost(m) {
  m.dead = true; if (m.held) { m.held.meteor = null; m.held.spent = true; m.held = null; }
  for (let i = 0; i < 9; i++) part({ kind: 'shell', x: m.x, y: m.y, vx: rand(-190, 190), vy: rand(-260, -40), g: 900, life: rand(0.6, 1), r: rand(5, 9), vr: rand(-10, 10) });
  Sfx.crack(2); if (dino.state === 'hit') return;
  dino.scare(CFG.eggLost); dino.feel('pout', 1.6); dino.say(LINES.eggLost, { force: true });
}
function eggSaved(m, onHead) {
  m.dead = true; G.eggs++;
  G.nests.push({ x: clamp(m.x + (onHead ? (dino.x > V.W / 2 ? -60 : 60) : 0), 70, V.W - 70), t: 0 });
  sparkle(m.x, V.gy - 30, 12, 170); hearts(dino.x, V.gy - 112, 3); Sfx.notes([659, 784, 1047], 0.08, 0.16);
  dino.calm(CFG.eggCalm); if (dino.state === 'hit') return;
  if (dino.hp < CFG.hearts) { dino.hp++; floatText('+1 heart', dino.x, V.gy - 150, '#ff9db4', 26); }
  dino.feel('star', 1.4); dino.hop(240); dino.say(onHead ? LINES.eggOnHead : LINES.eggSaved, { force: true });
}

/* ---------- Boss ---------- */
function makeBoss() {
  const r = Math.min(V.W, V.H) * 0.2, home = r * 0.9 + (V.W < 700 ? 74 : 24); // chừa chỗ cho thanh máu
  return { x: V.W / 2, y: -r * 1.2, r, hp: CFG.bossHp, max: CFG.bossHp, t: 0, hurt: 0, kick: 0, talk: 0, dead: 0, psyched: false, sneeze: CFG.bossSneeze * 0.8, home, speed: (V.gy - r * 0.86 - home) / level().duration };
}
const bossDepth = (b) => clamp((b.y - b.home) / (V.gy - b.r * 0.86 - b.home), 0, 1);
function updateBoss(dt) {
  const b = G.boss; b.t += dt; b.hurt = Math.max(0, b.hurt - dt); b.talk = Math.max(0, b.talk - dt);
  if (b.dead > 0) { // giả chết: rũ xuống, im lặng, rồi bật dậy
    b.y += 34 * dt; if ((b.dead -= dt) > 0) return;
    b.dead = 0; b.hp = CFG.bossPsych; b.kick = 60 * (V.H / 720); b.sneeze = 2.2; b.talk = 1.6; b.line = 'PSYCH!'; Sfx.roar(1.6); shake(14); dino.scare(45); G.queue = []; shower(3, 'It was faking!', 0.7); return;
  }
  if (b.t > 2 && (b.sneeze -= dt) < 1 && !b.itch) { b.itch = true; b.talk = 1; b.line = 'AAAH… AAAAH…'; }
  if (b.sneeze <= 0) { b.itch = false; b.sneeze = CFG.bossSneeze * (b.psyched ? 0.7 : 1); b.talk = 1; b.line = 'CHOO!'; shake(9); Sfx.boom(0.5); for (let i = -1; i <= 1; i++) spawn({ shed: true, target: dino.x + i * 135 * V.room }); }
  if (b.kick > 0) { const d = Math.min(b.kick, (b.kick * 7 + 12) * dt); b.kick -= d; b.y -= d; } else if (b.y < b.home) b.y += Math.min(b.home - b.y, (260 * (V.H / 720)) * dt); else b.y += b.speed * dt;
  b.y = Math.max(b.y, b.t < 2 ? -b.r * 1.2 : b.home * 0.7);
  b.x = V.W / 2 + Math.sin(b.t * 0.33) * Math.min(V.W * 0.2, V.W / 2 - b.r * 0.9);
  if (bossDepth(b) > 0.7 && dino.state !== 'hit' && !G.buff) dino.dread(7 * dt);
  if (b.y + b.r * 0.86 >= V.gy) { explode(b.x, V.gy - 20, b.r * 0.9); shake(26); G.flash = 1; Sfx.hit(); dino.hp = 0; G.crushed = true; lose(); }
}
function hitBoss(m) {
  const b = G.boss, dmg = KINDS[m.kind].dmg, a = Math.atan2(m.y - b.y, m.x - b.x), x = b.x + Math.cos(a) * b.r * 0.85, y = b.y + Math.sin(a) * b.r * 0.85;
  m.dead = true; if (m.held) { m.held.meteor = null; m.held.spent = true; m.held = null; }
  explode(x, y, m.r * 1.1, m.kind === 'fire' ? 'blue' : 'gold'); sparkle(x, y, 12, 300); shake(9); G.freeze = 0.06; Sfx.clonk(); Sfx.boom(0.4);
  if (b.dead > 0) return;
  b.hp = Math.max(0, b.hp - dmg); b.hurt = 0.6; b.kick += CFG.bossKick * dmg * (V.H / 720); floatText(dmg > 1 ? `-${dmg}!` : '-1', x, y - 10, '#ffe97a', 34);
  if (b.hp <= 0 && b.psyched) { bossDown(); return; }
  if (b.hp <= 0) { b.psyched = true; b.dead = 2.1; b.hurt = b.kick = b.talk = 0; b.itch = false; dino.calm(60); dino.feel('star', 1.8); dino.hop(320); dino.say(LINES.bossDead, { force: true, dur: 1.8 }); Sfx.notes([523, 659, 784, 1047], 0.1, 0.16); return; }
  if (b.talk <= 0) { b.talk = 1.5; b.line = pick(LINES.bossTalk); }
  if (dino.state !== 'hit' && dino.state !== 'trip') { dino.calm(9); dino.feel('happy', 1); dino.hop(240); dino.say(LINES.bossHit, { force: true, chance: 0.6 }); }
}
function bossDown() {
  const b = G.boss; G.boss = null; G.flash = 1; shake(24); Sfx.smash(5); Sfx.roar(1.2);
  for (let i = 0; i < 7; i++) explode(b.x + rand(-0.6, 0.6) * b.r, b.y + rand(-0.6, 0.6) * b.r, b.r * rand(0.25, 0.5), i % 2 ? 'gold' : 'hot');
  win();
}

/* ---------- Mỗi khung hình ---------- */
function updateMeteors(dt) {
  const list = G.meteors, tall = V.H / 720, pace = skyPace(), real = dt;
  let danger = null, dangerT = 1e9;
  for (const m of list) {
    dt = m.held || m.thrown || harmless(m) ? real : real * pace;
    const K = KINDS[m.kind]; m.age += dt; m.rot += m.vr * dt;
    if (m.held) {
      const p = m.held, k = 1 - Math.exp(-dt * K.drag), ox = m.x, oy = m.y;
      m.x += (p.x - m.x) * k; m.y += (p.y - m.y) * k;
      m.y = Math.min(m.y, V.gy - m.r * 0.7);
      m.vx = (m.x - ox) / Math.max(dt, 0.001); m.vy = (m.y - oy) / Math.max(dt, 0.001);
      if ((m.holdT += dt) > K.hold) {
        p.spent = true; p.hot = m.kind === 'amber' ? 0 : 0.7; release(m, m.vx * 0.25, 40);
        Sfx.slip(); floatText(m.kind === 'heavy' ? 'Too heavy!' : m.kind === 'amber' ? 'Too sticky!' : 'Too hot!', p.x, p.y - 44, '#ffcf5a', 22);
      }
    } else if (m.chute) { // trứng lơ lửng dưới chiếc lá
      m.vx *= 1 - 1.5 * dt; m.vy += (CFG.eggFall * tall - m.vy) * Math.min(1, dt * 4);
      m.x = clamp(m.x + (m.vx + Math.cos(m.age * 1.7 + m.seed) * 26) * dt, 50, V.W - 50); m.y += m.vy * dt; m.rot = Math.sin(m.age * 1.7 + m.seed) * 0.16; m.land = { x: m.x, t: (V.gy - m.y) / m.vy }; m.threat = false;
    } else {
      if (m.slick > 0) m.slick -= dt;
      if (m.dash) { m.x = clamp(m.x + m.dash.v * dt, 40, V.W - 40); if ((m.dash.t -= dt) <= 0) { m.dash = null; m.vx = clamp((dino.x + rand(-40, 40) - m.x) / Math.max(0.3, (V.gy - m.y) / m.vy), -260, 260); } }
      m.vy += m.g * dt; m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.thrown && (m.gone || m.back) && m.vy > CFG.backSpeed * tall) { m.vy = CFG.backSpeed * tall; m.g = 0; } // rơi lại thì cũng không nhanh quá mức kịp nhìn
      if (m.y < -m.r) m.gone = true; else if (m.gone && m.thrown) { m.gone = false; m.back = true; floatText("It's back!", m.x, 100, '#ffe97a', 24); }
      if (m.kind === 'amber' && !m.g && !m.thrown) m.x = clamp(m.x + Math.cos(m.age * 1.6 + m.seed) * 24 * dt, 40, V.W - 40);
      const L = landing(m); if (pace < 1 && !m.thrown) L.t /= pace; m.land = L;
      m.threat = !harmless(m) && near(L.x) < 100 + m.r;
      if (m.threat && L.t < dangerT) { danger = m; dangerT = L.t; }
      if (m.kind === 'split' && !m.thrown && m.y > V.gy * CFG.splitAt) burst(m);
    }
  }
  dt = real;
  // va chạm giữa các viên
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    let a = list[i], b = list[j]; if (a.kind === 'amber' || b.kind === 'amber') continue;
    if (a.dead || b.dead || Math.hypot(a.x - b.x, a.y - b.y) > a.r + b.r + (a.kind === 'egg' || b.kind === 'egg' ? -4 : 8)) continue;
    if (a.kind === 'egg' || b.kind === 'egg') { // đá trúng trứng thì trứng vỡ
      const e = a.kind === 'egg' ? a : b, o = e === a ? b : a; if (o.kind !== 'egg' && !o.held) eggLost(e); continue;
    }
    if (a.held || b.held || !(a.thrown || b.thrown)) continue;
    if (b.kind === 'heavy') [a, b] = [b, a];
    b.dead = true; if (a.kind === 'heavy' && b.kind !== 'heavy') { a.vx *= 0.85; a.vy *= 0.85; } else a.dead = true; // đá nặng cán qua viên khác
    smash((a.x + b.x) / 2, (a.y + b.y) / 2, a.r + b.r);
  }
  const boss = G.boss;
  for (const m of list) {
    if (m.dead || G.mode !== 'play') continue;
    if (m.kind === 'amber') { // thả hoặc ném trúng nhóc thì có skill, chạm đất hay bay mất là hỏng
      if (!m.held && Math.hypot(m.x - dino.x, m.y - heroY()) < m.r + 46) gulp(m); else if (!m.held && (m.y + m.r * 0.6 >= V.gy || m.x < -60 || m.x > V.W + 60)) amberLost(m); continue;
    }
    if (buffed('shell') && !harmless(m) && !(m.bounced && G.clock - m.thrownAt < 0.25) && Math.hypot(m.x - dino.x, m.y - heroY()) < m.r + SHELL_R) { bounce(m); continue; }
    if (boss && m.kind !== 'egg' && (m.thrown || (m.held && Math.hypot(m.vx, m.vy) > 500)) && Math.hypot(m.x - boss.x, m.y - boss.y) < boss.r * 0.92 + m.r * 0.4) { hitBoss(m); continue; }
    const dx = m.x - dino.x, dy = m.y - (V.gy - dino.y - 52), touch = Math.hypot(dx * 1.12, dy) < m.r + 34;
    if (m.kind === 'egg') {
      if (m.chute && !m.held && (touch || m.y + m.r >= V.gy)) eggSaved(m, touch);
      else if (!m.chute && !m.held && (m.y + m.r >= V.gy || m.x < -60 || m.x > V.W + 60 || m.y < -400)) { if (m.y + m.r >= V.gy) dust(m.x, 5); eggLost(m); }
    } else if (dino.inv <= 0 && touch) {
      m.dead = true; explode(m.x, m.y, m.r, m.kind === 'fire' ? 'blue' : m.thrown ? 'gold' : 'hot'); Sfx.boom(1);
      if (m.held) { m.held.meteor = null; m.held.spent = true; }
      hitDino(m);
    } else if (!m.held && m.y + m.r * 0.5 >= V.gy) { m.dead = true; hitGround(m); }
    else if (m.x < -90 || m.x > V.W + 90) { // ném lên trời không tính là xong, nó sẽ rơi lại
      m.dead = true;
      if (m.thrown) { Sfx.away(); sparkle(clamp(m.x, 16, V.W - 16), clamp(m.y, 16, V.H), 5, 100); }
    }
  }
  if (G.mode !== 'play') return; // vừa thắng hoặc thua ngay trong khung này
  G.meteors = G.meteors.filter((m) => !m.dead);

  // chưa rơi đã sợ: đá càng sát đầu càng sợ nhanh
  dino.alert = !danger ? 0 : dangerT < 0.75 ? 2 : dangerT < 1.8 ? 1 : 0;
  let dread = 0;
  for (const m of G.meteors) {
    if (G.buff || m.held || !m.land || m.y < 0 || harmless(m)) continue;
    dread += clamp(1 - m.land.t / CFG.dreadTime, 0, 1) * clamp(1.3 - near(m.land.x) / CFG.dreadRadius, 0, 1) * (m.kind === 'shard' ? 0.5 : 1);
  }
  if (dread > 0 && dino.state !== 'hit') dino.dread(Math.min(1.8, dread) * CFG.dreadRate * dt);
  // hoảng lên là nhóc chạy thẳng vào chỗ sắp nổ
  if ((G.dumbCd -= dt) <= 0 && !G.buff && dino.tier >= 1 && dino.state === 'walk' && dino.petting <= 0) {
    const m = G.meteors.find((o) => o.land && !o.held && !harmless(o) && o.y > 0 && o.land.t > 0.5 && o.land.t < 2.1 && near(o.land.x) > 60 && near(o.land.x) < 300);
    if (m) { G.dumbCd = rand(1.4, 2.6); if (Math.random() < CFG.wrongWay) { if (Math.sign(m.land.x - dino.x) !== dino.dir) dino.startTurn(); else dino.stateT = Math.max(dino.stateT, 0.8); dino.say(LINES.wrongWay, { chance: 0.6 }); } }
  }
  let tgt = danger;
  if (!tgt) for (const m of G.meteors) if (!tgt || Math.abs(m.x - dino.x) < Math.abs(tgt.x - dino.x)) tgt = m;
  if (!tgt) tgt = G.boss;
  if (tgt) { const a = Math.atan2(tgt.y - (V.gy - 70), tgt.x - dino.x); dino.lookWant = { x: Math.cos(a), y: Math.sin(a) }; }
  else dino.lookWant = { x: dino.f * 0.5, y: 0 };
}

/* lửa cháy dưới đất: nhóc không dám đi qua */
function updateFires(dt) {
  for (const f of G.fires) {
    f.t += dt; const dx = f.x - dino.x, d = Math.abs(dx); if (dino.state === 'dance' || dino.state === 'hit') continue;
    if (d < f.w + 46) { dino.dread(20 * dt); if (dino.state === 'walk' && Math.sign(dx) === dino.dir && d > 12) { dino.startTurn(); dino.say(LINES.fire, { chance: 0.7 }); } }
  }
  G.fires = G.fires.filter((f) => f.t < CFG.burnTime);
}

function smash(x, y, r) {
  G.smashed++; G.combo++; G.comboT = 3.2; G.freeze = 0.06;
  explode(x, y, r * 0.75, 'gold'); sparkle(x, y, 14, 330); shake(8); Sfx.smash(G.combo);
  floatText(G.combo > 1 ? `Combo x${G.combo}!` : 'Nice one!', x, y - 20, '#ffe97a', 30);
  const d = Math.hypot(x - dino.x, y - (V.gy - 50));
  if (d < 170) frighten(d + 60, 0.7);
  else if (dino.state !== 'hit' && dino.state !== 'trip') { dino.calm(CFG.smashCalm); dino.feel('star', 1.3); dino.hop(260); dino.say(LINES.smash, { force: true }); }
}
