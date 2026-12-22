#!/usr/bin/env node
// Отделяет огненный шар от анимации броска огненного жнеца.
//
// В sheet.png шар нарисован прямо в кадрах броска (fireball, blue_fireball), и в игре с видом
// сверху он летит только вправо. Скрипт берёт твои же пиксели и собирает:
//   fireball_cast.png        бросок без улетающего шара: кадры 0–4 как были, в кадрах 5–7 шар стёрт
//                            (строка 0 обычный, строка 1 синий)
//   fireball_projectile.png  шар отдельно, ячейки 40×24, опорная точка (30,12) в центре «головы» шара:
//                            столбцы 0–1 полёт (кадр 5 + вспышка ядра), 2–3 угасание (шары из кадров 6 и 7)
//                            строка 0 обычный, строка 1 синий
//   extra.json               описание новых анимаций; build-sprites.js добавляет его к sheet.json
//
// Запуск после каждого нового экспорта sheet.png:  node art/source/split-fireball.js
// Нужен пакет pngjs: cd art/source && npm install

const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const DIR = path.resolve(__dirname, '..', 'sprites', 'fire_reaper');
const RELEASE = 5;   // с этого кадра шар оторвался от руки и летит сам
const CUT_X = 100;   // всё, что начинается правее x=100, — шар (тело жнеца заканчивается на x≤99)
const CELL = [40, 24], PIVOT = [30, 12];

const sheet = PNG.sync.read(fs.readFileSync(path.join(DIR, 'sheet.png')));
const meta = JSON.parse(fs.readFileSync(path.join(DIR, 'sheet.json'), 'utf8').replace(/^\uFEFF/, ''));
const [F] = meta.frame_size;
const [PX, PY] = meta.pivot;

const px = (img, x, y) => (y * img.width + x) * 4;

function readFrame(row, col) {
  const f = new PNG({ width: F, height: F });
  for (let y = 0; y < F; y++)
    for (let x = 0; x < F; x++)
      sheet.data.copy(f.data, px(f, x, y), px(sheet, col * F + x, row * F + y), px(sheet, col * F + x, row * F + y) + 4);
  return f;
}

// Связные области непрозрачных пикселей (соседи по 8 направлениям).
function components(f) {
  const seen = new Uint8Array(F * F), out = [];
  for (let y = 0; y < F; y++) {
    for (let x = 0; x < F; x++) {
      if (seen[y * F + x] || f.data[px(f, x, y) + 3] === 0) continue;
      const c = { pts: [], minX: x, maxX: x, minY: y, maxY: y };
      const stack = [[x, y]];
      seen[y * F + x] = 1;
      while (stack.length) {
        const [cx, cy] = stack.pop();
        c.pts.push([cx, cy]);
        c.minX = Math.min(c.minX, cx); c.maxX = Math.max(c.maxX, cx);
        c.minY = Math.min(c.minY, cy); c.maxY = Math.max(c.maxY, cy);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= F || ny >= F || seen[ny * F + nx] || f.data[px(f, nx, ny) + 3] === 0) continue;
          seen[ny * F + nx] = 1;
          stack.push([nx, ny]);
        }
      }
      out.push(c);
    }
  }
  return out;
}

// Вырезает шар из кадра: возвращает его пиксели и центр «головы» (круглой части справа).
function takeBall(f) {
  const balls = components(f).filter(c => c.minX >= CUT_X);
  if (!balls.length) return null;
  const pts = [];
  let minY = F, maxY = 0, maxX = 0;
  for (const c of balls) {
    for (const [x, y] of c.pts) {
      const i = px(f, x, y);
      pts.push({ x, y, rgba: Buffer.from(f.data.subarray(i, i + 4)) }); // копия: ниже пиксель стирается
      f.data[i] = f.data[i + 1] = f.data[i + 2] = f.data[i + 3] = 0; // стираем из кадра
    }
    minY = Math.min(minY, c.minY); maxY = Math.max(maxY, c.maxY); maxX = Math.max(maxX, c.maxX);
  }
  const r = Math.round((maxY - minY) / 2);
  return { pts, cx: maxX - r, cy: Math.round((minY + maxY) / 2) };
}

function brightest(f) {
  let best = null, bl = -1;
  for (let y = 0; y < F; y++) for (let x = CUT_X; x < F; x++) {
    const i = px(f, x, y);
    if (f.data[i + 3] === 0) continue;
    const l = f.data[i] * 0.3 + f.data[i + 1] * 0.59 + f.data[i + 2] * 0.11;
    if (l > bl) { bl = l; best = Buffer.from(f.data.subarray(i, i + 4)); }
  }
  return best;
}

function putBall(out, ball, col, row, coreColor) {
  const ox = col * CELL[0] + PIVOT[0] - ball.cx, oy = row * CELL[1] + PIVOT[1] - ball.cy;
  for (const p of ball.pts) {
    const x = p.x + ox, y = p.y + oy;
    if (x < col * CELL[0] || x >= (col + 1) * CELL[0] || y < row * CELL[1] || y >= (row + 1) * CELL[1]) {
      throw new Error(`Шар не влез в ячейку ${CELL.join('×')}: увеличь CELL`);
    }
    let c = p.rgba;
    if (coreColor && Math.hypot(p.x - ball.cx, p.y - ball.cy) <= 1.5) c = coreColor; // вспышка ядра
    c.copy(out.data, px(out, x, y));
  }
}

const VARIANTS = ['fireball', 'blue_fireball'].filter(n => meta.animations[n]);
const cast = new PNG({ width: F * 8, height: F * VARIANTS.length });
const proj = new PNG({ width: CELL[0] * 4, height: CELL[1] * VARIANTS.length });
const extra = { note: 'Создано art/source/split-fireball.js из sheet.png. Не редактировать вручную.', animations: {} };

VARIANTS.forEach((name, r) => {
  const src = meta.animations[name];
  const balls = {};
  let core = null;
  for (let col = 0; col < src.frames; col++) {
    const f = readFrame(src.row, col);
    if (col === RELEASE - 1) core = brightest(f);
    if (col >= RELEASE) {
      balls[col] = takeBall(f);
      if (!balls[col]) console.warn(`! ${name}: в кадре ${col} шар не найден`);
    }
    for (let y = 0; y < F; y++) f.data.copy(cast.data, px(cast, col * F, r * F + y), px(f, 0, y), px(f, 0, y) + F * 4);
  }

  const fly = balls[RELEASE];
  putBall(proj, fly, 0, r);
  putBall(proj, fly, 1, r, core);
  if (balls[RELEASE + 1]) putBall(proj, balls[RELEASE + 1], 2, r);
  if (balls[RELEASE + 2]) putBall(proj, balls[RELEASE + 2], 3, r);

  const prefix = name === 'fireball' ? '' : 'blue_';
  extra.animations[`${prefix}fireball_cast`] = {
    image: 'fireball_cast.png', row: r, frames: src.frames, loop: false, frame_ms: src.frame_ms,
    events: { release: RELEASE },
    release_offset: [fly.cx - PX, fly.cy - PY], // где появляется снаряд, относительно опорной точки
  };
  extra.animations[`${prefix}fireball_fly`] = {
    image: 'fireball_projectile.png', frame_size: CELL, pivot: PIVOT, row: r, col: 0, frames: 2, loop: true, frame_ms: 80,
  };
  extra.animations[`${prefix}fireball_fade`] = {
    image: 'fireball_projectile.png', frame_size: CELL, pivot: PIVOT, row: r, col: 2, frames: 2, loop: false, frame_ms: 70,
  };
  console.log(`✓ ${name}: шар отделён в кадрах ${RELEASE}–${src.frames - 1}, центр шара ${fly.cx - PX},${fly.cy - PY} от опорной точки`);
});

fs.writeFileSync(path.join(DIR, 'fireball_cast.png'), PNG.sync.write(cast));
fs.writeFileSync(path.join(DIR, 'fireball_projectile.png'), PNG.sync.write(proj));
fs.writeFileSync(path.join(DIR, 'extra.json'), JSON.stringify(extra, null, 2) + '\n');
console.log('Готово: fireball_cast.png, fireball_projectile.png, extra.json в art/sprites/fire_reaper/');
