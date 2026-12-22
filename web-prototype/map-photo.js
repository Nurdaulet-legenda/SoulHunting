#!/usr/bin/env node
// Фото карты: собирает PNG комнаты из maps.js и art/tiles/tileset.png, так же как её рисует игра.
//   node web-prototype/map-photo.js          все нарисованные комнаты
//   node web-prototype/map-photo.js 3        только комната 3
//   node web-prototype/map-photo.js 3 --x1   в натуральную величину (по умолчанию ×2)
// Картинки ложатся в art/previews/map_room<N>.png. Нужен pngjs: cd art/source && npm install

const fs = require('fs');
const path = require('path');

let PNG;
try {
  ({ PNG } = require(path.resolve(__dirname, '..', 'art', 'source', 'node_modules', 'pngjs')));
} catch {
  console.error('Нет pngjs. Один раз выполни: cd art/source && npm install');
  process.exit(1);
}

// tiles.js, tilemap.js и maps.js написаны для браузера: даём им window
global.window = global;
for (const f of ['tiles.js', 'tilemap.js']) require(path.join(__dirname, f));
const mapsFile = path.join(__dirname, 'maps.js');
if (fs.existsSync(mapsFile)) new Function('window', fs.readFileSync(mapsFile, 'utf8'))(global);
const TM = window.TileMap, MAPS = window.MAPS || {};

const args = process.argv.slice(2);
const scale = args.includes('--x1') ? 1 : 2;
const only = args.find(a => /^\d+$/.test(a));
const nums = only ? [only] : Object.keys(MAPS);
if (!nums.length) { console.log('В maps.js нет нарисованных комнат.'); process.exit(0); }

const tileset = PNG.sync.read(fs.readFileSync(path.resolve(__dirname, TM.TS.image)));

// Маленький «холст» с тем, что нужно TileMap.render: fillRect и drawImage без сглаживания
function canvas(W, H) {
  const data = Buffer.alloc(W * H * 4);
  let fill = [0, 0, 0, 1];
  const parse = c => {
    if (c[0] === '#') return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)).concat(1);
    const p = c.match(/\(([^)]+)\)/)[1].split(',').map(Number);
    return [p[0], p[1], p[2], p[3] ?? 1];
  };
  const blend = (i, r, g, b, a) => {
    data[i] = r * a + data[i] * (1 - a);
    data[i + 1] = g * a + data[i + 1] * (1 - a);
    data[i + 2] = b * a + data[i + 2] * (1 - a);
    data[i + 3] = 255;
  };
  return {
    data, width: W, height: H, imageSmoothingEnabled: false,
    set fillStyle(c) { fill = parse(c); },
    fillRect(x, y, w, h) {
      for (let j = Math.max(0, y); j < Math.min(H, y + h); j++)
        for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) blend((j * W + i) * 4, ...fill);
    },
    drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh) {
      for (let j = 0; j < dh; j++) for (let i = 0; i < dw; i++) {
        const ix = sx + Math.floor(i * sw / dw), iy = sy + Math.floor(j * sh / dh);
        if (ix < 0 || iy < 0 || ix >= img.width || iy >= img.height) continue;
        const s = (iy * img.width + ix) * 4, x = dx + i, y = dy + j;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        blend((y * W + x) * 4, img.data[s], img.data[s + 1], img.data[s + 2], img.data[s + 3] / 255);
      }
    },
  };
}

const outDir = path.resolve(__dirname, '..', 'art', 'previews');
fs.mkdirSync(outDir, { recursive: true });
for (const n of nums) {
  if (!MAPS[n]) { console.log(`У комнаты ${n} нет своей карты.`); continue; }
  const room = TM.fromMap(MAPS[n]);
  const c = canvas(room.pw, room.ph);
  TM.render(c, tileset, room);
  const out = new PNG({ width: room.pw * scale, height: room.ph * scale });
  for (let y = 0; y < out.height; y++) for (let x = 0; x < out.width; x++) {
    const s = (Math.floor(y / scale) * room.pw + Math.floor(x / scale)) * 4, d = (y * out.width + x) * 4;
    c.data.copy(out.data, d, s, s + 4);
  }
  const file = path.join(outDir, `map_room${n}.png`);
  fs.writeFileSync(file, PNG.sync.write(out));
  console.log(`✓ комната ${n}: ${path.relative(path.resolve(__dirname, '..'), file)} (${out.width}×${out.height})`);
}
