#!/usr/bin/env node
// Рисует стартовый набор тайлов art/tiles/tileset.png: пол, стены, надгробие, ящик.
// Это заготовка: перерисуй тайлы сам, сохраняя сетку 32×32 и ширину 8 тайлов.
// Готовый файл скрипт не трогает. Перезаписать:  node art/source/make-tileset.js --force

const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const OUT = path.resolve(__dirname, '..', 'tiles', 'tileset.png');
if (fs.existsSync(OUT) && !process.argv.includes('--force')) {
  console.log('tileset.png уже есть, не трогаю. Перезаписать: --force');
  process.exit(0);
}

const T = 32, COLS = 8, ROWS = 4;
const png = new PNG({ width: COLS * T, height: ROWS * T });

const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
function px(x, y, c, a = 255) {
  const i = (y * png.width + x) * 4, [r, g, b] = hex(c);
  png.data[i] = r; png.data[i + 1] = g; png.data[i + 2] = b; png.data[i + 3] = a;
}
function rect(x, y, w, h, c) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(i, j, c);
}
// подсветка вокруг точки: смешивает пиксели с цветом, сильнее у центра
function glow(X, Y, cx, cy, r, c, k) {
  const [cr, cg, cb] = hex(c);
  for (let y = Y; y < Y + T; y++) for (let x = X; x < X + T; x++) {
    const d = Math.hypot(x - cx, y - cy);
    if (d >= r) continue;
    const i = (y * png.width + x) * 4, t = k * (1 - d / r);
    png.data[i] += (cr - png.data[i]) * t;
    png.data[i + 1] += (cg - png.data[i + 1]) * t;
    png.data[i + 2] += (cb - png.data[i + 2]) * t;
  }
}
const at = n => [(n % COLS) * T, Math.floor(n / COLS) * T];

// ---------- пол ----------
const FLOOR_A = '#211c30', FLOOR_B = '#1e1a2b';
function floor(n, base) {
  const [X, Y] = at(n);
  rect(X, Y, T, T, base);
  rect(X, Y, T, 1, '#2a2440'); rect(X, Y, 1, T, '#2a2440');
  rect(X + T - 1, Y, 1, T, '#16121f'); rect(X, Y + T - 1, T, 1, '#16121f');
  return [X, Y];
}
function crack(X, Y, x, y, len) {
  for (let i = 0; i < len; i++) { rect(X + x, Y + y, 1, 2, '#15111d'); x += i % 2 ? 1 : -1; y += 2; }
}
function moss(X, Y, spots) {
  for (const [x, y] of spots) { rect(X + x, Y + y, 2, 2, '#2f6f6a'); px(X + x + 2, Y + y - 1, '#58c9be'); }
}

floor(0, FLOOR_A);
floor(1, FLOOR_B);
{ const [X, Y] = floor(2, FLOOR_A); crack(X, Y, 11, 6, 8); crack(X, Y, 12, 14, 3); }
{ const [X, Y] = floor(3, FLOOR_B); crack(X, Y, 21, 9, 9); rect(X + 6, Y + 22, 3, 1, '#15111d'); }
{ const [X, Y] = floor(4, FLOOR_A); moss(X, Y, [[6, 8], [9, 11], [20, 19], [23, 22], [18, 23]]); }
{ const [X, Y] = floor(5, FLOOR_B); crack(X, Y, 9, 5, 7); moss(X, Y, [[10, 20], [13, 22], [24, 9]]); }
{ // руна: светящийся круг
  const [X, Y] = floor(6, FLOOR_A);
  for (let a = 0; a < 64; a++) {
    const t = a / 64 * Math.PI * 2;
    px(X + Math.round(15.5 + Math.cos(t) * 10), Y + Math.round(15.5 + Math.sin(t) * 10), '#2f6f6a');
  }
  for (const [x, y] of [[15, 3], [15, 28], [3, 15], [28, 15]]) rect(X + x, Y + y, 2, 2, '#58c9be');
  rect(X + 14, Y + 14, 4, 4, '#2f6f6a'); rect(X + 15, Y + 15, 2, 2, '#8ff7ff');
  glow(X, Y, X + 16, Y + 16, 14, '#2f6f6a', 0.25);
}
{ // болотная лужа
  const [X, Y] = floor(7, FLOOR_B);
  for (let y = -7; y <= 7; y++) {
    const half = Math.round(12 * Math.sqrt(1 - (y / 8) ** 2) + (y % 3 === 0 ? 1 : 0));
    rect(X + 16 - half, Y + 16 + y, half * 2, 1, Math.abs(y) === 7 ? '#1d3d42' : '#152b30');
  }
  rect(X + 9, Y + 12, 6, 1, '#2f6f6a'); rect(X + 18, Y + 19, 5, 1, '#2f6f6a');
  px(X + 12, Y + 11, '#58c9be'); px(X + 21, Y + 18, '#58c9be'); px(X + 15, Y + 21, '#58c9be');
}

// ---------- стены (ряд 3) ----------
function wallFace(n) {
  const [X, Y] = at(n);
  rect(X, Y, T, T, '#3a2f52');
  for (let by = 0; by < T; by += 8) {
    rect(X, Y + by, T, 1, '#2a2240');
    for (let bx = (by / 8) % 2 ? 8 : 0; bx < T; bx += 16) rect(X + bx, Y + by, 1, 8, '#2a2240');
  }
  rect(X, Y, T, 2, '#54477a');
  rect(X, Y + T - 3, T, 3, '#231c34');
  return [X, Y];
}
wallFace(16);
{ const [X, Y] = at(17); rect(X, Y, T, T, '#141019'); px(X + 9, Y + 21, '#1a1522'); px(X + 24, Y + 8, '#1a1522'); }
{ // треснувшая стена
  const [X, Y] = wallFace(18);
  rect(X + 17, Y + 9, 7, 6, '#2a2240');
  let x = 12, y = 2;
  for (let i = 0; i < 12; i++) { rect(X + x, Y + y, 1, 2, '#1c1629'); px(X + x + 1, Y + y, '#4a3e66'); x += [1, 0, 1, -1][i % 4]; y += 2; }
}
{ // факел с синим огнём душ
  const [X, Y] = wallFace(19);
  glow(X, Y, X + 16, Y + 11, 16, '#58c9be', 0.35);
  rect(X + 14, Y + 18, 4, 8, '#231c34'); rect(X + 12, Y + 16, 8, 3, '#4a3e66'); rect(X + 12, Y + 18, 8, 1, '#16121f');
  rect(X + 13, Y + 11, 6, 5, '#2f9f98');
  rect(X + 14, Y + 8, 4, 7, '#58c9be');
  rect(X + 15, Y + 5, 2, 9, '#8ff7ff');
  px(X + 15, Y + 3, '#58c9be'); px(X + 17, Y + 6, '#58c9be');
}
{ // стена в светящемся мхе
  const [X, Y] = wallFace(20);
  const drips = [[2, 6], [3, 9], [6, 4], [10, 12], [11, 7], [15, 3], [19, 10], [20, 14], [24, 5], [27, 11], [28, 7]];
  for (const [x, len] of drips) { rect(X + x, Y + 2, 1, len, '#2f6f6a'); px(X + x, Y + 2 + len, '#58c9be'); }
  rect(X, Y + 2, T, 2, '#2f6f6a');
}
{ // надгробие
  const [X, Y] = floor(21, FLOOR_A);
  rect(X + 7, Y + 26, 18, 3, '#16121f');
  rect(X + 9, Y + 9, 14, 18, '#4a4063');
  rect(X + 11, Y + 7, 10, 2, '#4a4063'); rect(X + 13, Y + 6, 6, 1, '#4a4063');
  rect(X + 9, Y + 9, 1, 18, '#5e5280'); rect(X + 11, Y + 7, 2, 2, '#5e5280'); rect(X + 13, Y + 6, 6, 1, '#5e5280');
  rect(X + 22, Y + 9, 1, 18, '#2c2540'); rect(X + 9, Y + 26, 14, 1, '#2c2540');
  rect(X + 15, Y + 11, 2, 10, '#2c2540'); rect(X + 12, Y + 14, 8, 2, '#2c2540');
  rect(X + 9, Y + 23, 3, 3, '#2f6f6a'); px(X + 10, Y + 22, '#58c9be');
}
{ // ящик
  const [X, Y] = floor(22, FLOOR_B);
  rect(X + 5, Y + 27, 23, 2, '#16121f');
  rect(X + 5, Y + 7, 22, 21, '#2a1f26');
  rect(X + 6, Y + 8, 20, 19, '#4d3b45');
  for (const y of [12, 17, 22]) rect(X + 6, Y + y, 20, 1, '#3a2b34');
  for (let i = 0; i < 19; i++) rect(X + 7 + i, Y + 26 - i, 2, 1, '#66505c');
  rect(X + 6, Y + 8, 20, 1, '#66505c');
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, PNG.sync.write(png));
console.log('Готово: art/tiles/tileset.png');
