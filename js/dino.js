'use strict';

/* Chú khủng long: tâm trạng, hành vi và cách vẽ.
   Thân được dựng theo hướng nhìn f (-1 trái, 0 nhìn thẳng, 1 phải) nên khi đổi
   hướng nhóc quay đầu qua mặt trước, đó cũng là tín hiệu báo trước cho người chơi. */

const SKIN = { body: '#8be0a8', shade: '#64c592', line: '#23484b', belly: '#fff2cc', spike: '#ff9471', blush: '#ff8a9b', shell: '#fffaf0', spot: '#ffc9a3' };
const SOOT = { body: '#544d5a', shade: '#443e4a', line: '#1c1822', belly: '#736b76', spike: '#3f3945', blush: '#7d6470', shell: '#8d8790', spot: '#6d6772' };
const GHOST = { body: '#f4f8ff', shade: '#d9e4fb', line: '#7f8fc4', belly: '#ffffff', spike: '#cfdcfa', blush: '#ffb3c6', shell: '#ffffff', spot: '#dfe8ff' };

const MOODS = {
  calm: { eyes: 'dot', mouth: 'cat', arms: 'walk', blush: 1 },
  hum: { eyes: 'closed', mouth: 'o', arms: 'walk', blush: 1 },
  nervous: { eyes: 'wide', eyeR: 9.5, pupil: 5, mouth: 'wavy', brows: 1, arms: 'mouth', sweat: 1, blush: 0.6 },
  scared: { eyes: 'wide', eyeR: 11, pupil: 3.4, mouth: 'gasp', brows: 1, arms: 'flap', sweat: 1, blue: 0.6, bead: 1 },
  panic: { eyes: 'wide', eyeR: 13, pupil: 2, mouth: 'scream', arms: 'flail', blue: 1, tears: 1 },
  happy: { eyes: 'happy', mouth: 'open', arms: 'cheer', blush: 1.5 },
  star: { eyes: 'star', mouth: 'open', arms: 'cheer', blush: 1.4 },
  pet: { eyes: 'happy', mouth: 'cat', arms: 'cheeks', blush: 2 },
  relief: { eyes: 'closed', mouth: 'o', arms: 'walk', sweat: 1, blush: 1 },
  hide: { eyes: 'peek', mouth: 'wavy', arms: 'hide', blue: 0.6 },
  oops: { eyes: 'squeeze', mouth: 'wavy', arms: 'flail', bead: 1, blush: 1 },
  dizzy: { eyes: 'spiral', mouth: 'tongue', arms: 'limp' },
  pout: { eyes: 'angry', mouth: 'pout', arms: 'limp', blush: 2 },
  zen: { eyes: 'closed', mouth: 'cat', arms: 'cheeks', blush: 1.4 },
  spicy: { eyes: 'squeeze', mouth: 'scream', arms: 'flail', bead: 1, blush: 3 },
  smart: { eyes: 'dot', mouth: 'cat', arms: 'walk', blush: 1, glasses: 1 },
};

class Dino {
  constructor(x) { this.emit = () => {}; this.reset(x); }

  reset(x) {
    this.x = x; this.y = 0; this.vx = 0; this.vy = 0;
    this.dir = Math.random() < 0.5 ? -1 : 1; this.f = this.dir;
    this.fear = 0; this.hp = CFG.hearts; this.lastTier = 0; this.sinceScare = 9;
    this.state = 'walk'; this.stateT = 2; this.idleKind = 'look';
    this.t = 0; this.phase = 0; this.tilt = 0; this.stepSide = 0;
    this.squash = 1; this.squashV = 0;
    this.moodName = null; this.moodT = 0;
    this.inv = 0; this.soot = 0; this.alert = 0; this.petting = 0;
    this.shellA = 0; this.shellV = 0;
    this.blink = 2; this.look = { x: 0, y: 0 }; this.lookWant = { x: 0, y: 0 };
    this.bubble = null; this.bubbleCd = 0;
    this.steer = null; this.buffMood = null; // skill đang điều khiển: tốc độ muốn chạy và vẻ mặt
  }

  get tier() { const [a, b, c] = CFG.tiers; const f = this.fear; return f < a ? 0 : f < b ? 1 : f < c ? 2 : 3; }

  say(list, { force = false, chance = 1, dur = 1.7 } = {}) {
    if (!force && (this.bubbleCd > 0 || Math.random() > chance)) return;
    this.bubble = { text: pick(list), t: 0, dur };
    this.bubbleCd = dur + 1.3;
  }

  feel(name, dur) { this.moodName = name; this.moodT = dur; }
  go(state, t) { this.state = state; this.stateT = t; }

  hop(v) { if (this.y <= 0) { this.vy = v; this.y = 0.01; } }

  scare(amount) {
    const before = this.fear;
    this.fear = clamp(this.fear + amount, 0, 100);
    this.sinceScare = 0;
    if (amount > 10) {
      this.moodT = 0;
      this.hop(170 + amount * 5);
      this.shellV += rand(-9, 9);
      if (this.fear > before) Sfx.squeak(this.tier);
      if ((this.state === 'walk' || this.state === 'idle') && Math.random() < 0.5) this.startTurn();
      else if (this.state === 'idle') this.go('walk', 0.6);
    }
  }

  /* sợ âm ỉ khi thấy đá đang lao tới, không giật mình */
  dread(amount) { this.fear = Math.min(100, this.fear + amount); this.sinceScare = Math.min(this.sinceScare, 0.7); }

  calm(amount) { this.fear = Math.max(0, this.fear - amount); }

  hurt(byGod) {
    this.hp--;
    this.fear = clamp(this.fear + CFG.scareHit, 0, 100);
    this.sinceScare = 0;
    this.inv = 2.6; this.soot = 1.9; this.moodT = 0;
    this.tilt = 0; this.vy = 430; this.y = 0.01;
    this.shellV += 16 * (Math.random() < 0.5 ? -1 : 1);
    this.go('hit', 1.35);
    this.say(byGod ? LINES.hitByGod : LINES.hit, { force: true });
  }

  startTurn() {
    this.go('turn', [0.45, 0.36, 0.3, 0.26][this.tier]);
    this.turned = false;
    this.turnHalf = this.stateT / 2;
  }

  /* Hết một quãng thì chọn ngẫu nhiên việc tiếp theo, tuỳ mức sợ. */
  decide() {
    const r = Math.random(), t = this.tier;
    const walk = () => this.go('walk', rand(...[[1.4, 3], [0.9, 2], [0.6, 1.4], [0.45, 1]][t]));
    if (t === 0) {
      if (r < 0.35) {
        this.go('idle', rand(1.1, 2.2));
        this.idleKind = Math.random() < 0.6 ? 'hum' : 'look';
        this.say(LINES.calm, { chance: 0.45 });
      } else if (r < 0.68) this.startTurn();
      else walk();
    } else if (t === 1) {
      if (r < 0.14) { this.go('idle', rand(0.5, 1)); this.idleKind = 'look'; }
      else if (r < 0.68) this.startTurn();
      else walk();
    } else if (t === 2) {
      if (r < 0.2) { this.go('cower', rand(1, 1.5)); this.say(LINES.hide, { chance: 0.7 }); }
      else if (r < 0.74) this.startTurn();
      else walk();
    } else if (r < 0.2) {
      this.go('trip', 1.05); this.emit('trip'); this.say(LINES.trip, { force: true, dur: 0.9 });
    } else if (r < 0.82) this.startTurn();
    else walk();
  }

  update(dt, minX, maxX) {
    this.t += dt;
    this.sinceScare += dt;
    this.moodT = Math.max(0, this.moodT - dt);
    this.inv = Math.max(0, this.inv - dt);
    this.petting = Math.max(0, this.petting - dt);
    this.bubbleCd -= dt;
    if (this.bubble && (this.bubble.t += dt) > this.bubble.dur) this.bubble = null;
    if (this.soot > 0 && (this.soot -= dt) <= 0) { this.soot = 0; this.emit('shake'); }
    if (this.sinceScare > 1.2) this.calm(CFG.calmRate * (0.6 + this.fear / 80) * dt); // càng hoảng thì nguôi càng nhanh, để không kẹt mãi ở mức hoảng loạn

    const tier = this.tier;
    if (tier !== this.lastTier) {
      if (tier > this.lastTier && this.state !== 'hit') {
        this.say(LINES[['calm', 'nervous', 'scared', 'panic'][tier]], { force: tier > 1 });
      } else if (tier === 0 && this.state !== 'dance') {
        this.feel('relief', 1.3); this.say(LINES.relief, { force: true }); Sfx.phew(); this.emit('phew');
      }
      this.lastTier = tier;
    }

    // nhảy + nhún
    if (this.y > 0) {
      this.vy -= 1500 * dt; this.y += this.vy * dt;
      if (this.y <= 0) { this.y = 0; this.vy = 0; this.squashV -= 4; this.emit('land'); }
    }
    const rest = this.state === 'cower' ? 0.76 : 1;
    this.squashV += ((rest - this.squash) * 280 - this.squashV * 15) * dt;
    this.squash = clamp(this.squash + this.squashV * dt, 0.6, 1.3);
    this.shellV += (-this.shellA * 130 - this.shellV * 6) * dt;
    this.shellA = clamp(this.shellA + this.shellV * dt, -0.7, 0.7);

    this.stateT -= dt;
    if (this.steer !== null && (this.state === 'idle' || this.state === 'cower' || this.state === 'turn')) this.go('walk', 1);
    let want = 0;
    switch (this.state) {
      case 'walk':
        if (this.steer !== null) { want = this.steer; if (Math.abs(want) > 25) this.dir = Math.sign(want); break; }
        want = this.dir * CFG.speeds[tier] * (this.petting > 0 ? 0.2 : 1);
        if ((this.x <= minX && this.dir < 0) || (this.x >= maxX && this.dir > 0)) { this.startTurn(); want = 0; }
        else if (this.stateT <= 0) this.decide();
        break;
      case 'turn':
        if (!this.turned && this.stateT <= this.turnHalf) { this.dir *= -1; this.turned = true; }
        if (this.stateT <= 0) this.go('walk', rand(0.6, [2.6, 1.8, 1.2, 0.9][tier]));
        break;
      case 'trip':
        want = this.stateT > 0.8 ? this.dir * 150 : 0;
        if (this.stateT <= 0) { this.hop(200); this.go('walk', 0.6); }
        break;
      case 'hit':
        if (this.stateT <= 0) this.go('walk', 0.7);
        break;
      case 'dance':
        if (this.y <= 0) { this.hop(290); this.dir = Math.random() < 0.4 ? -this.dir : this.dir; }
        break;
      default: // idle, cower
        if (this.stateT <= 0) this.go('walk', rand(0.6, 1.6));
    }

    this.vx += (want - this.vx) * (1 - Math.exp(-dt * 11));
    this.x = clamp(this.x + this.vx * dt, minX, maxX);
    this.phase += Math.abs(this.vx) * dt * 0.115;
    const side = Math.sin(this.phase) > 0 ? 1 : 0;
    if (side !== this.stepSide) { this.stepSide = side; if (tier > 1 && this.y <= 0) this.emit('step'); }

    const fWant = this.state === 'turn' && !this.turned ? 0 : this.dir * (this.state === 'idle' ? 0.55 : 1);
    this.f += (fWant - this.f) * (1 - Math.exp(-dt * 15));
    const tiltWant = this.state === 'trip' ? this.dir * 1.5 : 0;
    this.tilt += (tiltWant - this.tilt) * (1 - Math.exp(-dt * 16));

    this.look.x += (this.lookWant.x - this.look.x) * (1 - Math.exp(-dt * 12));
    this.look.y += (this.lookWant.y - this.look.y) * (1 - Math.exp(-dt * 12));
    if ((this.blink -= dt) < -0.13) this.blink = rand(1.4, 3.8);
  }

  mood() {
    if (this.state === 'hit') return MOODS.dizzy;
    if (this.state === 'trip') return MOODS.oops;
    if (this.state === 'cower') return MOODS.hide;
    if (this.moodT > 0 && this.moodName) return MOODS[this.moodName];
    if (this.buffMood) return MOODS[this.buffMood];
    if (this.state === 'idle' && this.idleKind === 'hum' && this.tier === 0 && !this.alert) return MOODS.hum;
    return [MOODS.calm, MOODS.nervous, MOODS.scared, MOODS.panic][Math.max(this.tier, this.alert)];
  }

  draw(c, gy, shadow = true) {
    const S = this.size || Dino.SCALE, t = this.t, f = this.f, m = this.mood();
    const P = this.soot > 0 ? SOOT : SKIN;
    const lift = clamp(1 - this.y / 240, 0.35, 1);
    if (shadow) { c.fillStyle = 'rgba(30,10,34,.3)'; ellipse(c, this.x, gy + 3, 36 * lift * S, 7 * lift * S); c.fill(); }

    c.save();
    c.translate(this.x, gy - this.y);
    c.scale(S, S);
    const k = clamp(Math.abs(this.tilt) / 1.5, 0, 1);
    if (k > 0.01) { c.translate(0, -lerp(45, 24, k)); c.rotate(this.tilt); c.translate(0, 45); }
    if (this.tier >= 2 && this.state !== 'hit' && this.state !== 'dance' && this.moodT <= 0) c.translate(Math.sin(t * 58) * 1.3, 0);
    let sway = (this.vx / 250) * 0.15;
    if (this.state === 'dance') sway = Math.sin(t * 7) * 0.13;
    if (this.state === 'hit') sway = Math.sin(t * 9) * 0.09;
    c.rotate(sway);
    c.scale(1 / Math.sqrt(this.squash), this.squash);
    if (this.inv > 0 && this.soot <= 0 && Math.sin(t * 34) > 0.2) c.globalAlpha = 0.45;

    const kicking = this.state === 'trip';
    const ph = kicking ? t * 24 : this.phase;
    const stride = clamp(Math.abs(this.vx) / 90, 0, 1.25) + (kicking ? 1 : 0);
    drawBody(c, P, f, ph, stride, t);

    const bob = Math.abs(Math.sin(ph)) * 2.2 * Math.min(1, stride);
    drawArms(c, P, f, m.arms, t, ph, stride, false);
    c.save();
    c.translate(f * 6, -72 - bob + (m.arms === 'hide' ? 5 : 0));
    drawHead(c, P, f, m, { t, look: this.look, blink: this.blink < 0, shell: this.shellA, shellY: clamp(this.vy * 0.012, 0, 6) });
    c.restore();
    drawArms(c, P, f, m.arms, t, ph, stride, true);

    if (this.state === 'hit') {
      for (let i = 0; i < 4; i++) {
        const a = t * 5 + (i * TAU) / 4;
        drawStar(c, Math.cos(a) * 38 + f * 6, -112 + Math.sin(a) * 9, 6, '#ffe066', '#8a5a1a');
      }
    }
    c.restore();
  }
}
Dino.SCALE = 0.92;

function drawStar(c, x, y, r, fill, line) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.48 : r;
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.closePath();
  if (line) { c.strokeStyle = line; c.lineWidth = 2.4; c.lineJoin = 'round'; c.stroke(); }
  c.fillStyle = fill; c.fill();
}

function drawSpike(c, P, x, y, a, s) {
  c.save(); c.translate(x, y); c.rotate(a);
  c.beginPath(); c.moveTo(-s * 0.75, 3); c.quadraticCurveTo(-s * 0.3, -s * 0.9, 0, -s); c.quadraticCurveTo(s * 0.3, -s * 0.9, s * 0.75, 3); c.closePath();
  c.fillStyle = P.spike; c.strokeStyle = P.line; c.lineWidth = 3; c.lineJoin = 'round';
  c.stroke(); c.fill(); c.restore();
}

function drawBody(c, P, f, ph, stride, t) {
  c.lineJoin = c.lineCap = 'round';
  const wag = Math.sin(t * 5 + ph) * 4;

  // chân
  for (const s of [-1, 1]) {
    const a = ph + (s > 0 ? Math.PI : 0);
    const x = s * (11 - 2 * Math.abs(f)) + Math.sin(a) * 9 * f * stride;
    const y = -Math.max(0, Math.cos(a)) * 8 * stride;
    c.beginPath(); c.moveTo(s * 9, -15); c.lineTo(x, y - 6);
    c.strokeStyle = P.line; c.lineWidth = 18; c.stroke();
    ellipse(c, x + f * 3, y - 4, 10.5, 6); c.lineWidth = 6.4; c.stroke();
    c.beginPath(); c.moveTo(s * 9, -15); c.lineTo(x, y - 6);
    c.strokeStyle = P.shade; c.lineWidth = 11.6; c.stroke();
    ellipse(c, x + f * 3, y - 4, 10.5, 6); c.fillStyle = P.shade; c.fill();
  }

  // gai lưng, đuôi, thân
  drawSpike(c, P, -f * 40, -29 + wag * 0.6, -f * 0.75, 7);
  drawSpike(c, P, -f * 28, -34 + wag * 0.3, -f * 0.7, 9);
  drawSpike(c, P, -f * 19, -44, -f * 0.95, 10);
  const tail = new Path2D();
  tail.moveTo(-f * 8, -40);
  tail.quadraticCurveTo(-f * 34, -34, -f * 57, -27 + wag);
  tail.quadraticCurveTo(-f * 34, -8, -f * 6, -6);
  tail.closePath();
  const body = new Path2D();
  body.ellipse(0, -28, 22, 24, 0, 0, TAU);
  c.strokeStyle = P.line; c.lineWidth = 6.4;
  c.stroke(tail); c.stroke(body);
  c.fillStyle = P.body; c.fill(tail); c.fill(body);
  c.save(); c.clip(body);
  c.fillStyle = P.shade; ellipse(c, -f * 16, -20, 18, 28); c.globalAlpha *= 0.55; c.fill(); c.globalAlpha /= 0.55;
  c.fillStyle = P.belly; ellipse(c, f * 8, -22, 14.5, 18); c.fill();
  c.strokeStyle = P.line; c.globalAlpha *= 0.14; c.lineWidth = 2;
  for (const y of [-26, -18, -10]) { c.beginPath(); c.moveTo(f * 8 - 10, y); c.quadraticCurveTo(f * 8, y + 3, f * 8 + 10, y); c.stroke(); }
  c.restore();
}

function drawArms(c, P, f, pose, t, ph, stride, front) {
  // những dáng đưa tay lên mặt phải vẽ sau đầu
  if ((pose === 'walk' || pose === 'limp') === front) return;
  for (const s of [-1, 1]) {
    let sx = s * (13 - 2 * Math.abs(f)) + f * 5, sy = -37, ex, ey, fist = 0;
    switch (pose) {
      case 'mouth': ex = f * 14 + s * 13; ey = -49 + Math.sin(t * 22 + s) * 1.6; break;
      case 'cheeks': ex = f * 10 + s * 25; ey = -61 + Math.sin(t * 9) * 1.5; sx += s * 5; break;
      case 'flap': ex = sx + s * 19; ey = -42 + Math.sin(t * 26 + s) * 7; sx += s * 5; break;
      case 'flail': ex = sx + s * 21; ey = -56 + Math.sin(t * 34 + s * 1.4) * 13; sx += s * 5; break;
      case 'cheer': ex = sx + s * 20; ey = -60 + Math.sin(t * 15) * 5; sx += s * 5; break;
      case 'hide': {
        const peek = s === (f >= 0 ? 1 : -1) && Math.sin(t * 5.2) > 0.25;
        ex = f * 17 + s * 13; ey = peek ? -58 : -73; fist = 3; sx += s * 6; break;
      }
      case 'limp': ex = sx + s * 6; ey = -25; break;
      default: ex = sx + f * 4 + s * 2 + Math.sin(ph + (s > 0 ? 0 : Math.PI)) * 4 * stride; ey = -28;
    }
    const line = () => { c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo((sx + ex) / 2 + s * 3, (sy + ey) / 2 + 2, ex, ey); };
    c.lineCap = 'round';
    c.strokeStyle = P.line; line(); c.lineWidth = 13; c.stroke();
    if (fist) { ellipse(c, ex, ey, 5.5 + fist, 5 + fist); c.lineWidth = 6; c.stroke(); }
    c.strokeStyle = P.body; line(); c.lineWidth = 7; c.stroke();
    if (fist) { ellipse(c, ex, ey, 5.5 + fist, 5 + fist); c.fillStyle = P.body; c.fill(); }
  }
}

const HEAD = new Path2D('M-35 1C-35 -21 -19 -30 0 -30C19 -30 35 -21 35 1C35 19 20 26 0 26C-20 26 -35 19 -35 1Z');

/* Gốc toạ độ là tâm đầu. Dùng chung cho nhóc, hồn ma và icon trên thanh thời gian. */
function drawHead(c, P, f, m, { t = 0, look = { x: 0, y: 0 }, blink = false, shell = 0, shellY = 0 } = {}) {
  c.lineJoin = c.lineCap = 'round';
  drawSpike(c, P, -f * 31, -8, -f * 1.25, 10);
  drawSpike(c, P, -f * 25, -20, -f * 0.85, 11);

  c.save();
  if (m.mouth === 'scream') c.scale(1 + Math.sin(t * 40) * 0.015, 1.06 + Math.sin(t * 37) * 0.02);
  c.strokeStyle = P.line; c.lineWidth = 6.4; c.stroke(HEAD);
  c.fillStyle = P.body; c.fill(HEAD);

  c.save(); c.clip(HEAD);
  c.fillStyle = P.belly; ellipse(c, f * 14, 13, 23, 14); c.fill();
  if (m.blush) {
    c.fillStyle = P.blush;
    const a = c.globalAlpha; c.globalAlpha = a * Math.min(0.9, 0.5 * m.blush);
    for (const s of [-1, 1]) { ellipse(c, f * 10 + s * (25 - 3 * Math.abs(f)), 6, 6.5 + m.blush, 4.2 + m.blush * 0.5); c.fill(); }
    c.globalAlpha = a;
  }
  if (m.blue) { // tái mét
    const g = c.createLinearGradient(0, -26, 0, 8 + m.blue * 14);
    g.addColorStop(0, `rgba(72,88,190,${0.72 * m.blue})`); g.addColorStop(1, 'rgba(72,88,190,0)');
    c.fillStyle = g; c.fillRect(-40, -34, 80, 64);
    c.strokeStyle = `rgba(40,48,130,${0.55 * m.blue})`; c.lineWidth = 1.8;
    for (let i = -2; i <= 2; i++) { const x = -f * 8 + i * 6; c.beginPath(); c.moveTo(x, -31); c.lineTo(x, -17 + (i % 2) * 3); c.stroke(); }
  }
  c.restore();

  drawMouth(c, P, f * 15, 12, m.mouth, t, m.thin);
  c.fillStyle = P.line;
  for (const s of [-1, 1]) { ellipse(c, f * 16 + s * 4, 3.5, 1.3, 1.7); c.fill(); }

  const gap = 15.5 - 2 * Math.abs(f), ex = f * 11;
  if (m.tears) drawTears(c, ex, gap, f, t);
  for (const s of [-1, 1]) {
    const far = s === (f > 0 ? -1 : 1) ? 1 - 0.1 * Math.abs(f) : 1;
    c.save(); c.translate(ex + s * gap, -6); c.scale(far, far);
    drawEye(c, P, s, f, m, t, look, blink); c.restore();
    if (m.brows) {
      c.strokeStyle = P.line; c.lineWidth = 2.8; c.beginPath();
      c.moveTo(ex + s * (gap + 6), -18); c.quadraticCurveTo(ex + s * gap, -22, ex + s * (gap - 6), -23); c.stroke();
    }
    if (m.bead) {
      const w = 1 + Math.sin(t * 14 + s) * 0.18;
      c.fillStyle = '#a5e4ff'; c.strokeStyle = '#4aa3d8'; c.lineWidth = 1.4;
      ellipse(c, ex + s * (gap + 7), 3, 3.6 * w, 4.4 / w); c.fill(); c.stroke();
    }
  }
  c.restore();

  drawShell(c, P, f, shell, shellY);
  if (m.glasses) { // kính của Big Brain
    const g = 15.5 - 2 * Math.abs(f), x = f * 11; c.strokeStyle = P.line; c.lineWidth = 3.4; for (const s of [-1, 1]) { ellipse(c, x + s * g, -5, 11.5, 11.5); c.fillStyle = 'rgba(255,255,255,.3)'; c.fill(); c.stroke(); c.save(); c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.beginPath(); c.arc(x + s * g, -5, 7.5, -2.6, -1.8); c.stroke(); c.restore(); }
    c.beginPath(); c.moveTo(x - g + 11.5, -6); c.quadraticCurveTo(x, -10, x + g - 11.5, -6); c.stroke();
  }
  if (m.sweat) {
    const k = (t * 0.9) % 1, x = -f * 22 - (f === 0 ? 22 : 0), y = -22 + k * 20;
    c.save(); c.translate(x, y); c.globalAlpha *= k > 0.75 ? (1 - k) * 4 : 1;
    c.beginPath(); c.moveTo(0, -7); c.quadraticCurveTo(6, 1, 0, 4.5); c.quadraticCurveTo(-6, 1, 0, -7); c.closePath();
    c.fillStyle = '#a5e4ff'; c.strokeStyle = '#3d8fc4'; c.lineWidth = 1.8; c.stroke(); c.fill(); c.restore();
  }
}

function drawEye(c, P, s, f, m, t, look, blink) {
  const L = P.line;
  c.strokeStyle = L; c.fillStyle = L; c.lineWidth = 3.4;
  const wide = (r, p) => {
    ellipse(c, 0, -1, r, r * 1.08); c.fillStyle = '#fff'; c.fill(); c.lineWidth = m.thin ? 1.5 : 2.6; c.stroke(); // thin: nét mảnh hơn khi cận cảnh
    const q = r - p - 2, j = p < 4 ? Math.sin(t * 47 + s) * 0.8 : 0;
    ellipse(c, look.x * q + j, -1 + look.y * q, p, p * 1.08); c.fillStyle = L; c.fill();
    if (p > 3) { c.fillStyle = '#fff'; ellipse(c, look.x * q - p * 0.3, -1 + look.y * q - p * 0.35, p * 0.32, p * 0.32); c.fill(); }
  };
  switch (m.eyes) {
    case 'dot':
      if (blink) { c.beginPath(); c.moveTo(-6, 1); c.quadraticCurveTo(0, 4, 6, 1); c.stroke(); break; }
      ellipse(c, look.x * 1.6, look.y * 1.4, 6.6, 8.4); c.fill();
      c.fillStyle = '#fff';
      ellipse(c, look.x * 2 - 2, -3.4 + look.y, 2.7, 3); c.fill();
      ellipse(c, look.x * 2 + 2.3, 3 + look.y, 1.3, 1.4); c.fill();
      break;
    case 'wide': if (blink && m.pupil > 4) { c.beginPath(); c.moveTo(-7, 0); c.quadraticCurveTo(0, 4, 7, 0); c.stroke(); } else wide(m.eyeR, m.pupil); break;
    case 'closed': c.beginPath(); c.moveTo(-6.5, -1); c.quadraticCurveTo(0, 6, 6.5, -1); c.stroke(); break;
    case 'happy': c.beginPath(); c.moveTo(-7, 3); c.quadraticCurveTo(0, -10, 7, 3); c.lineWidth = 3.8; c.stroke(); break;
    case 'squeeze': c.beginPath(); c.moveTo(s * 6, -6); c.lineTo(-s * 5, 0); c.lineTo(s * 6, 6); c.lineWidth = 3.8; c.stroke(); break;
    case 'peek': wide(9.5, 3.4); break; // tay che bên ngoài, hé ra mới thấy
    case 'star': {
      const r = 10 + Math.sin(t * 12) * 1.2; drawStar(c, 0, 0, r, '#ffe04a', L); break;
    }
    case 'spiral': {
      ellipse(c, 0, 0, 10, 10.5); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.4; c.stroke();
      c.beginPath();
      for (let a = 0; a < 13; a += 0.4) { const r = a * 0.6, b = a * 1.0 + t * 9 * s; c.lineTo(Math.cos(b) * r, Math.sin(b) * r); }
      c.lineWidth = 1.9; c.stroke(); break;
    }
    case 'angry':
      ellipse(c, 0, 1, 6, 7); c.fill(); c.fillStyle = '#fff'; ellipse(c, -2, -2, 2.2, 2.4); c.fill();
      c.beginPath(); c.moveTo(-s * 7, -5); c.lineTo(s * 7, -11); c.lineWidth = 3.4; c.stroke(); break;
  }
}

function drawMouth(c, P, x, y, kind, t, thin) {
  c.save(); c.translate(x, y);
  c.strokeStyle = P.line; c.lineWidth = thin ? 1.7 : 2.8;
  const cave = (path, tongueY, tw, th) => {
    c.fillStyle = '#7a2338'; path(); c.fill();
    c.save(); path(); c.clip(); c.fillStyle = '#ff7f8f'; ellipse(c, 0, tongueY, tw, th); c.fill(); c.restore();
    path(); c.stroke();
  };
  const tooth = (tx, ty) => { c.beginPath(); c.moveTo(tx - 2.6, ty); c.lineTo(tx, ty + 4.6); c.lineTo(tx + 2.6, ty); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1.3; c.stroke(); };
  switch (kind) {
    case 'cat':
      c.beginPath(); c.moveTo(-8, -1); c.quadraticCurveTo(-5, 5, 0, 0); c.quadraticCurveTo(5, 5, 8, -1); c.stroke(); tooth(5, 1.6); break;
    case 'o': ellipse(c, 0, 2, 3.4 + Math.sin(t * 9) * 0.5, 4); c.fillStyle = '#7a2338'; c.fill(); c.lineWidth = 2.2; c.stroke(); break;
    case 'wavy':
      c.beginPath(); c.moveTo(-10, 2);
      for (let i = -10; i <= 10; i += 1) c.lineTo(i, 2 + Math.sin(i * 0.95 + t * 20) * 2);
      c.stroke(); break;
    case 'gasp': {
      const h = 7 + Math.sin(t * 26);
      cave(() => { c.beginPath(); c.moveTo(-9, 0); c.quadraticCurveTo(0, -5, 9, 0); c.quadraticCurveTo(11, h, 0, h + 1); c.quadraticCurveTo(-11, h, -9, 0); c.closePath(); }, h + 2, 6, 4);
      break;
    }
    case 'scream': {
      const j = Math.sin(t * 38) * 1.4;
      cave(() => { c.beginPath(); c.moveTo(-13, -3); c.quadraticCurveTo(0, -9, 13, -3); c.quadraticCurveTo(17, 15 + j, 0, 16 + j); c.quadraticCurveTo(-17, 15 + j, -13, -3); c.closePath(); }, 13 + j, 8, 6);
      tooth(-6, -5.4); tooth(6, -5.4); break;
    }
    case 'open':
      cave(() => { c.beginPath(); c.moveTo(-11, -2); c.quadraticCurveTo(0, 2, 11, -2); c.quadraticCurveTo(10, 12, 0, 12); c.quadraticCurveTo(-10, 12, -11, -2); c.closePath(); }, 11, 7, 5);
      tooth(5, -0.4); break;
    case 'tongue':
      c.beginPath(); c.moveTo(-9, 1);
      for (let i = -9; i <= 9; i++) c.lineTo(i, 1 + Math.sin(i * 0.9) * 1.6);
      c.stroke();
      c.beginPath(); c.moveTo(0, 2); c.lineTo(0, 8); c.quadraticCurveTo(4, 14, 8, 8); c.lineTo(8, 2); c.closePath();
      c.fillStyle = '#ff7f8f'; c.fill(); c.lineWidth = 2.2; c.stroke(); break;
    case 'flat': c.beginPath(); c.moveTo(-7, 2); c.lineTo(7, 2); c.stroke(); break;
    case 'pout': c.beginPath(); c.moveTo(-6, 5); c.quadraticCurveTo(0, -3, 6, 5); c.stroke(); break;
  }
  c.restore();
}

function drawTears(c, ex, gap, f, t) {
  for (const s of [-1, 1]) {
    const x0 = ex + s * (gap + 5), y0 = 0;
    for (const [w, col] of [[9, '#4aa3d8'], [5.6, '#a9e6ff']]) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0);
      const wob = Math.sin(t * 24 + s) * 3;
      c.quadraticCurveTo(x0 + s * 17 - f * 8, y0 - 12 + wob, x0 + s * 25 - f * 20, y0 + 14 + wob); c.stroke();
    }
  }
}

function drawShell(c, P, f, a, lift) {
  c.save(); c.translate(-f * 3, -22 - lift); c.rotate(-f * 0.1 + a);
  c.beginPath(); c.moveTo(-22, 0); c.bezierCurveTo(-22, -17, -12, -25, 0, -25); c.bezierCurveTo(12, -25, 22, -17, 22, 0);
  c.lineTo(15, 5); c.lineTo(8, -2); c.lineTo(0, 5); c.lineTo(-8, -2); c.lineTo(-15, 5); c.closePath();
  c.strokeStyle = P.line; c.lineWidth = 6; c.lineJoin = 'round'; c.stroke();
  c.fillStyle = P.shell; c.fill();
  c.fillStyle = P.spot;
  ellipse(c, -10, -9, 3.8, 3.2); c.fill(); ellipse(c, 6, -17, 3.4, 2.7); c.fill(); ellipse(c, 13, -7, 2.4, 2.2); c.fill();
  c.restore();
}

/* Thua: nhóc hoá thành thiên thần hờn dỗi bay lên gặp Thượng Đế. */
function drawGhost(c, x, y, t) {
  c.save(); c.translate(x + Math.sin(t * 2) * 10, y); c.scale(Dino.SCALE, Dino.SCALE); c.rotate(Math.sin(t * 2) * 0.07); c.globalAlpha *= 0.93;
  const P = GHOST;
  for (const s of [-1, 1]) {
    c.save(); c.translate(s * 17, -32); c.scale(s * 1.45, 1.35); c.rotate(Math.sin(t * 11) * 0.28 - 0.25);
    c.beginPath(); c.moveTo(0, 6); c.quadraticCurveTo(10, -20, 32, -15); c.quadraticCurveTo(30, -6, 25, -4); c.quadraticCurveTo(24, 4, 17, 4); c.quadraticCurveTo(12, 11, 0, 8); c.closePath();
    c.fillStyle = '#fff'; c.strokeStyle = P.line; c.lineWidth = 5; c.lineJoin = 'round'; c.stroke(); c.fill(); c.restore();
  }
  const w = Math.sin(t * 5) * 3;
  c.beginPath(); c.moveTo(-20, -44); c.quadraticCurveTo(-23, -14, -9 + w, 0); c.quadraticCurveTo(w, 10, 5 + w * 2, 15);
  c.quadraticCurveTo(7 + w, 4, 13, -6); c.quadraticCurveTo(24, -20, 20, -44); c.closePath();
  c.strokeStyle = P.line; c.lineWidth = 6; c.stroke(); c.fillStyle = P.body; c.fill();
  drawArms(c, P, 0, 'limp', t, 0, 0, false);
  c.save(); c.translate(0, -72); drawHead(c, P, 0, MOODS.pout, { t }); c.restore();
  ellipse(c, 0, -130 + Math.sin(t * 3) * 2, 20, 6); c.strokeStyle = '#b57b12'; c.lineWidth = 8; c.stroke(); c.strokeStyle = '#ffd95a'; c.lineWidth = 4.5; c.stroke();
  c.restore();
}
