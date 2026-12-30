'use strict';
// SOUL HUNTING: браузерный прототип, чтобы посмотреть спрайты духов в игре.
// Комнаты подземелья, волны врагов, души с поверженных врагов, портал в следующую комнату.
// Каждая 5-я комната с боссом.
//
// Параметры адреса (для проверки): ?hero=pixie|moon|alchemist|crown_knight|swamp_spirit|fire_reaper  &room=5  &debug  &demo  &skip=8  &zoom=2

// ---------- Константы ----------
const VIEW_W = 640, VIEW_H = 360, TILE = 32;
const FOOT = 40;    // от опорной точки кадра (72,72) до «ног» духа: тут проверяются стены
const GROUND = 45;  // уровень земли в кадре: y = 117 − 72, тут рисуется тень
// Насколько далеко вперёд от опорной точки дотягиваются меч и волна (измерено по кадрам *_wide.png)
const SWORD_TIP  = [0, 0, 0, 0, 10, 63, 114, 159, 162, 181, 170, 130, 74, 17, 0, 0];
const WAVE_FRONT = [0, 0, 0, 0, 0, 0, 53, 56, 72, 91, 109, 120, 135, 151, 164, 0];

const params = new URLSearchParams(location.search);
const SPR = window.SPRITES || {};
const TM = window.TileMap;     // тайлы и комнаты: tilemap.js, настройки в tiles.js
const MAPS = window.MAPS || {}; // нарисованные в редакторе комнаты: maps.js

// ---------- Холсты ----------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const world = document.createElement('canvas');
world.width = VIEW_W; world.height = VIEW_H;
const wctx = world.getContext('2d');
const tmp = document.createElement('canvas');
tmp.width = 256; tmp.height = 256;
const tctx = tmp.getContext('2d');
let S = 1; // во сколько раз логический экран 640×360 растянут на реальный

function resize() {
  const dpr = window.devicePixelRatio || 1;
  let s = Math.min(innerWidth / VIEW_W, innerHeight / VIEW_H) * dpr;
  S = options.resolution ? options.resolution + 1 : Math.max(1,Math.min(s,touch.limit));
  canvas.style.imageRendering = touch.limit < Infinity ? 'auto' : '';
  canvas.width = Math.round(VIEW_W * S);
  canvas.height = Math.round(VIEW_H * S);
  canvas.style.width = VIEW_W * s / dpr + 'px';
  canvas.style.height = VIEW_H * s / dpr + 'px';
}
addEventListener('resize', resize);
resize();

// ---------- Утилиты ----------
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(rand(a, b + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const fmt = n => (Number.isInteger(n) ? String(n) : n.toFixed(1));

// ---------- Ввод ----------
const keys = new Set();
const pressedAt = {};
const clock = () => performance.now() / 1000;
const mouse = { sx: VIEW_W / 2, sy: VIEW_H / 2, left: false, right: false };
const down = code => keys.has(code);
const recently = (code, win = 0.3) => clock() - (pressedAt[code] ?? -9) < win;

addEventListener('keydown', e => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'F1', 'F2', 'Tab'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if(G.fadeDir>0)return;
  if(page){pageKey(e.code);return}
  const code=actionCode(e.code);
  keys.add(code);
  pressedAt[code] = clock();
  onKey(code);
});
addEventListener('keyup', e => keys.delete(actionCode(e.code)));
addEventListener('blur', () => { keys.clear(); mouse.left = mouse.right = false; });
function pointer(e) {
  const r = canvas.getBoundingClientRect();
  mouse.sx = (e.clientX - r.left) * VIEW_W / r.width;
  mouse.sy = (e.clientY - r.top) * VIEW_H / r.height;
}
canvas.addEventListener('mousemove',e=>{pointer(e);hoverPage()});
canvas.addEventListener('mousedown', e => {
  pointer(e);
  if(page){if(!e.button)hoverPage(true);return}
  if (e.button === 0) { mouse.left = true; pressedAt.Mouse0 = clock(); onClick(); }
  if (e.button === 2) { mouse.right = true; pressedAt.Mouse2 = clock(); }
});
addEventListener('mouseup', e => {
  if (e.button === 0) mouse.left = false;
  if (e.button === 2) mouse.right = false;
});
canvas.addEventListener('contextmenu', e => e.preventDefault());

// ---------- Герои ----------
// monster: дух остаётся врагом. Управлять им можно только по тестовой ссылке ?hero=.
const HEROES = {
  pixie: pixieHero,
  moon: moonHero,
  alchemist: alchemistHero,
  crown_knight: ratmirHero,
  swamp_spirit: {
    title: 'Болотный дух', monster: true,
    hp: 12, speed: 125,
    skills: {
      primary:   { key: 'ЛКМ',    name: 'Взмах',        cd: 0 },
      secondary: { key: 'ПКМ',    name: 'Выпад',        cd: 0.8 },
      special:   { key: 'Пробел', name: 'Меч-бумеранг', cd: 4 },
      super:     { key: 'E',      name: 'Невидимость',  cd: 12 },
    },
    showcase: ['idle', 'fly', 'slash', 'thrust', 'sword_return', 'vanish', 'stealth_outline', 'reveal',
      'hurt', 'idle_front', 'idle_side', 'idle_back', 'idle_left', 'death', 'spawn'],
  },
  fire_reaper: {
    title: 'Огненный жнец', monster: true,
    hp: 10, speed: 115,
    skills: {
      primary:   { key: 'ЛКМ',    name: 'Коса',           cd: 0 },
      secondary: { key: 'ПКМ',    name: 'Огненный шар',   cd: 0.45 },
      special:   { key: 'Пробел', name: 'Огненная волна', cd: 4 },
      super:     { key: 'E',      name: 'Синее пламя',    cd: 14 },
    },
    showcase: ['idle', 'fly', 'scythe', 'fireball', 'fireball_cast', 'fireball_fly', 'fireball_fade',
      'flame_wave', 'ignite', 'blue_idle', 'blue_fly', 'blue_scythe', 'blue_fireball', 'blue_fireball_cast',
      'blue_fireball_fly', 'blue_fireball_fade', 'blue_flame_wave', 'cooldown', 'hurt', 'idle_front', 'idle_side',
      'idle_back', 'idle_left', 'death', 'spawn'],
  },
};
const HERO_KINDS = Object.keys(HEROES).filter(k => SPR[k] && !HEROES[k].monster);

// ---------- Состояние игры ----------
const G = {
  state: 'loading', error: null, time: 0,
  hero: null, player: null, enemies: [], projectiles: [], effects: [], particles: [], souls: [], texts: [], debugShapes: [],
  room: null, roomNo: 0, waves: [], waveTimer: 0, portal: null, soulsCount: 0, bestRoom: 0,
  cam: { x: 0, y: 0 }, shake: 0, zoom: params.get('zoom') === '2' ? 2 : 1,
  debug: params.has('debug'), slow: false, demo: params.has('demo'),
  fade: 0, fadeDir: 0, onFade: null, message: null, messageT: 0,
  cards: [],
};

// ---------- Загрузка спрайтов ----------
function loadImage(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('Не загрузилась картинка: ' + src));
    img.src = src;
  });
}

async function loadAll() {
  if (!HERO_KINDS.length) throw new Error('Нет данных спрайтов. Запусти: node web-prototype/build-sprites.js');
  const cache = {};
  const load = src => (cache[src] ||= loadImage(src));
  G.swamp = await load('../art/scenes/swamp.png');
  G.hall = await load('../art/scenes/lobby_decorated.png');
  G.garden = await load('../art/scenes/hall-garden.png');
  G.night = await load('../art/scenes/night.png');
  G.tilesImg = await load(TM.TS.image);
  for (const def of Object.values(SPR)) {
    def.img = await load(def.sheet);
    for (const a of Object.values(def.animations)) {
      if (a.wide_sheet) a.wideImg = await load(def.base + a.wide_sheet);
      if (a.image) a.img = await load(def.base + a.image); // анимация из отдельной картинки (extra.json)
    }
  }
}

// Прямоугольник кадра в листе. Анимации на 16 кадров идут двумя строками по 8.
// Для особых атак берём широкую таблицу 256×128, чтобы меч и волна не обрезались.
// У анимаций из extra.json своя картинка, а иногда и свой размер кадра и опорная точка.
// В turn.json кадры обрезаны по рисунку: cells хранит по шесть чисел на кадр — x, y, ширина, высота, опорная точка.
function frameRect(def, name, i) {
  const a = def.animations[name];
  if (a.cells) {
    const [sx, sy, sw, sh, px, py] = a.cells.slice(i * 6, i * 6 + 6);
    return { img: a.img, sx, sy, sw, sh, px, py };
  }
  const per = a.frames_per_row || 8;
  if (a.wideImg) {
    const [fw, fh] = a.wide_frame_size;
    return { img: a.wideImg, sx: (i % per) * fw, sy: Math.floor(i / per) * fh, sw: fw, sh: fh, px: a.wide_pivot[0], py: a.wide_pivot[1] };
  }
  const [fw, fh] = a.frame_size || def.frame_size;
  const [px, py] = a.pivots ? a.pivots[i] : a.pivot || def.pivot;
  const col = (a.col || 0) + (i % per);
  return { img: a.img || def.img, sx: col * fw, sy: (a.row + Math.floor(i / per)) * fh, sw: fw, sh: fh, px, py };
}

// ---------- Актёры: игрок и враги ----------
function makeActor(kind, x, y, o = {}) {
  return {
    kind, def: SPR[kind], x, y, team: o.team,
    scale: o.scale || 1, body: o.body || 15, hp: o.hp, maxHp: o.hp, speed: o.speed || 60,
    boss: !!o.boss, blue: !!o.blue,
    flip: false, moving: false,
    anim: { name: null, t: 0, last: -1 }, action: null,
    flash: 0, invuln: 0, kbx: 0, kby: 0,
    dead: false, remove: false, spawning: false,
    cd: rand(0.6, 1.4), cd2: 3, hurtLock: 0, wanderT: 0, wx: 0, wy: 0, strafe: Math.random() < 0.5 ? -1 : 1,
  };
}
const bodyY = a => a.y - 4 * a.scale;
// У пешего героя ступни совпадают с точкой столкновения, у духов тень ниже.
const sizeOf = a => a.scale * (castOf(a)?.size || 1); // size меняет рисунок и дальность ударов, ноги остаются на месте
const actorY = a => a.y + FOOT * a.scale - (castOf(a)?.feet ?? FOOT) * sizeOf(a);
const shadowY = a => a.y + (castOf(a)?.feet ? FOOT : GROUND) * a.scale;
const bodyR = a => a.body * a.scale;
const alive = a => a && !a.dead && !a.spawning && !a.remove;
const targetsOf = a => (a.team === 'player' ? G.enemies : [G.player]);

const animInfo = a => a.def.animations[a.anim.name];
function play(a, name, restart = false) {
  name = castOf(a)?.animations?.[name] || name;
  if (!a.def.animations[name]) name = a.def.animations['idle'] ? 'idle' : Object.keys(a.def.animations)[0];
  if (a.anim.name === name && !restart) return;
  a.anim.name = name; a.anim.t = 0; a.anim.last = -1;
}
function frameOf(a) {
  const i = animInfo(a);
  const f = Math.floor(a.anim.t / i.frame_ms);
  return i.loop ? f % i.frames : Math.min(f, i.frames - 1);
}
const animDone = a => !animInfo(a).loop && a.anim.t >= animInfo(a).frames * animInfo(a).frame_ms;
// Во время «синего пламени» берём blue_-версию анимации, если она есть.
// У расколотого Звонаря так же работают анимации broken_.
const variant = (a, n) => (a.blue && a.def.animations['blue_' + n] ? 'blue_' + n
  : a.enraged && a.def.animations['broken_' + n] ? 'broken_' + n : n);

// Действие: анимация, которая проигрывается один раз и умеет реагировать на номер кадра.
function startAction(a, name, opts = {}) {
  a.action = { name, moveMul: 0.35, lockFacing: true, ...opts };
  play(a, variant(a, name), true);
}

function tickAnim(a, dt) {
  a.anim.t += dt * 1000;
  const act = a.action;
  if (!act) return;
  const name = a.anim.name, info = animInfo(a);
  const f = Math.min(Math.floor(a.anim.t / info.frame_ms), info.frames - 1);
  while (a.anim.last < f && a.action === act && a.anim.name === name) {
    a.anim.last++;
    soundCue(a, a.anim.last);
    if (act.onFrame) act.onFrame(a.anim.last);
  }
  if (a.action !== act) return;
  if (act.update) act.update(dt, frameOf(a));
  if (a.action === act && animDone(a)) {
    a.action = null;
    if (act.onEnd) act.onEnd();
  }
}

// ---------- Комната ----------
// Комната — сетка клеток 32×32, в каждой номер тайла из art/tiles/tileset.png.
// Нарисованные комнаты берутся из maps.js, остальные строятся случайно (tilemap.js).
const solidAt = (tx, ty) => TM.solidAt(G.room, tx, ty);
const solidPx = (x, y) => solidAt(Math.floor(x / TILE), Math.floor(y / TILE));

function hitsWall(cx, cy, r) {
  const x0 = Math.floor((cx - r) / TILE), x1 = Math.floor((cx + r) / TILE);
  const y0 = Math.floor((cy - r) / TILE), y1 = Math.floor((cy + r) / TILE);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (!solidAt(tx, ty)) continue;
      const nx = clamp(cx, tx * TILE, tx * TILE + TILE), ny = clamp(cy, ty * TILE, ty * TILE + TILE);
      if ((cx - nx) ** 2 + (cy - ny) ** 2 < r * r) return true;
    }
  }
  return false;
}

function moveActor(a, dx, dy) {
  const r = 10 * a.scale, fo = FOOT * a.scale;
  if (!hitsWall(a.x + dx, a.y + fo, r)) a.x += dx;
  if (!hitsWall(a.x, a.y + dy + fo, r)) a.y += dy;
}

function makeRoom(n, boss) {
  const room = MAPS[n] ? TM.fromMap(MAPS[n]) : TM.generate(boss);
  room.boss = boss;
  room.drawn = !!MAPS[n];
  room.open = TM.reachable(room); // клетки, куда может дойти игрок: тут появляются враги
  room.canvas = document.createElement('canvas');
  room.canvas.width = room.pw; room.canvas.height = room.ph;
  if(G.run)swampFloor(room);
  else TM.render(room.canvas.getContext('2d'), G.tilesImg, room);
  return room;
}

const cellCenter = ([tx, ty]) => ({ x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 });

function findSpawn(scale = 1) {
  const r = G.room, p = G.player;
  // клетка над врагом тоже должна быть полом, иначе спрайт залезет в стену
  const cells = r.open.filter(([tx, ty]) => !solidAt(tx, ty - 1));
  for (let i = 0; i < 200 && cells.length; i++) {
    const f = cellCenter(pick(cells));
    const x = f.x, y = f.y - FOOT * scale;
    if (hitsWall(f.x, f.y, 14 * scale)) continue;
    if (p && dist(x, y, p.x, p.y) < 160) continue;
    if (G.enemies.some(e => dist(x, y, e.x, e.y) < 44 * scale)) continue;
    return { x, y };
  }
  const f = cellCenter(r.open.length ? pick(r.open) : r.player);
  return { x: f.x, y: f.y - FOOT * scale };
}

// ---------- Игра: старт, комнаты, волны ----------
function startGame(kind) {
  G.hero = kind;
  G.soulsCount = 0;
  const p = makeActor(kind, 0, 0, { hp: HEROES[kind].hp, team: 'player', speed: HEROES[kind].speed });
  if(G.run){
    Object.assign(p,{energy:3*profile.hearth,recover:0,dash:0,comboT:0,eclipse:0,strikes:0});
    p.hp=p.maxHp+=2*(profile.ranks[kind]||0)+(G.run.gear?0:4)-(G.run.vow?3:0);
  }
  p.cds = { primary: 0, secondary: 0, special: 0, super: 0 };
  p.stealth = 0; p.blueT = 0; p.ambush = false;
  G.player = p;
  G.state = 'play';
  startRoom(Math.max(1, parseInt(params.get('room'), 10) || 1));
  p.spawning = true;
  startAction(p, 'spawn', { moveMul: 0, onEnd: () => { p.spawning = false; } });
}

function startRoom(n) {
  const boss = n % 5 === 0;
  G.roomNo = n;
  G.bestRoom = Math.max(G.bestRoom, n);
  G.room = G.run?.rooms[n] || makeRoom(n, boss);
  G.enemies = []; G.projectiles = []; G.effects = []; G.souls = []; G.particles = []; G.texts = [];
  const p = G.player, start = cellCenter(G.room.player);
  p.echo=null;p.dash=0;
  p.x = start.x;
  p.y = start.y - FOOT;
  G.portal = { ...cellCenter(G.room.portal), active: false, t: 0 };
  G.waves = boss ? bossWaves(n) : buildWaves(n);
  G.waveTimer = 1.2;
  snapCamera();
  if(G.run)initSwamp(n);
  else showMessage(boss ? `Комната ${n}: логово босса` : `Комната ${n}`);
}

function enemyOpts(kind, n) {
  if (MOBS[kind]) return mobStats(kind, n);
  return kind === 'swamp_spirit'
    ? { hp: 7 + n, speed: 62, team: 'enemy' }
    : { hp: 5 + Math.round(n * 0.8), speed: 48, team: 'enemy' };
}

function buildWaves(n) {
  const waves = [];
  const count = n >= 3 ? 2 : 1;
  for (let w = 0; w < count; w++) {
    const wave = [];
    const size = Math.min(2 + n + w, 7);
    for (let i = 0; i < size; i++) {
      const kind = pick(n < 2 ? ['swamp_spirit', 'fire_reaper', 'night_hook'] : ['swamp_spirit', 'fire_reaper', ...Object.keys(MOBS)]);
      wave.push({ kind, opts: enemyOpts(kind, n) });
    }
    waves.push(wave);
  }
  return waves;
}

function bossWaves(n) {
  return [[
    { kind: 'fire_reaper', opts: { hp: 50 + n * 4, speed: 42, team: 'enemy', boss: true, scale: 2, blue: true } },
    { kind: 'swamp_spirit', opts: enemyOpts('swamp_spirit', n) },
    { kind: 'swamp_spirit', opts: enemyOpts('swamp_spirit', n) },
  ]];
}

function spawnEnemy(kind, opts) {
  if(G.run)opts={...opts,hp:Math.ceil(opts.hp*[.7,1,1.35][G.run.difficulty])};
  const pos = findSpawn(opts.scale || 1);
  const e = makeActor(kind, pos.x, pos.y, opts);
  turnTo(e, G.player.x - e.x, G.player.y - e.y);
  e.spawning = true;
  startAction(e, 'spawn', { moveMul: 0, onEnd: () => { e.spawning = false; } });
  G.enemies.push(e);
}

function updateWaves(dt) {
  if (G.enemies.some(e => !e.dead)) return;
  if (G.waves.length) {
    G.waveTimer -= dt;
    if (G.waveTimer <= 0) {
      for (const s of G.waves.shift()) spawnEnemy(s.kind, s.opts);
      G.waveTimer = 0.8;
    }
  } else if (!G.portal.active && G.enemies.length === 0) {
    G.portal.active = true;
    sfx('world.gate');
    const p = G.player;
    p.hp = Math.min(p.maxHp, p.hp + 2);
    if(G.run)clearSwamp();
    else showMessage('Комната очищена: входи в портал');
  }
}

function nextRoom() {
  if(G.run&&G.roomNo===G.run.end){finishRun(true);return}
  transition(() => startRoom(G.roomNo + 1));
}

function transition(fn) {
  if (G.fadeDir !== 0) return;
  G.fadeDir = 1;
  G.onFade = fn;
}

function showMessage(text) { G.message = text; G.messageT = 2.5; }

function gameOver() { if(G.run)finishRun(false);else G.state='over'; }

// ---------- Урон ----------
function hurt(t, dmg, fromX, fromY, src) {
  if (!alive(t) || t.invuln > 0) return false;
  let d = dmg * (src && src.blue ? 1.5 : 1);
  if(G.run)d*=t===G.player?[.7,1,1.35][G.run.difficulty]:G.run.gear?1.2:1;
  if(G.run&&t!==G.player)d=empower(G.player,t,d);
  if(src?.kind==='crown_knight')d*=wrath(src);
  if (src && src.ambush) {
    d *= 2; src.ambush = false;
    addText(src.x, src.y - 46, 'ЗАСАДА ×2', [143, 247, 255]);
  }
  d = Math.round(d * 10) / 10;
  t.hp -= d;
  t.flash = 0.12;
  const ang = Math.atan2(t.y - fromY, t.x - fromX);
  const kb = t.boss ? 40 : 170;
  t.kbx = Math.cos(ang) * kb; t.kby = Math.sin(ang) * kb;
  addText(t.x, t.y - 34 * t.scale, fmt(d), t === G.player ? [255, 107, 107] : [255, 240, 220]);
  burst(t.x, bodyY(t), MOBS[t.kind] ? MOBS[t.kind].blood : t.kind === 'fire_reaper' ? (t.blue ? [110, 180, 255] : [255, 150, 70]) : [120, 230, 210], 8);

  if(src?.rage>0)restoreHealth(src,.3); // в ярости каждый удар возвращает силы
  if (t.hp <= 0) { kill(t); return true; }
  voiceOf(t, 'hurt');
  if (t === G.player) {
    t.invuln = 0.8;
    G.shake = Math.max(G.shake, 4);
    if (!t.action) startAction(t, 'hurt', { moveMul: 1, lockFacing: false });
  } else {
    G.shake = Math.max(G.shake, 1.5);
    if (!t.boss && t.hurtLock <= 0) { t.hurtLock = 1; startAction(t, 'hurt', { moveMul: 0 }); }
  }
  return true;
}

function kill(t) {
  t.dead = true; t.hp = 0; t.action = null; t.stealth = 0;
  G.shake = Math.max(G.shake, t.boss ? 8 : 3);
  startAction(t, 'death', {
    moveMul: 0,
    onEnd: () => { if (t === G.player) gameOver(); else t.remove = true; },
  });
  if (t !== G.player) {
    if(G.run){
      G.run.kills++;
      G.run.drops.add(MOBS[t.kind]?.drop||(t.kind==='fire_reaper'?'ember':'root'));
      if(t.boss)G.run.drops.add('echo');
      if(G.roomNo===4)G.run.drops.add('curse');
    }
    const n = t.boss ? 10 : randInt(1, 2);
    for (let i = 0; i < n; i++) {
      G.souls.push({ type:soulKind(t,i),x: t.x, y: t.y + 10, vx: rand(-80, 80), vy: rand(-80, 80), t: 0, ph: Math.random() * 6 });
    }
  }
}

function debugShape(s) { if (G.debug) G.debugShapes.push({ ...s, life: 0.2 }); }

// Удар по кругу перед атакующим (взмах меча, коса).
function hitCircle(a, ox, oy, r, dmg) {
  const [cx, cy] = ahead(a, ox, oy), R = r * a.scale;
  debugShape({ type: 'circle', x: cx, y: cy, r: R });
  for (const t of targetsOf(a)) {
    if (alive(t) && dist(cx, cy, t.x, bodyY(t)) < R + bodyR(t)) hurt(t, dmg, a.x, a.y, a);
  }
}

const lunge = (a, step) => { const [x, y] = facing(a); moveActor(a, x * step, y * step); };

// Удар полосой вперёд от x0 до x1 (выпад, меч-бумеранг, огненная волна).
function hitBand(a, x0, x1, oy, hh, dmg, hitSet) {
  if (x1 <= x0) return;
  const [ux, uy] = facing(a), s = a.scale, cy = a.y + oy * s;
  debugShape({ type: 'band', x: a.x, y: cy, ang: Math.atan2(uy, ux), x0: x0 * s, x1: x1 * s, hh: hh * s });
  for (const t of targetsOf(a)) {
    if (!alive(t)) continue;
    const dx = t.x - a.x, dy = bodyY(t) - cy, along = dx * ux + dy * uy, r = bodyR(t);
    if (along < x0 * s - r || along > x1 * s + r) continue;
    if (Math.abs(dy * ux - dx * uy) > hh * s + r * 0.6) continue;
    if (hitSet) { if (hitSet.has(t)) continue; hitSet.add(t); }
    hurt(t, dmg, a.x, a.y, a);
  }
}

// Бросок огненного шара. Если есть fireball_cast (бросок без нарисованного шара, см. extra.json),
// снаряд появляется ровно там, где шар отрывается от руки, и летит туда, куда целились.
// У каждого ракурса свой release_offset.
function castFireball(a, release, moveMul = 0.5) {
  const name = a.def.animations.fireball_cast ? 'fireball_cast' : 'fireball';
  const info = a.def.animations[variant(a, name)];
  const relFrame = info.events && info.events.release !== undefined ? info.events.release : 3;
  startAction(a, name, {
    moveMul,
    onFrame: f => {
      if (f !== relFrame) return;
      const [ox, oy] = a.def.animations[sideAnim(a)].release_offset || [30, 0];
      release(a.x + (a.flip ? -1 : 1) * ox * a.scale, a.y + oy * a.scale);
    },
  });
}

function shootFireball(a, x, y, ang, opts = {}) {
  const s = a.scale, blue = a.blue, speed = opts.speed || 260;
  G.projectiles.push({
    x, y, gy: FOOT * s, ang, scale: s, def: a.def, blue, t: 0,
    vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
    r: 5 * s, dmg: (opts.dmg || 2) * (blue ? 1.5 : 1), team: a.team, life: 2.5,
    rgb: blue ? [110, 180, 255] : [255, 140, 60],
  });
}

// Угасание шара (кадры 6–7 из броска) там, где он врезался или долетел.
function fadeFireball(b) {
  sfx(b.voice || (b.star ? 'pixie' : b.scale > 1 ? 'irden' : 'fire_reaper') + '.burst', { at: b, gain: b.team === 'player' ? 1 : 0.7 });
  const name = (b.blue ? 'blue_' : '') + 'fireball_fade';
  if (b.def && b.def.animations[name]) G.effects.push({ def: b.def, name, t: 0, x: b.x, y: b.y, gy: b.gy, ang: b.ang, scale: b.scale });
}

// ---------- Умения героев ----------
const SKILLS = {
  pixie:pixieSkills,
  moon:moonSkills,
  alchemist:alchemistSkills,
  crown_knight:ratmirSkills,
  swamp_spirit: {
    primary(p) {
      startAction(p, 'slash', { onFrame: f => { if (f === 4) hitCircle(p, 34, -6, 38, 3); } });
    },
    secondary(p) {
      startAction(p, 'thrust', {
        moveMul: 0,
        update: (dt, f) => { if (f >= 2 && f <= 4) lunge(p, 230 * dt); },
        onFrame: f => { if (f === 4) hitBand(p, 0, 70, -4, 14, 4); },
      });
    },
    special(p) {
      const out = new Set(), back = new Set();
      startAction(p, 'sword_return', {
        moveMul: 0.25,
        update: (dt, f) => { if (f >= 5 && f <= 12) hitBand(p, 24, SWORD_TIP[f], -3, 16, 3, f <= 8 ? out : back); },
      });
    },
    super(p) {
      startAction(p, 'vanish', { moveMul: 0.5, onEnd: () => { p.stealth = 5; } });
    },
  },
  fire_reaper: {
    primary(p) {
      startAction(p, 'scythe', { onFrame: f => { if (f === 4) hitCircle(p, 28, -12, 44, 4); } });
    },
    secondary(p) {
      castFireball(p, (x, y) => shootFireball(p, x, y, Math.atan2(p.aim.y - y, p.aim.x - x)));
    },
    special(p) {
      const hit = new Set();
      startAction(p, 'flame_wave', {
        moveMul: 0,
        update: (dt, f) => { if (f >= 6 && f <= 14) hitBand(p, 20, WAVE_FRONT[f], 4, 26, 5, hit); },
      });
    },
    super(p) {
      startAction(p, 'ignite', { moveMul: 0.3, onEnd: () => { p.blue = true; p.blueT = 6; } });
    },
  },
};

function endStealth(p, ambush) {
  p.stealth = 0;
  startAction(p, 'reveal', { moveMul: 0.6, onEnd: () => { if (ambush) p.ambush = true; } });
}

function mouseWorld() {
  return { x: G.cam.x + mouse.sx / G.zoom, y: G.cam.y + mouse.sy / G.zoom };
}

// Автопилот для режима ?demo: сам ходит и бьёт ближайшего врага.
function demoControl(p) {
  const w = {};
  let ix = 0, iy = 0, aim = { x: p.x + (p.flip ? -50 : 50), y: p.y };
  let t = null, bd = 1e9;
  for (const e of G.enemies) {
    if (!alive(e)) continue;
    const d = dist(p.x, p.y, e.x, e.y);
    if (d < bd) { bd = d; t = e; }
  }
  if (t) {
    aim = { x: t.x, y: bodyY(t) };
    const want = p.kind === 'alchemist' ? 110 : p.kind === 'fire_reaper' || p.kind === 'pixie' ? 130 : 50;
    const dx = t.x - p.x, dy = t.y - p.y;
    if (bd > want + 20) { ix = dx / bd; iy = dy / bd; }
    else if (bd < want - 30) { ix = -dx / bd; iy = -dy / bd; }
    else if (offLine(p, dx, dy) > 10) { // встать на линию удара
      const [x, y] = facing(p), k = Math.sign(dy * x - dx * y);
      ix = -y * k; iy = x * k;
    }
    const aligned = offLine(p, dx, dy) < 25;
    if (p.kind === 'alchemist') {
      // Для броска целимся в клетку под ногами, в том числе у крупного босса.
      aim.y=t.y+FOOT*(t.scale-1);
      if (!p.cds.special && p.hp <= p.maxHp-3 && !p.action) w.special=true;
      else if (!p.cds.secondary && bd<125) { w.secondary=true; aim.y=bodyY(t); }
      else if (!p.cds.super && G.time>3) w.super=true;
      else if (bd<VIAL_RANGE) w.primary=true;
      if (p.action?.healing || w.special) { ix=iy=0; aim={x:p.x,y:p.y}; }
    }
    else if (p.kind === 'crown_knight') {
      if (p.cds.super <= 0 && bd < 120) w.super = true;
      else if (p.cds.special <= 0 && bd < 66) w.special = true;
      else if (p.cds.secondary <= 0 && bd > 60 && bd < 150) w.secondary = true;
      else if (aligned && bd < 88) w.primary = true;
    }
    else if (p.cds.super <= 0 && !p.blue && !p.stealth && G.time > 3) w.super = true;
    else if (aligned && p.cds.special <= 0 && bd < (p.kind === 'pixie' ? 55 : 170)) w.special = true;
    else if (bd < (p.kind === 'pixie' ? 200 : 70)) w.primary = true;
    else if (p.cds.secondary <= 0 && (p.kind === 'fire_reaper' || (aligned && bd < 100))) w.secondary = true;
  } else if (G.portal.active) {
    const dx = G.portal.x - p.x, dy = G.portal.y - (p.y + FOOT), d = Math.hypot(dx, dy);
    if (d > 4) { ix = dx / d; iy = dy / d; }
    aim = { x: G.portal.x, y: G.portal.y };
  }
  return { ix, iy, aim, w };
}

function updatePlayer(p, dt) {
  const hero = HEROES[p.kind];
  for (const k in p.cds) p.cds[k] = Math.max(0, p.cds[k] - dt);
  p.invuln = Math.max(0, p.invuln - dt);
  p.flash = Math.max(0, p.flash - dt);
  if (p.dead) { tickAnim(p, dt); return; }

  let ix, iy, aim, w;
  if (G.demo) ({ ix, iy, aim, w } = demoControl(p));
  else {
    [ix, iy] = moveAxes();
    aim = touch.on ? touchAim(p) : mouseWorld();
    w = {
      primary: mouse.left || recently('Mouse0'),
      secondary: mouse.right || recently('Mouse2'),
      special: down('Space') || down('KeyQ') || recently('Space') || recently('KeyQ'),
      super: down('KeyE') || recently('KeyE'),
    };
  }
  const len = Math.hypot(ix, iy);
  if (len > 0) { ix /= len; iy /= len; }
  if(!G.run&&p.eclipse>0)p.eclipse-=dt;
  if(p.shine>0)p.shine-=dt;
  if(p.catalysis>0)p.catalysis-=dt;
  if(p.rage>0)p.rage-=dt;
  if(G.run)spiritTick(p,dt,ix,iy);
  p.aim = aim;
  const ax = aim.x - p.x, ay = aim.y - bodyY(p);

  if (!p.action || !p.action.lockFacing) turnTo(p, ax, ay);
  const mul = (p.action ? p.action.moveMul : 1) * (p.rage > 0 ? 1.15 : 1);
  p.moving = len > 0 && mul > 0;
  moveActor(p, (ix * hero.speed * mul + p.kbx) * dt, (iy * hero.speed * mul + p.kby) * dt);
  const damp = Math.exp(-10 * dt);
  p.kbx *= damp; p.kby *= damp;

  // таймеры суперспособностей
  if (p.stealth > 0) {
    p.stealth -= dt;
    if (p.stealth <= 0 && !p.action) endStealth(p, false);
  }
  if (p.blue) {
    p.blueT -= dt;
    if (p.blueT <= 0 && !p.action) { p.blue = false; startAction(p, 'cooldown', { moveMul: 0.6 }); }
  }

  // умения (анимацию получения урона можно прервать атакой)
  if ((!p.action || p.action.name === 'hurt') && !p.spawning) {
    const sk = SKILLS[p.kind];
    const use = slot => { p.cds[slot] = hero.skills[slot].cd; pressedAt[{ primary: 'Mouse0', secondary: 'Mouse2' }[slot]] = -9; sk[slot](p); };
    if (p.stealth > 0) {
      if (w.primary || w.secondary || w.special) endStealth(p, true);
    } else if (w.super && p.cds.super <= 0 && !p.blue) {
      p.cds.super = hero.skills.super.cd; pressedAt.KeyE = -9; sk.super(p);
    } else if (w.special && p.cds.special <= 0) {
      p.cds.special = hero.skills.special.cd-(G.run&&profile.rune==='crown'?1:0); pressedAt.Space = pressedAt.KeyQ = -9; sk.special(p);
    } else if (w.secondary && p.cds.secondary <= 0) use('secondary');
    else if (w.primary && p.cds.primary <= 0) use('primary');
  }

  if (!p.action) {
    const n = p.stealth > 0 ? 'stealth_outline' : p.moving ? 'fly' : 'idle';
    play(p, variant(p, n));
  }
  tickAnim(p, dt);
}

// ---------- Враги ----------
function enemyAttack(e, p, d, dx, dy) {
  const s = e.scale;
  if (isBell(e)) return bellAttack(e, p, d);
  if (MOBS[e.kind]) return MOBS[e.kind].attack(e, p, d, dx, dy);
  if (e.kind === 'swamp_spirit') {
    if (d < 60 * s) {
      startAction(e, 'slash', { moveMul: 0.2, onFrame: f => { if (f === 4) hitCircle(e, 34, -6, 36, 1); } });
      e.cd = rand(1.0, 1.6);
      return true;
    }
    if (d < 110 && offLine(e, dx, dy) < 25) {
      startAction(e, 'thrust', {
        moveMul: 0,
        update: (dt, f) => { if (f >= 2 && f <= 4) lunge(e, 200 * dt); },
        onFrame: f => { if (f === 4) hitBand(e, 0, 70, -4, 14, 1); },
      });
      e.cd = rand(1.8, 2.6);
      return true;
    }
    return false;
  }
  // огненный жнец
  if (d < 55 * s) {
    startAction(e, 'scythe', { moveMul: 0, onFrame: f => { if (f === 4) hitCircle(e, 28, -12, 40, e.boss ? 2 : 1); } });
    e.cd = rand(1.2, 1.8);
    return true;
  }
  if (e.boss && e.cd2 <= 0 && offLine(e, dx, dy) < 40 * s && d < 200 * s) {
    const hit = new Set();
    startAction(e, 'flame_wave', {
      moveMul: 0,
      update: (dt, f) => { if (f >= 6 && f <= 14) hitBand(e, 20, WAVE_FRONT[f], 4, 26, 2, hit); },
    });
    e.cd2 = 5; e.cd = 1.2;
    return true;
  }
  if (d < 340) {
    castFireball(e, (x, y) => {
      const ang = Math.atan2(bodyY(p) - y, p.x - x);
      if (e.boss) for (let k = -2; k <= 2; k++) shootFireball(e, x, y, ang + k * 0.22, { speed: 150, dmg: 1 });
      else shootFireball(e, x, y, ang, { speed: 140, dmg: 1 });
    }, 0);
    e.cd = e.boss ? 1.6 : rand(1.8, 2.8);
    return true;
  }
  return false;
}

function updateEnemy(e, dt) {
  if(G.run)afflict(e,dt);
  e.flash = Math.max(0, e.flash - dt);
  e.hurtLock = Math.max(0, e.hurtLock - dt);
  e.cd -= dt; e.cd2 -= dt;
  const p = G.player;
  let mx = 0, my = 0;

  if (!e.action && !e.dead && !e.spawning) {
    const seen = p && !p.dead && !(p.stealth > 0);
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    if (seen) {
      turnTo(e, dx, dy);
      if (!(e.cd <= 0 && enemyAttack(e, p, d, dx, dy))) {
        const chase = () => { [mx, my] = G.run ? pursue(e, p, dx / d, dy / d) : [dx / d, dy / d]; };
        if (isBell(e)) { if (d > 46) chase(); }
        else if (e.kind === 'swamp_spirit' || MOBS[e.kind]?.near) { if (d > (MOBS[e.kind]?.near || 36) * e.scale) chase(); }
        else {
          const pref = e.boss ? 150 : MOBS[e.kind]?.range || 170;
          if (d < pref - 40) { mx = -dx / d; my = -dy / d; }
          else if (d > pref + 40) chase();
          else { mx = -dy / d * e.strafe * 0.7; my = dx / d * e.strafe * 0.7; }
          if (Math.random() < dt * 0.3) e.strafe *= -1;
        }
      }
    } else {
      // игрок невидим: бродим наугад
      e.wanderT -= dt;
      if (e.wanderT <= 0) {
        e.wanderT = rand(0.8, 2);
        const a = rand(0, Math.PI * 2), go = Math.random() < 0.6;
        e.wx = go ? Math.cos(a) * 0.5 : 0; e.wy = go ? Math.sin(a) * 0.5 : 0;
        if (go) turnTo(e, Math.cos(a), Math.sin(a));
      }
      mx = e.wx; my = e.wy;
    }
    // не слипаться друг с другом
    for (const o of G.enemies) {
      if (o === e || o.dead) continue;
      const ox = e.x - o.x, oy = e.y - o.y, od = Math.hypot(ox, oy);
      const min = 30 * Math.max(e.scale, o.scale);
      if (od > 0 && od < min) { mx += ox / od * 0.8; my += oy / od * 0.8; }
    }
  }

  const mul = (e.action ? e.action.moveMul : 1)*(e.root>0?.55:1);
  e.moving = Math.hypot(mx, my) > 0.05 && mul > 0;
  moveActor(e, (mx * e.speed * mul + e.kbx) * dt, (my * e.speed * mul + e.kby) * dt);
  const damp = Math.exp(-10 * dt);
  e.kbx *= damp; e.kby *= damp;

  if (!e.action) play(e, variant(e, e.moving ? 'fly' : 'idle'));
  tickAnim(e, dt);
}

// ---------- Снаряды, души, частицы ----------
function updateProjectiles(dt) {
  for (const b of G.projectiles) {
    if (b.vial) { updateVial(b,dt); continue; }
    if (b.tick) { b.tick(b,dt); continue; } // крюк Ловца и корни Корнееда летят по своим правилам
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; b.t += dt;
    if (b.life <= 0) { b.dead = true; fadeFireball(b); }
    if (Math.random() < dt*15*options.particles && G.particles.length<300) G.particles.push({ x: b.x, y: b.y, vx: rand(-15, 15), vy: rand(-25, 5), life: 0.3, max: 0.3, rgb: b.rgb, size: 2 });
    if (!b.dead && solidPx(b.x, b.y + b.gy)) { b.dead = true; fadeFireball(b); burst(b.x, b.y, b.rgb, 6); }
    if (b.dead) continue;
    for (const t of b.team === 'player' ? G.enemies : [G.player]) {
      if (alive(t) && dist(b.x, b.y, t.x, bodyY(t)) < b.r + bodyR(t)) {
        hurt(t, b.dmg, b.x - b.vx, b.y - b.vy, null);
        b.dead = true;
        fadeFireball(b);
        burst(b.x, b.y, b.rgb, 8);
        break;
      }
    }
  }
  G.projectiles = G.projectiles.filter(b => !b.dead);
  for (const fx of G.effects) {
    fx.t += dt;
    if (fx.name==='heal_mist') updateHealingMist(fx);
  }
  G.effects = G.effects.filter(fx => {
    const a = fx.def.animations[fx.name];
    return fx.t * 1000 < a.frames * a.frame_ms;
  });
}

function updateSouls(dt) {
  const p = G.player;
  for (const s of G.souls) {
    s.t += dt;
    const tx = p.x, ty = p.y + 10, d = dist(s.x, s.y, tx, ty);
    if (s.t > 0.6 && !p.dead && d>0) {
      const pull = 500 + s.t * 300;
      s.vx += (tx - s.x) / d * pull * dt;
      s.vy += (ty - s.y) / d * pull * dt;
    }
    const damp = Math.exp(-4 * dt);
    s.vx *= damp; s.vy *= damp;
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.t > 0.6 && d < 14) {
      s.taken = true;
      takeSoul(s);
      burst(s.x, s.y, [143, 247, 255], 5);
    }
  }
  G.souls = G.souls.filter(s => !s.taken);
}

function burst(x, y, rgb, n) {
  n=Math.min(300-G.particles.length, Math.round(n*options.particles/2));
  for (let i = 0; i < n; i++) {
    const a = rand(0, Math.PI * 2), sp = rand(30, 110);
    G.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.25, 0.5), max: 0.5, rgb, size: randInt(1, 2) });
  }
}

function addText(x, y, text, rgb) {
  G.texts.push({ x: x + rand(-6, 6), y, text, rgb, life: 0.8 });
}

function updateFx(dt) {
  for (const q of G.particles) {
    q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt;
    q.vx *= Math.exp(-3 * dt); q.vy *= Math.exp(-3 * dt);
  }
  G.particles = G.particles.filter(q => q.life > 0);
  for (const t of G.texts) { t.y -= 22 * dt; t.life -= dt; }
  G.texts = G.texts.filter(t => t.life > 0);
  for (const s of G.debugShapes) s.life -= dt;
  G.debugShapes = G.debugShapes.filter(s => s.life > 0);
}

// ---------- Камера ----------
function cameraTarget() {
  const vw = VIEW_W / G.zoom, vh = VIEW_H / G.zoom, r = G.room, p = G.player;
  let x = p.x - vw / 2, y = p.y + 10 - vh / 2;
  x = r.pw > vw ? clamp(x, 0, r.pw - vw) : (r.pw - vw) / 2;
  y = r.ph > vh ? clamp(y, 0, r.ph - vh) : (r.ph - vh) / 2;
  return { x, y };
}
function snapCamera() { Object.assign(G.cam, cameraTarget()); }
function updateCamera(dt) {
  const t = cameraTarget(), k = 1 - Math.exp(-8 * dt);
  G.cam.x += (t.x - G.cam.x) * k;
  G.cam.y += (t.y - G.cam.y) * k;
  G.shake = Math.max(0, G.shake - dt * 20);
}

// ---------- Главный цикл ----------
function update(dt) {
  G.time += dt;
  G.messageT = Math.max(0, G.messageT - dt);

  if (G.state === 'hall')updateHall(dt);
  else if (G.state === 'select') {
    for (const c of G.cards) c.t += dt;
  } else if (G.state === 'play') {
    updatePlayer(G.player, dt);
    const enemyDt=G.player.eclipse>0?dt*.4:dt;
    for (const e of G.enemies) updateEnemy(e, enemyDt);
    G.enemies = G.enemies.filter(e => !e.remove);
    updateProjectiles(enemyDt);
    updateSouls(dt);
    updateFx(dt);
    if (G.state === 'play'&&!G.player.dead) {
      updateWaves(dt);
      const pt = G.portal;
      pt.t += dt;
      if(pt.active&&Math.random()<dt*9*options.particles&&G.particles.length<300){
        G.particles.push({x:pt.x+rand(-18,18),y:pt.y,vx:0,vy:rand(-40,-20),life:.8,max:.8,rgb:[143,247,255],size:1});
      }
      if(G.run)swampTick(dt);
      else if (pt.active && !G.player.dead && dist(G.player.x, G.player.y + FOOT, pt.x, pt.y) < 22) nextRoom();
    }
    updateCamera(dt);
  }

  if (G.fadeDir !== 0) {
    G.fade = clamp(G.fade + G.fadeDir * dt * 3, 0, 1);
    if (G.fadeDir > 0 && G.fade >= 1) {
      if (G.onFade) G.onFade();
      G.onFade = null;
      G.fadeDir = -1;
    } else if (G.fadeDir < 0 && G.fade <= 0) G.fadeDir = 0;
  }
}

// ---------- Отрисовка мира ----------
function drawSprite(c, r, x, y, flip, s, alpha, flash, rot = 0) {
  let img = r.img, sx = r.sx, sy = r.sy;
  if (flash) { // белая вспышка при получении урона
    tctx.globalCompositeOperation = 'source-over';
    tctx.clearRect(0, 0, tmp.width, tmp.height);
    tctx.drawImage(r.img, r.sx, r.sy, r.sw, r.sh, 0, 0, r.sw, r.sh);
    tctx.globalCompositeOperation = 'source-atop';
    tctx.fillStyle = flash === true ? 'rgba(255,255,255,0.85)' : flash; // белую Pixie красим в розовый
    tctx.fillRect(0, 0, r.sw, r.sh);
    tctx.globalCompositeOperation = 'source-over';
    img = tmp; sx = 0; sy = 0;
  }
  c.save();
  c.globalAlpha = alpha;
  c.translate(Math.round(x), Math.round(y));
  if (rot) c.rotate(rot);
  c.scale(flip ? -s : s, s);
  c.drawImage(img, sx, sy, r.sw, r.sh, -r.px, -r.py, r.sw, r.sh);
  c.restore();
}

function actorOpacity(a) {
  if (a.kind!=='alchemist') return 1;
  if (a.action?.name==='spawn') return Math.min(1,a.anim.t/350);
  if (a.dead || (G.state==='hall' && hall.phase && a===hall.p))
    return 1-clamp(a.anim.t/(animInfo(a).frames*animInfo(a).frame_ms),0,1);
  return 1;
}

function drawActor(c, a) {
  const f = frameOf(a);
  const r = frameRect(a.def, sideAnim(a), f);
  let alpha = actorOpacity(a);
  if (a.anim.name === 'stealth_outline') alpha = 0.9;
  if (a === G.player && a.invuln > 0 && !a.dead && Math.floor(G.time * 14) % 2) alpha *= 0.45;
  if (a.catalysis>0) glow(c,a.x,a.y,48,'#ffad46',.5);
  if (a.rage>0) glow(c,a.x,a.y,54,'#ff4a2c',.42+.12*Math.sin(G.time*9));
  // Струя вверх идёт от нас, поэтому рисуется за героем
  const spray = a.anim.name==='spray', away = a.side==='up' || a.side==='upright';
  if (spray && away) drawSpray(c,a,f);
  drawSprite(c, r, a.x, actorY(a), mirrored(a), sizeOf(a), alpha, a.flash > 0 && (castOf(a)?.flash || true));
  if (spray && !away) drawSpray(c,a,f);
}

function drawShadow(c, a) {
  if (a.stealth > 0 || a.anim.name === 'vanish' || a.anim.name === 'reveal') return;
  const info = animInfo(a);
  let k = actorOpacity(a);
  if (a.anim.name === 'spawn') k = clamp(a.anim.t / (info.frames * info.frame_ms), 0, 1);
  if (a.anim.name === 'death') k = 1 - clamp(a.anim.t / (info.frames * info.frame_ms), 0, 1);
  const s = sizeOf(a), x = Math.round(a.x), y = Math.round(shadowY(a));
  c.fillStyle = `rgba(0,0,0,${0.4 * k})`;
  c.beginPath(); c.ellipse(x, y, 13 * s, 4 * s, 0, 0, Math.PI * 2); c.fill();
  if (a.dead) return;
  c.strokeStyle = a.team === 'player' ? `rgba(143,247,255,${0.9 * k})` : `rgba(255,90,90,${0.45 * k})`;
  if (a.spawning) c.strokeStyle = `rgba(255,90,90,${0.4 + 0.4 * Math.sin(G.time * 12)})`;
  c.lineWidth = 1;
  c.beginPath(); c.ellipse(x, y, 16 * s, 5 * s, 0, 0, Math.PI * 2); c.stroke();
}

function drawPortal(c, p) {
  if (!p.active) return;
  const x = p.x, y = p.y, t = p.t;
  const g = c.createRadialGradient(x, y, 0, x, y, 34);
  g.addColorStop(0, 'rgba(143,247,255,0.35)');
  g.addColorStop(1, 'rgba(143,247,255,0)');
  c.fillStyle = g;
  c.fillRect(x - 34, y - 34, 68, 68);
  for (let i = 0; i < 3; i++) {
    c.strokeStyle = `rgba(143,247,255,${0.85 - i * 0.22})`;
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(x, y, 22 - i * 6 + Math.sin(t * 3 + i) * 2, 8 - i * 2, 0, 0, Math.PI * 2);
    c.stroke();
  }

}

function drawProjectile(c, b) {
  if (b.vial) { drawVial(c,b); return; }
  if (b.draw) { b.draw(c,b); return; }
  c.fillStyle = 'rgba(0,0,0,0.3)';
  c.beginPath(); c.ellipse(b.x, b.y + b.gy, b.r, b.r * 0.35, 0, 0, Math.PI * 2); c.fill();
  const g = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * 3);
  g.addColorStop(0, rgba(b.rgb, 0.45));
  g.addColorStop(1, rgba(b.rgb, 0));
  c.fillStyle = g;
  c.beginPath(); c.arc(b.x, b.y, b.r * 3, 0, Math.PI * 2); c.fill();
  // спрайт шара из extra.json: поворачиваем по направлению полёта (шагами по 22,5°, чтобы пиксели не дрожали)
  const name = b.fly || (b.blue ? 'blue_' : '') + 'fireball_fly';
  const info = b.def && b.def.animations[name];
  if (info) {
    const f = Math.floor(b.t * 1000 / info.frame_ms) % info.frames;
    drawSprite(c, frameRect(b.def, name, f), b.x, b.y, false, b.scale, 1, false, snapAngle(b.ang));
    return;
  }
  if (b.star) { drawStar(c, b); return; }
  c.fillStyle = rgba(b.rgb, 1);
  c.beginPath(); c.arc(b.x, b.y, b.r, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff6e0';
  c.beginPath(); c.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2); c.fill();
}

const snapAngle = a => Math.round(a / (Math.PI / 8)) * (Math.PI / 8);

function drawEffect(c, fx) {
  const a = fx.def.animations[fx.name];
  const f = Math.min(Math.floor(fx.t * 1000 / a.frame_ms), a.frames - 1);
  drawSprite(c, frameRect(fx.def, fx.name, f), fx.x, fx.y, false, fx.scale, 1, false, snapAngle(fx.ang));
}

function drawSoul(c, s) {
  const bob = Math.sin(G.time * 6 + s.ph) * 2;
  const x = Math.round(s.x), y = Math.round(s.y + bob);
  const g = c.createRadialGradient(x, y, 0, x, y, 10);
  g.addColorStop(0, 'rgba(143,247,255,0.6)');
  g.addColorStop(1, 'rgba(143,247,255,0)');
  c.fillStyle = g;
  c.fillRect(x - 10, y - 10, 20, 20);
  c.fillStyle = ['#8ff7ff','#ff9948','#80ff95','#db8cff','#ffe3a6','#ff5570'][s.type]||frost;
  c.fillRect(x - 2, y - 2, 4, 4);
  c.fillRect(x - 1, y - 5 + (Math.floor(G.time * 10) % 2), 2, 3);
  c.fillStyle = '#ffffff';
  c.fillRect(x - 1, y - 1, 2, 2);
}

function drawWorld(c) {
  c.imageSmoothingEnabled = false;
  c.drawImage(G.room.canvas, 0, 0);
  if(G.run)swampDetails(c);
  drawPortal(c, G.portal);

  const actors = [G.player, ...G.enemies];
  for (const a of actors) drawShadow(c, a);
  drawMobSigns(c);

  const list = [];
  for (const a of actors) list.push({ y: shadowY(a), draw: () => drawActor(c, a) });
  for (const b of G.projectiles) list.push({ y: b.y + b.gy, draw: () => drawProjectile(c, b) });
  for (const fx of G.effects) list.push({ y: fx.y + fx.gy, draw: () => drawEffect(c, fx) });
  for (const s of G.souls) list.push({ y: s.y + 10, draw: () => drawSoul(c, s) });
  list.sort((a, b) => a.y - b.y);
  for (const d of list) d.draw();

  for (const q of G.particles) {
    c.fillStyle = rgba(q.rgb, clamp(q.life / q.max, 0, 1));
    c.fillRect(Math.round(q.x), Math.round(q.y), q.size, q.size);
  }

  // метка над игроком: враги используют те же спрайты, без неё своего не найти
  const p = G.player;
  if (!p.dead && !p.spawning) {
    const mx = Math.round(p.x), my = Math.round(p.y - (p.blue ? 58 : 40) + Math.sin(G.time * 4) * 1.5);
    c.fillStyle = p.stealth > 0 ? 'rgba(143,247,255,0.5)' : '#8ff7ff';
    for (let i = 0; i < 4; i++) c.fillRect(mx - 3 + i, my + i, 7 - i * 2, 1);
  }

  // полоски здоровья врагов
  for (const e of G.enemies) {
    if (e.dead || e.boss || e.hp >= e.maxHp) continue;
    const x = Math.round(e.x - 13), y = Math.round(e.y - 36 * e.scale);
    c.fillStyle = '#1a0d12'; c.fillRect(x - 1, y - 1, 28, 5);
    c.fillStyle = '#e0455a'; c.fillRect(x, y, Math.ceil(26 * e.hp / e.maxHp), 3);
  }

  if (G.debug) drawDebugWorld(c, actors);
}

function drawDebugWorld(c, actors) {
  c.lineWidth = 1;
  for (const a of actors) {
    const r = frameRect(a.def, sideAnim(a), frameOf(a)), s = sizeOf(a);
    const flip = mirrored(a);
    const left = flip ? a.x - (r.sw - r.px) * s : a.x - r.px * s;
    c.strokeStyle = 'rgba(255,0,255,0.6)';
    c.strokeRect(Math.round(left) + 0.5, Math.round(actorY(a) - r.py * s) + 0.5, r.sw * s, r.sh * s);
    c.strokeStyle = 'rgba(0,255,255,0.8)';
    c.beginPath(); c.arc(a.x, bodyY(a), bodyR(a), 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(0,255,0,0.8)';
    c.beginPath(); c.arc(a.x, a.y + FOOT * a.scale, 10 * a.scale, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#ff0';
    c.fillRect(Math.round(a.x) - 2, Math.round(a.y), 5, 1);
    c.fillRect(Math.round(a.x), Math.round(a.y) - 2, 1, 5);
  }
  c.strokeStyle = 'rgba(255,220,0,0.9)';
  for (const d of G.debugShapes) {
    if (d.type === 'circle') { c.beginPath(); c.arc(d.x, d.y, d.r, 0, Math.PI * 2); c.stroke(); }
    else { c.save(); c.translate(d.x, d.y); c.rotate(d.ang); c.strokeRect(d.x0, -d.hh, d.x1 - d.x0, d.hh * 2); c.restore(); }
  }
}

// ---------- Интерфейс ----------
function text(c, str, x, y, { size = 10, color = '#e6e1f5', align = 'left', bold = false, outline = true } = {}) {
  c.font = `${bold ? 'bold ' : ''}${size}px "Segoe UI", system-ui, sans-serif`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  if (outline) { c.lineWidth = 3; c.strokeStyle = 'rgba(8,6,12,0.9)'; c.strokeText(str, x, y); }
  c.fillStyle = color;
  c.fillText(str, x, y);
}

function panel(c, x, y, w, h, border = '#3b3552') {
  if(G.run){
    c.save();c.translate(x,y);c.beginPath();
    for(const [u,v] of [[6,0],[w-6,0],[w,6],[w,h-6],[w-6,h],[6,h],[0,h-6],[0,6]])c.lineTo(u,v);
    c.closePath();c.fillStyle='#071122de';c.fill();
    c.lineWidth=.7;c.strokeStyle=border;c.stroke();
    gem(c,w/2,0,3,border);c.restore();return;
  }
  c.fillStyle = 'rgba(14,11,22,0.82)';
  c.fillRect(x, y, w, h);
  c.strokeStyle = border;
  c.lineWidth = 1;
  c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function toScreen(x, y) { return { x: (x - G.cam.x) * G.zoom, y: (y - G.cam.y) * G.zoom }; }

function drawHUD(c) {
  const p = G.player, hero = HEROES[p.kind];

  for (const t of G.texts) {
    const s = toScreen(t.x, t.y);
    text(c, t.text, s.x, s.y, { size: 10, bold: true, align: 'center', color: rgba(t.rgb, clamp(t.life / 0.4, 0, 1)) });
  }

  // здоровье, души, комната
  panel(c, 8, 8, G.run?176:160, G.run?64:44);
  c.fillStyle = '#3a1520'; c.fillRect(14, 14, 120, 9);
  c.fillStyle = '#e0455a'; c.fillRect(14, 14, Math.ceil(120 * Math.max(0, p.hp) / p.maxHp), 9);
  c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(14, 14, Math.ceil(120 * Math.max(0, p.hp) / p.maxHp), 2);
  text(c, `${fmt(Math.max(0, p.hp))}/${p.maxHp}`, 138, 19, { size: 9 });
  c.fillStyle = '#8ff7ff'; c.fillRect(15, 34, 5, 5); c.fillStyle = '#fff'; c.fillRect(16, 35, 2, 2);
  text(c, `Души: ${G.soulsCount}`, 26, 37, { size: 10, color: '#8ff7ff' });
  text(c, `Комната ${G.roomNo}`, 162, 37, { size: 10, align: 'right', color: '#a59fc0' });

  // умения
  const slots = ['primary', 'secondary', 'special', 'super'];
  const sw = 86, gap = 6, x0 = Math.round(VIEW_W / 2 - (slots.length * sw + (slots.length - 1) * gap) / 2), y0 = VIEW_H - 40;
  if (!touch.on) slots.forEach((slot, i) => { // на телефоне умения и перезарядка видны на самих кнопках
    const sk = hero.skills[slot], x = x0 + i * (sw + gap);
    const left = p.cds[slot], ready = left <= 0;
    panel(c, x, y0, sw, 32, ready ? '#5a8f9a' : '#3b3552');
    if (!ready && sk.cd > 0) {
      c.fillStyle = 'rgba(0,0,0,0.55)';
      c.fillRect(x + 1, y0 + 1, (sw - 2) * (left / sk.cd), 30);
    }
    if(G.run)abilityMark(c,x+45,y0+9,i,ready);
    text(c, (slot==='special'?keyName('Space'):slot==='super'?keyName('KeyE'):sk.key), x + 5, y0 + 9, { size: 8, color: '#a59fc0', outline: false });
    text(c, sk.name, x + 5, y0 + 22, { size: 10, color: ready ? '#e6e1f5' : '#7d7796', outline: false });
    if (!ready && sk.cd >= 1) text(c, left.toFixed(1), x + sw - 5, y0 + 9, { size: 8, align: 'right', color: '#a59fc0', outline: false });
  });
  // таймер суперспособности
  const superT = p.blue ? { v: p.blueT / 6, rgb: [110, 180, 255], label: 'Синее пламя ×1,5' }
    : p.catalysis > 0 ? { v: p.catalysis / CATALYSIS, rgb: [255, 196, 80], label: 'Катализ · урон и радиус реагента ×1,5' }
    : p.stealth > 0 ? { v: p.stealth / 5, rgb: [143, 247, 255], label: 'Невидим' }
    : p.rage > 0 ? { v: p.rage / RAGE, rgb: [255, 110, 80], label: 'Ярость · урон ×1,4 · удары лечат' }
    : p.shine > 0 ? { v: p.shine / 6, rgb: [120, 245, 245], label: 'Сияние: три искры' } : null;
  if (superT) {
    const w = 180, x = VIEW_W / 2 - w / 2, y = y0 - 14;
    c.fillStyle = 'rgba(14,11,22,0.8)'; c.fillRect(x, y, w, 6);
    c.fillStyle = rgba(superT.rgb, 1); c.fillRect(x, y, w * clamp(superT.v, 0, 1), 6);
    text(c, superT.label, VIEW_W / 2, y - 7, { size: 9, align: 'center', color: rgba(superT.rgb, 1) });
  }
  if (p.ambush) text(c, 'Следующий удар ×2', VIEW_W / 2, y0 - 30, { size: 9, align: 'center', color: '#8ff7ff' });

  // босс
  const boss = G.enemies.find(e => e.boss && !e.dead);
  if (boss) {
    const w = 260, x = VIEW_W / 2 - w / 2;
    text(c, G.run?bossName():'Синий жнец', VIEW_W / 2, 14, { size: 10, align: 'center', bold: true, color: isBell(boss) ? '#ffd99a' : '#9cc8ff' });
    c.fillStyle = '#10162a'; c.fillRect(x, 22, w, 7);
    c.fillStyle = isBell(boss) ? '#d29c4e' : '#4f8dff'; c.fillRect(x, 22, Math.ceil(w * boss.hp / boss.maxHp), 7);
  }

  if (G.messageT > 0 && G.message) {
    text(c, G.message, VIEW_W / 2, 62, { size: 14, bold: true, align: 'center', color: `rgba(230,225,245,${clamp(G.messageT, 0, 1)})` });
  }

  if(G.run)swampHud(c);
  else if (!touch.on) text(c, 'F1 отладка · F2 замедление · Z зум · Esc пауза', VIEW_W - 8, 14, { size: 8, align: 'right', color: '#6d6788' });
  if (G.demo) text(c, 'ДЕМО: автопилот', VIEW_W - 8, 26, { size: 8, align: 'right', color: '#8ff7ff' });
  if (G.slow) text(c, 'Замедление ×0,25', VIEW_W - 8, 38, { size: 8, align: 'right', color: '#ffcf6b' });

  if (G.debug) {
    for (const a of [p, ...G.enemies]) {
      const s = toScreen(a.x, a.y + GROUND * a.scale + 8);
      text(c, `${a.anim.name} ${frameOf(a)}/${animInfo(a).frames - 1}`, s.x, s.y, { size: 8, align: 'center', color: '#ffe066' });
    }
  }
}

function drawCrosshair(c) {
  if (G.demo) return;
  if (touch.on) { drawTouchAim(c); return; }
  const x = Math.round(mouse.sx), y = Math.round(mouse.sy);
  c.fillStyle = '#8ff7ff';
  c.fillRect(x - 6, y, 4, 1); c.fillRect(x + 3, y, 4, 1);
  c.fillRect(x, y - 6, 1, 4); c.fillRect(x, y + 3, 1, 4);
  c.fillRect(x, y, 1, 1);
}

function cardRect(i) {
  const step=VIEW_W/HERO_KINDS.length;
  return {x:Math.round(i*step)+8,y:56,w:Math.floor(step)-16,h:270};
}

function drawSelect(c) {
  const g = c.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, '#120f1d'); g.addColorStop(1, '#07060b');
  c.fillStyle = g; c.fillRect(0, 0, VIEW_W, VIEW_H);
  text(c, 'SOUL HUNTING', VIEW_W / 2, 22, { size: 20, bold: true, align: 'center', color: '#8ff7ff' });
  text(c, 'Выбери героя', VIEW_W / 2, 42, { size: 10, align: 'center', color: '#a59fc0' });

  G.cards.forEach((card, i) => {
    const r = cardRect(i), hero = HEROES[card.kind], def = SPR[card.kind];
    const hover = mouse.sx >= r.x && mouse.sx <= r.x + r.w && mouse.sy >= r.y && mouse.sy <= r.y + r.h;
    panel(c, r.x, r.y, r.w, r.h, hover ? '#8ff7ff' : '#3b3552');

    // витрина: по очереди проигрываем все анимации персонажа
    const durOf = a => (a.loop ? 1.6 : (a.frames * a.frame_ms) / 1000 + 0.4);
    let name = card.list[card.idx], info = def.animations[name];
    while (card.t > durOf(info)) {
      card.t -= durOf(info);
      card.idx = (card.idx + 1) % card.list.length;
      name = card.list[card.idx]; info = def.animations[name];
    }
    const f = info.loop ? Math.floor(card.t * 1000 / info.frame_ms) % info.frames
      : Math.min(Math.floor(card.t * 1000 / info.frame_ms), info.frames - 1);
    const fr = frameRect(def, name, f);
    // Для длинного замаха и облака оставляем место внутри карточки.
    const s = hero.previewScale?.[name] || 2;
    const px = r.x + (name==='spray' ? 45 : r.w/2), py = r.y + 84;
    c.save();
    c.beginPath(); c.rect(r.x + 1, r.y + 1, r.w - 2, 168); c.clip();
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.beginPath(); c.ellipse(px, py + Math.min(76,(hero.feet || GROUND)*s), 13 * s, 4 * s, 0, 0, Math.PI * 2); c.fill();
    drawSprite(c, fr, px, py, false, s, 1, false);
    if (name==='spray') drawSprite(c,frameRect(def,'spray_mist',f),px+80*s,py,false,s,1,false);
    c.restore();
    text(c, `${name}  ·  кадр ${f}/${info.frames - 1}  ·  ×${s}`, r.x + r.w / 2, r.y + 176, { size: 8, align: 'center', color: '#6d6788', outline: false });

    text(c, `${i + 1}. ${hero.title}`, r.x + 14, r.y + 194, { size: 13, bold: true, color: hover ? '#8ff7ff' : '#e6e1f5', outline: false });
    let y = r.y + 214;
    for (const sk of Object.values(hero.skills)) {
      text(c, sk.key, r.x + 14, y, { size: 9, color: '#a59fc0', outline: false });
      text(c, sk.name, r.x + 70, y, { size: 9, outline: false });
      y += 13;
    }
  });
  text(c, 'Нажми 1–'+HERO_KINDS.length+' или кликни по карточке · WASD ходить, мышь целиться', VIEW_W / 2, VIEW_H - 14, { size: 9, align: 'center', color: '#6d6788' });
}

function drawUI(c) {
  if (G.state === 'loading') {
    c.fillStyle = '#07060b'; c.fillRect(0, 0, VIEW_W, VIEW_H);
    text(c, G.error ? G.error : 'Загрузка спрайтов…', VIEW_W / 2, VIEW_H / 2, { size: 11, align: 'center', color: G.error ? '#ff8080' : '#a59fc0' });
    if (G.error) text(c, 'Проверь, что папка art/sprites128 лежит рядом с web-prototype.', VIEW_W / 2, VIEW_H / 2 + 18, { size: 9, align: 'center', color: '#6d6788' });
    return;
  }
  if (G.state === 'title') night(c);
  else if(G.state==='hall')drawHall(c);
  else if (G.state === 'select') drawSelect(c);
  else {
    if(!page)drawHUD(c);
    if (G.state === 'paused') {
      c.fillStyle = 'rgba(5,4,8,0.6)'; c.fillRect(0, 0, VIEW_W, VIEW_H);
      text(c, 'Пауза', VIEW_W / 2, VIEW_H / 2 - 10, { size: 18, bold: true, align: 'center' });
      text(c, touch.on ? 'Нажми кнопку паузы, чтобы продолжить' : 'Esc: продолжить · Tab: выбор духа', VIEW_W / 2, VIEW_H / 2 + 14, { size: 10, align: 'center', color: '#a59fc0' });
    }
    if (G.state === 'over'&&!G.run) {
      c.fillStyle = 'rgba(5,4,8,0.65)'; c.fillRect(0, 0, VIEW_W, VIEW_H);
      text(c, 'Тьма забрала тебя', VIEW_W / 2, VIEW_H / 2 - 24, { size: 18, bold: true, align: 'center', color: '#ff8080' });
      text(c, `Души: ${G.soulsCount} · Дошёл до комнаты ${G.roomNo}`, VIEW_W / 2, VIEW_H / 2 + 2, { size: 11, align: 'center' });
      text(c, touch.on ? 'Коснись экрана, чтобы начать снова' : 'Enter: ещё раз · Tab: выбор духа', VIEW_W / 2, VIEW_H / 2 + 24, { size: 10, align: 'center', color: '#a59fc0' });
    }
  }
  canvas.style.cursor=page?'default':'none';
  if(page)drawPage(c); else if(G.state!=='hall'&&G.state!=='title')drawCrosshair(c);
  if(options.fps) label(c,Math.round(fps)+' FPS',610,346,9);
  if(saveWarning)label(c,saveWarning,320,350,10,gold);
  if (G.fade > 0) { c.fillStyle = `rgba(0,0,0,${G.fade})`; c.fillRect(0, 0, VIEW_W, VIEW_H); }
  if (G.error && G.state !== 'loading') text(c, 'Ошибка: ' + G.error, 8, VIEW_H - 54, { size: 9, color: '#ff8080' });
}

function render() {
  wctx.setTransform(1, 0, 0, 1, 0, 0);
  wctx.fillStyle = '#07060b';
  wctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (G.room && (G.state === 'play' || G.state === 'paused' || G.state === 'over')) {
    const z = G.zoom;
    const shx = options.shake && G.shake > 0 ? rand(-G.shake, G.shake) : 0, shy = options.shake && G.shake > 0 ? rand(-G.shake, G.shake) : 0;
    wctx.setTransform(z, 0, 0, z, Math.round(-G.cam.x * z + shx), Math.round(-G.cam.y * z + shy));
    drawWorld(wctx);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(world, 0, 0, canvas.width, canvas.height);
  ctx.setTransform(S, 0, 0, S, 0, 0);
  ctx.imageSmoothingEnabled = false;
  drawUI(ctx);
  drawPad();
}

// ---------- Управление экранами ----------
function toSelect() {
  G.state = 'select';
  G.cards = HERO_KINDS.map(kind => ({
    kind, idx: 0, t: 0,
    list: HEROES[kind].showcase.filter(n => SPR[kind].animations[n]),
  }));
}

function onKey(code) {
  if(G.state==='hall'){
    if(G.fadeDir)return;
    if(code==='Escape'&&!hall.travel)pauseGame();
    if(code==='KeyF')hallAction();
    return;
  }
  if (G.state === 'select') {
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(code);
    if (digit && HERO_KINDS[digit[1]-1]) startGame(HERO_KINDS[digit[1]-1]);
    return;
  }
  if (code === 'F1') G.debug = !G.debug;
  if (code === 'F2') G.slow = !G.slow;
  if (code === 'KeyZ') { G.zoom = G.zoom === 1 ? 2 : 1; if (G.room) snapCamera(); }
  if(G.run&&G.state==='play'&&!G.fadeDir&&alive(G.player)){
    if(code==='KeyM')swampMap();
    if(code==='KeyI')inventory();
    if(code==='KeyR')heal();
    if(code==='KeyF')crossings();
  }
  if(G.run && G.state==='play'&&code==='Escape'){if(!G.player.dead&&!G.fadeDir)pauseGame();return}
  if (G.state === 'play' && code === 'Escape') G.state = 'paused';
  else if (G.state === 'paused' && code === 'Escape') G.state = 'play';
  if (!G.run && (G.state === 'paused' || G.state === 'over') && code === 'Tab') toSelect();
  if (!G.run && G.state === 'over' && code === 'Enter') startGame(G.hero);
}

function onClick() {
  if (G.state !== 'select') return;
  G.cards.forEach((card, i) => {
    const r = cardRect(i);
    if (mouse.sx >= r.x && mouse.sx <= r.x + r.w && mouse.sy >= r.y && mouse.sy <= r.y + r.h) startGame(card.kind);
  });
}

addEventListener('error', e => { G.error = e.message; });

let last = performance.now();
function frame(t) {
  let dt = Math.min(0.05, (t - last) / 1000);
  last = t;
  if(dt>0)fps+=(1/dt-fps)*.06;
  watchSpeed(dt);
  if(G.stop>0){G.stop-=dt;dt=0}
  if (G.slow) dt *= 0.25;
  if(page)page.age+=dt;
  if(!page||G.state==='title'||G.fadeDir)update(dt);
  audioTick(dt);
  render();
  requestAnimationFrame(frame);
}

Promise.all([loadAll(), playIntro()])
  .then(() => {
    if (!window.MAPS && !window.MAPS_MISSING) G.error = 'maps.js не читается, в тексте ошибка. Комнаты строятся случайно';
    if(params.has('room')||params.has('hero'))toSelect();else titleScreen();
    const hero = params.get('hero');
    if (hero && HEROES[hero] && SPR[hero]) startGame(hero);
    // ?skip=N: перемотать игру на N секунд вперёд (для проверки и скриншотов)
    const skip = parseFloat(params.get('skip')) || 0;
    for (let i = 0; i < skip * 60; i++) update(1 / 60);
  })
  .catch(err => { G.error = err.message; console.error(err); });
requestAnimationFrame(frame);
