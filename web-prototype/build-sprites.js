#!/usr/bin/env node
// Собирает web-prototype/sprites.js из art/sprites128/<персонаж>/sheet.json.
// Браузер не может читать JSON с диска (file://), поэтому разметка кладётся в JS-файл.
// Листы 128×128 готовит art/source/to-128.js из оригиналов в art/sprites. После правки оригинала:
//   node art/source/to-128.js && node web-prototype/build-sprites.js
// Картинки (sheet.png, *_wide.png) игра берёт прямо из art/sprites128, их копировать не нужно.

const fs = require('fs');
const path = require('path');

const SPRITES_DIR = path.resolve(__dirname, '..', 'art', 'sprites128');
const out = {};

for (const name of fs.readdirSync(SPRITES_DIR)) {
  const dir = path.join(SPRITES_DIR, name);
  const json = path.join(dir, 'sheet.json');
  if (!fs.statSync(dir).isDirectory() || !fs.existsSync(json)) continue;
  const data = JSON.parse(fs.readFileSync(json, 'utf8').replace(/^\uFEFF/, ''));
  // extra.json: дополнительные анимации из своих картинок (например, отдельный огненный шар)
  // turn.json: виды спереди, сзади и вполоборота, их рисует art/source/turn.js
  for (const file of ['extra.json', 'turn.json'].map(f => path.join(dir, f))) {
    if (fs.existsSync(file)) Object.assign(data.animations, JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')).animations);
  }
  out[name] = { base: `../art/sprites128/${name}/`, sheet: `../art/sprites128/${name}/sheet.png`, ...data };
  console.log(`✓ ${name}: ${Object.keys(data.animations).length} анимаций`);
}

fs.writeFileSync(
  path.join(__dirname, 'sprites.js'),
  '// Создано build-sprites.js из art/sprites128/*/sheet.json. Не редактировать вручную.\n' +
    // Числа одного списка держим в одной строке, иначе файл разрастается в разы
    `window.SPRITES = ${JSON.stringify(out, null, 1).replace(/\[[\d\s,.-]+\]/g, list => list.replace(/\s+/g, ''))};\n`
);
console.log('Готово: web-prototype/sprites.js');
