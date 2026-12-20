#!/usr/bin/env node
// Генератор спрайт-листов SOUL HUNTING.
//
// Читает frames.json, собирает SVG-кадры из svg/ в один лист
// (строка = анимация, столбец = кадр) и пишет:
//   art/sprites/<лист>.png   готовый лист для движков (нужен @resvg/resvg-js)
//   art/sprites/<лист>.json  координаты кадров и fps анимаций
//   art/previews/<лист>.sheet.svg  лист в SVG (для проверки)
//   art/previews/sheets.js   данные для preview.html
// PNG и JSON копируются в godot-prototype/assets и unity-prototype/Assets/Sprites.
//
// Запуск: npm install && npm run gen

const fs = require('fs');
const path = require('path');

const SOURCE = __dirname;
const ART = path.resolve(SOURCE, '..');
const REPO = path.resolve(ART, '..');
const SPRITES = path.join(ART, 'sprites');
const PREVIEWS = path.join(ART, 'previews');
const ENGINE_DIRS = [
  path.join(REPO, 'godot-prototype', 'assets'),
  path.join(REPO, 'unity-prototype', 'Assets', 'Sprites'),
];

let Resvg = null;
try {
  ({ Resvg } = require('@resvg/resvg-js'));
} catch {
  console.warn('! @resvg/resvg-js не установлен: PNG не будут созданы. Выполни `npm install`.');
}

const config = JSON.parse(fs.readFileSync(path.join(SOURCE, 'frames.json'), 'utf8'));
const [fw, fh] = config.frameSize;
const scale = config.scale ?? 1;

function readFrame(rel) {
  const file = path.join(SOURCE, 'svg', rel);
  if (!fs.existsSync(file)) throw new Error(`Нет кадра: svg/${rel}`);
  const src = fs.readFileSync(file, 'utf8');
  const m = src.match(/<svg\b([^>]*)>([\s\S]*)<\/svg>/i);
  if (!m) throw new Error(`Не похоже на SVG: svg/${rel}`);
  const viewBox = (m[1].match(/viewBox\s*=\s*"([^"]+)"/i) || [])[1] || `0 0 ${fw} ${fh}`;
  return { viewBox, body: m[2] };
}

fs.mkdirSync(SPRITES, { recursive: true });
fs.mkdirSync(PREVIEWS, { recursive: true });

const previewData = {};

for (const [sheetName, sheet] of Object.entries(config.sheets)) {
  const anims = Object.entries(sheet.animations);
  const cols = Math.max(...anims.map(([, a]) => a.frames.length));
  const rows = anims.length;
  const W = cols * fw;
  const H = rows * fh;

  const parts = [];
  const meta = { image: `${sheetName}.png`, frameSize: [fw * scale, fh * scale], animations: {} };

  anims.forEach(([animName, anim], row) => {
    meta.animations[animName] = {
      row,
      fps: anim.fps ?? 8,
      loop: anim.loop ?? true,
      frames: anim.frames.map((rel, col) => {
        const { viewBox, body } = readFrame(rel);
        const x = col * fw;
        const y = row * fh;
        parts.push(`<svg x="${x}" y="${y}" width="${fw}" height="${fh}" viewBox="${viewBox}">${body}</svg>`);
        return { x: x * scale, y: y * scale, w: fw * scale, h: fh * scale };
      }),
    };
  });

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">\n` +
    parts.join('\n') +
    '\n</svg>\n';
  fs.writeFileSync(path.join(PREVIEWS, `${sheetName}.sheet.svg`), svg);

  const outputs = [];
  let previewImage = `${sheetName}.sheet.svg`;

  if (Resvg) {
    const png = new Resvg(svg, { fitTo: { mode: 'zoom', value: scale } }).render().asPng();
    const pngPath = path.join(SPRITES, `${sheetName}.png`);
    fs.writeFileSync(pngPath, png);
    outputs.push(pngPath);
    previewImage = `../sprites/${sheetName}.png`;
  } else {
    meta.image = null;
  }

  const jsonPath = path.join(SPRITES, `${sheetName}.json`);
  fs.writeFileSync(jsonPath, JSON.stringify(meta, null, 2) + '\n');
  outputs.push(jsonPath);

  for (const dir of ENGINE_DIRS) {
    if (!fs.existsSync(dir)) continue;
    for (const file of outputs) fs.copyFileSync(file, path.join(dir, path.basename(file)));
  }

  previewData[sheetName] = { ...meta, image: previewImage };
  console.log(`✓ ${sheetName}: ${cols}×${rows} кадров, ${W * scale}×${H * scale} px`);
}

fs.writeFileSync(
  path.join(PREVIEWS, 'sheets.js'),
  `// Создано gen.js, не редактировать.\nwindow.SHEETS = ${JSON.stringify(previewData, null, 2)};\n`
);
console.log('Готово. Открой art/previews/preview.html');
