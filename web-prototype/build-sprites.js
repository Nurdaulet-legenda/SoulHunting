#!/usr/bin/env node
// Собирает web-prototype/sprites.js из art/sprites/<персонаж>/sheet.json.
// Браузер не может читать JSON с диска (file://), поэтому разметка кладётся в JS-файл.
// Запускай после того, как обновил sheet.json:  node web-prototype/build-sprites.js
// Картинки (sheet.png, *_wide.png) игра берёт прямо из art/sprites, их копировать не нужно.

const fs = require('fs');
const path = require('path');

const SPRITES_DIR = path.resolve(__dirname, '..', 'art', 'sprites');
const out = {};

for (const name of fs.readdirSync(SPRITES_DIR)) {
  const dir = path.join(SPRITES_DIR, name);
  const json = path.join(dir, 'sheet.json');
  if (!fs.statSync(dir).isDirectory() || !fs.existsSync(json)) continue;
  const data = JSON.parse(fs.readFileSync(json, 'utf8').replace(/^\uFEFF/, ''));
  // extra.json: дополнительные анимации из своих картинок (например, отдельный огненный шар)
  const extra = path.join(dir, 'extra.json');
  if (fs.existsSync(extra)) {
    Object.assign(data.animations, JSON.parse(fs.readFileSync(extra, 'utf8').replace(/^\uFEFF/, '')).animations);
  }
  out[name] = { base: `../art/sprites/${name}/`, sheet: `../art/sprites/${name}/sheet.png`, ...data };
  console.log(`✓ ${name}: ${Object.keys(data.animations).length} анимаций`);
}

fs.writeFileSync(
  path.join(__dirname, 'sprites.js'),
  '// Создано build-sprites.js из art/sprites/*/sheet.json. Не редактировать вручную.\n' +
    `window.SPRITES = ${JSON.stringify(out, null, 2)};\n`
);
console.log('Готово: web-prototype/sprites.js');
