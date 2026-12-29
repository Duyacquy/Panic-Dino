'use strict';

/* Mọi con số ảnh hưởng tới độ khó nằm ở đây, chỉnh thoải mái. */
const CFG = {
  rage: 1,                 // núm chỉnh chung: 0.8 dễ thở hơn, 1.2 thì đập bàn phím
  hearts: 3,
  aimAtDino: 0.72,         // tỉ lệ viên nhắm gần khủng long
  aimSpread: 130,          // nhắm lệch tối đa bao nhiêu px

  // Tay Thượng Đế
  throwMax: 1900,
  heavyThrowMax: 980,
  grabPad: 20,             // nới vùng nắm cho dễ trúng
  grabPadTouch: 34,
  gravity: 1100,
  burn: 0.7,               // giữ quá lâu thì bỏng tay, chừng này giây không nắm được gì
  backSpeed: 560,          // ném lên trời thì nó rơi lại, nhanh tối đa chừng này

  // Trò đùa ác ý
  wrongWay: 0.6,           // khi sợ, khả năng nhóc chạy thẳng vào chỗ đá sắp rơi
  dodge: 130,              // đá tinh ranh né tay bao xa

  // Nỗi sợ (0-100)
  scareRadius: 420,        // đá nổ trong khoảng này làm nhóc sợ
  scareMax: 36,
  dreadTime: 2.4,          // thấy đá còn cách đất bấy nhiêu giây là bắt đầu run
  dreadRadius: 260,
  dreadRate: 34,           // sợ tăng mỗi giây khi đá sát đầu
  scareHit: 38,
  calmRate: 6,             // mỗi giây bình tĩnh lại bao nhiêu
  petCalm: 26,             // vuốt ve thì bình tĩnh nhanh hơn
  smashCalm: 10,           // đập hai viên vào nhau
  tiers: [24, 52, 82],     // mốc: hơi lo / sợ / hoảng loạn
  speeds: [50, 92, 165, 250],

  // Vật thể đặc biệt
  splitAt: 0.45,           // đá nứt vỡ khi rơi tới tỉ lệ này của bầu trời
  burnTime: 3.4,           // vệt lửa cháy bao lâu
  eggFall: 88,
  eggCalm: 28,
  eggLost: 20,             // mất trứng thì nhóc sợ thêm
  amberFirst: 7,           // giọt skill đầu tiên rơi lúc mấy giây
  amberEvery: [10, 15],    // rồi cách nhau chừng này giây, tính từ lúc dùng hoặc làm mất
  amberFall: 140,
  slowPace: 0.4,           // Inner Peace làm đá rơi còn bấy nhiêu tốc độ
  fireEvery: 0.62,         // Spicy Fern mấy giây phun một lần
  bossHp: 30,
  bossPsych: 8,            // giả chết xong bật dậy với bấy nhiêu máu
  bossSneeze: 8.5,         // mấy giây hắt hơi một lần
  bossKick: 22,            // mỗi cú trúng đẩy boss lên bao nhiêu px
};

/* Đặc tính từng loại: bán kính, tốc độ rơi, giữ được bao lâu, độ sợ, độ bám tay, sát thương lên boss */
const KINDS = {
  rock: { r: [25, 38], fall: 1, hold: 0.9, scare: 1, drag: 24, dmg: 1 },
  sneaky: { r: [27, 34], fall: 1, hold: 0.9, scare: 1, drag: 24, dmg: 1 },
  heavy: { r: [45, 53], fall: 0.76, hold: 1.9, scare: 1.5, drag: 5.5, dmg: 2 },
  fire: { r: [24, 30], fall: 1.2, hold: 0.45, scare: 1, drag: 26, dmg: 2 },
  split: { r: [32, 38], fall: 0.95, hold: 0.9, scare: 1.1, drag: 24, dmg: 1 },
  shard: { r: [16, 19], fall: 1, hold: 0.9, scare: 0.55, drag: 28, dmg: 1 },
  egg: { r: [22, 22], fall: 1, hold: 99, scare: 0, drag: 13, dmg: 0 },
  amber: { r: [26, 26], fall: 1, hold: 3, scare: 0, drag: 22, dmg: 0 },
};

/* Skill trong giọt hổ phách: dur là số giây có tác dụng, mood là vẻ mặt của nhóc lúc đó */
const SKILLS = {
  shell: { name: 'Hard Shell', what: 'Rocks bounce off', dur: 6, mood: 'happy', say: ['I am a turtle now!', 'Try me, sky!'], end: 'I feel naked…' },
  slow: { name: 'Inner Peace', what: 'Time slows down', dur: 5, mood: 'zen', say: ['Ommmmm…', 'I am one with the sky.'], end: 'Aaand the panic is back.' },
  fire: { name: 'Spicy Fern', what: 'Burps fire at rocks', dur: 6, mood: 'spicy', say: ['SPICYYY!', 'MY TONGUE!!!'], end: 'Water… please…' },
  brain: { name: 'Big Brain', what: 'Dodges rocks, for once', dur: 6, mood: 'smart', say: ['Calculating…', 'I read a book once.'], end: 'What is two plus two?' },
};

/* Các màn. spawnEvery và fallSpeed là [đầu màn, cuối màn]; mix là tỉ lệ từng loại.
   waves: [lúc nào trong màn (0-1), mấy viên]. skills: skill nào có thể rơi, cái cuối là cái mới. encore: màn giả vờ kết thúc rồi thêm bấy nhiêu giây. */
const LEVELS = [
  { name: 'Fern Valley', theme: 'valley', duration: 40, spawnEvery: [0.95, 0.52], fallSpeed: [220, 425], mix: { rock: 1 }, waves: [[0.45, 3], [0.88, 4]],
    skills: ['shell'], isNew: 'rock', title: 'Falling rocks', tip: 'Grab one, swipe sideways, let go. What goes up comes back down.',
    won: 'One valley saved. The rocks are taking this personally.' },
  { name: 'Boulder Swamp', theme: 'swamp', duration: 45, spawnEvery: [0.98, 0.57], fallSpeed: [220, 415], mix: { rock: 0.58, heavy: 0.27, sneaky: 0.15 }, waves: [[0.4, 3], [0.7, 4], [0.92, 4]],
    skills: ['shell', 'slow'], isNew: 'heavy', title: 'Boulders', tip: 'Heavy and slow to drag, so grab them early. They flatten other rocks.',
    won: 'The swamp is safe. Your back is not.' },
  { name: 'Lava Ridge', theme: 'lava', duration: 45, spawnEvery: [0.96, 0.56], fallSpeed: [220, 420], mix: { rock: 0.44, fire: 0.36, sneaky: 0.2 }, waves: [[0.35, 3], [0.7, 4]], encore: 6,
    skills: ['shell', 'slow', 'fire'], isNew: 'fire', title: 'Blue fire', tip: 'Too hot to hold. Flick it away at once, or it burns the ground.',
    won: 'Slightly toasted, fully alive. Nice reflexes.' },
  { name: 'Bone Canyon', theme: 'canyon', duration: 50, spawnEvery: [1.14, 0.68], fallSpeed: [215, 410], mix: { rock: 0.38, split: 0.34, heavy: 0.1, sneaky: 0.18 }, waves: [[0.35, 3], [0.65, 4], [0.9, 5]],
    skills: ['shell', 'slow', 'fire', 'brain'], isNew: 'split', title: 'Cracked rocks', tip: 'Catch them high up. Halfway down they burst into three.',
    won: 'No new skeletons today. The old ones are proud.' },
  { name: 'Nesting Grounds', theme: 'nest', duration: 50, spawnEvery: [0.89, 0.48], fallSpeed: [225, 430], mix: { rock: 0.35, egg: 0.13, fire: 0.18, split: 0.16, sneaky: 0.18 }, waves: [[0.3, 4], [0.6, 4], [0.85, 5]], encore: 8,
    skills: ['shell', 'slow', 'fire', 'brain'], isNew: 'egg', title: 'Eggs!', tip: 'Not everything is a meteor. Let the eggs land safely.',
    won: 'The last dinosaur is not the last anymore.' },
  { name: 'The Big One', theme: 'doom', duration: 62, spawnEvery: [0.98, 0.63], fallSpeed: [220, 385], mix: { rock: 0.52, heavy: 0.14, fire: 0.16, sneaky: 0.18 }, boss: true,
    skills: ['shell', 'slow', 'fire', 'brain'], isNew: 'boss', title: 'It has a face', tip: 'Throw its own rocks back at it before it lands.',
    won: 'Extinction is cancelled. Go tell the mammals to wait.' },
];

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];

function ellipse(c, x, y, rx, ry, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU);
}

/* Lời thoại của nhóc */
const LINES = {
  calm: ['La la la~', 'Toasty weather today', 'Kinda hungry…', 'Where is everybody?', 'Ooh, pretty sky', 'Ferns for lunch. Again.'],
  nervous: ['Uh… what was that?', 'Something feels off…', "I'm a little worried", '*gulp*'],
  scared: ['Oh no oh no oh no!', 'Help meee!', 'MOMMYYY!', "I'm just a baby!"],
  panic: ['AAAAAAAH!!!', "I DON'T WANNA BE GASOLINE!", 'WHERE DO I EVEN RUN?!', 'NOPE NOPE NOPE!'],
  hide: ["If I can't see it, it's not real!", "Nobody's home…"],
  trip: ['Oof!', 'Owie!'],
  hit: ['Extra crispy…', "I'm medium well…", 'Who turned off the lights?'],
  hitByGod: ['Excuse me?!', 'That was YOU!'],
  saved: ['Thank you, big hand!', "You're the best!", 'Phew, so close!', 'I love you, big hand!'],
  smash: ['Woaaah!', 'Fireworks!', 'Do it again!'],
  pet: ['Hehe, tickles!', 'More please~', 'So nice~'],
  relief: ['Phew…', 'Is it over?'],
  fire: ['Hot hot hot!', 'The floor is lava?!', 'Not the toes!'],
  eggSaved: ['A sibling!', "I'm a big sibling now!", 'Hi, egg!'],
  eggOnHead: ['Boop!', 'Special delivery!'],
  eggLost: ['THE EGG!!!', 'That was my cousin!'],
  boss: ['THAT ONE HAS A FACE?!', 'Why is it looking at me?!'],
  bossHit: ['Right in the nose!', 'Take that, sky!', 'Again! Again!'],
  bossTalk: ['OW.', 'RUDE.', 'HEY!', 'MY GOOD SIDE!', 'STOP THAT.', 'NOT THE FACE!'],
  bossDead: ['WE DID IT!!!', 'Is it dead?!'],
  wrongWay: ['This way looks safe!', 'Ooh, a shadow!', 'I know a shortcut!', "I'll hide under that shiny thing!"],
  dodge: ['Nope!', 'Too slow!', 'Missed me!', 'Hehe!'],
  amberLost: ['I wanted that!', 'My snack!', 'You had ONE job!'],
  amberBonk: ['Ow! …Ooh, tasty!', 'Right in the snack hole!'],
  wave: ['INCOMING!', 'Shower time!', 'Look up!'],
  tease: ['The meteors send their regards.', 'The rocks are high-fiving.', 'The little one says it was not their fault.', 'Gravity is undefeated.', 'Even the ferns looked away.'],
  win: ["I'M ALIVE!!!"],
};
