'use strict';
// Общий код карты для игры (game.js) и редактора (editor.js): какие тайлы непроходимые,
// как нарисовать комнату тайлами, как построить случайную комнату, как записать maps.js.
// Настройки тайлов лежат в tiles.js, карты комнат в maps.js.

(function () {
  const TILE = 32;      // клетка в игре, px
  const COLS = 8;       // ширина картинки с тайлами, в тайлах
  const VOID = -1;      // пустота: за краем карты, сквозь неё не пройти
  const VOID_COLOR = '#07060b';

  const cfg = window.TILESET || {};
  const TS = {
    image: cfg.image || '../art/tiles/tileset.png',
    size: cfg.size || 32,
    floorRows: cfg.floorRows ?? 2,
    shadow: cfg.shadow ?? true,
    auto: Object.assign({
      floor: [0, 1], floorRare: [2, 3, 4, 5],
      wallFace: [16], wallFaceRare: [18, 19, 20], wallTop: [17], rare: 0.12,
    }, cfg.auto),
  };

  const isSolid = t => t < 0 || t >= TS.floorRows * COLS;
  const randInt = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];

  // Комната: w × h клеток, в каждой номер тайла. player и portal — клетки [x, y].
  function makeRoom(w, h, tiles, player, portal) {
    const room = { w, h, tiles, pw: w * TILE, ph: h * TILE, solid: new Uint8Array(w * h) };
    room.player = player || [Math.floor(w / 2), Math.min(h - 2, Math.floor(h / 2) + 1)];
    room.portal = portal || [Math.floor(w / 2), Math.min(h - 2, 3)];
    refresh(room);
    return room;
  }
  function refresh(room) {
    for (let i = 0; i < room.tiles.length; i++) room.solid[i] = isSolid(room.tiles[i]) ? 1 : 0;
  }
  const solidAt = (room, x, y) => x < 0 || y < 0 || x >= room.w || y >= room.h || room.solid[y * room.w + x] === 1;

  // Карта из maps.js → комната
  function fromMap(m) {
    const rows = m.tiles || [];
    const h = rows.length, w = Math.max(1, ...rows.map(r => r.length));
    const tiles = new Int16Array(w * h).fill(VOID);
    rows.forEach((row, y) => row.forEach((t, x) => { tiles[y * w + x] = t; }));
    return makeRoom(w, h, tiles, m.player, m.portal);
  }

  // Раскладка (0 — пол, 1 — стена) → тайлы: спереди стены кирпич, сверху тёмный верх.
  // plain: без разнообразия, по одному тайлу на пол, стену и верх (удобно заливать)
  function skin(layout, w, h, rnd, plain) {
    const a = TS.auto, tiles = new Int16Array(w * h);
    const choose = (main, rare) => (plain ? main[0] : rare && rare.length && rnd() < a.rare ? pick(rnd, rare) : pick(rnd, main));
    const wall = (x, y) => x < 0 || y < 0 || x >= w || y >= h || layout[y * w + x] !== 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      tiles[y * w + x] = !wall(x, y) ? choose(a.floor, a.floorRare)
        : !wall(x, y + 1) ? choose(a.wallFace, a.wallFaceRare)
        : choose(a.wallTop);
    }
    return tiles;
  }

  // Стены по краям: сверху два ряда (верх и кирпич), по бокам и снизу по одному
  function borderLayout(w, h) {
    const layout = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
      if (y <= 1 || y === h - 1 || x === 0 || x === w - 1) layout[y * w + x] = 1;
    return layout;
  }

  // Пустая комната со стенами по краям, пол из одного тайла
  function blank(w, h) {
    return makeRoom(w, h, skin(borderLayout(w, h), w, h, Math.random, true));
  }

  // Случайная комната: стены по краям и несколько колонн, центр свободен
  function generate(boss, rnd = Math.random) {
    const w = boss ? 26 : randInt(rnd, 18, 24), h = boss ? 17 : randInt(rnd, 13, 16);
    const layout = borderLayout(w, h);
    const fill = (px, py, pw, ph) => {
      for (let y = py; y < py + ph; y++) for (let x = px; x < px + pw; x++) layout[y * w + x] = 1;
    };
    if (boss) {
      fill(5, 5, 2, 2); fill(w - 7, 5, 2, 2); fill(5, h - 6, 2, 2); fill(w - 7, h - 6, 2, 2);
    } else {
      const count = randInt(rnd, 2, 5);
      for (let i = 0; i < count; i++) {
        const pw = randInt(rnd, 1, 2), ph = randInt(rnd, 1, 2);
        const px = randInt(rnd, 3, w - 4 - pw), py = randInt(rnd, 4, h - 4 - ph);
        if (Math.abs(px + pw / 2 - w / 2) < 4 && Math.abs(py + ph / 2 - h / 2) < 4) continue;
        fill(px, py, pw, ph);
      }
    }
    return makeRoom(w, h, skin(layout, w, h, rnd));
  }

  // Рисует комнату тайлами в контекст g (1 клетка = 32 px)
  function render(g, img, room) {
    const S = TS.size, { w, h, tiles } = room;
    g.imageSmoothingEnabled = false;
    g.fillStyle = VOID_COLOR;
    g.fillRect(0, 0, w * TILE, h * TILE);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const t = tiles[y * w + x];
      if (t < 0 || !img) continue;
      g.drawImage(img, (t % COLS) * S, Math.floor(t / COLS) * S, S, S, x * TILE, y * TILE, TILE, TILE);
    }
    if (!TS.shadow) return;
    g.fillStyle = 'rgba(0,0,0,0.35)';
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
      if (!solidAt(room, x, y) && solidAt(room, x, y - 1)) g.fillRect(x * TILE, y * TILE, TILE, 8);
  }

  // Клетки пола, до которых можно дойти от точки игрока
  function reachable(room) {
    const { w, h } = room, seen = new Uint8Array(w * h), out = [];
    let start = room.player[1] * w + room.player[0];
    if (solidAt(room, room.player[0], room.player[1])) {
      start = room.solid.indexOf(0);
      if (start < 0) return out;
    }
    const queue = [start];
    seen[start] = 1;
    while (queue.length) {
      const i = queue.pop(), x = i % w, y = (i - x) / w;
      out.push([x, y]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, j = ny * w + nx;
        if (!solidAt(room, nx, ny) && !seen[j]) { seen[j] = 1; queue.push(j); }
      }
    }
    return out;
  }

  // Можно ли пройти комнату: пустая строка или описание ошибки
  function problem(room) {
    const [px, py] = room.player, [gx, gy] = room.portal;
    if (solidAt(room, px, py)) return 'игрок стоит в стене';
    if (solidAt(room, gx, gy)) return 'портал стоит в стене';
    if (!reachable(room).some(([x, y]) => x === gx && y === gy)) return 'до портала не дойти';
    return '';
  }

  // Комнаты { номер: комната } → текст файла maps.js
  function serialize(rooms) {
    const nums = Object.keys(rooms).map(Number).filter(n => n > 0).sort((a, b) => a - b);
    let s = '// Карты комнат. Этот файл сохраняет редактор: web-prototype/editor.html\n' +
      '// Ключ — номер комнаты. Комнаты без карты игра строит сама, случайно. Каждая 5-я комната — босс.\n' +
      '// tiles: номера тайлов из art/tiles/tileset.png (ряд × 8 + столбец), −1 — пустота.\n' +
      '// player — где появляется игрок, portal — где откроется портал: [столбец, ряд], счёт с нуля.\n' +
      'window.MAPS = {\n';
    for (const n of nums) {
      const r = rooms[n];
      s += `  ${n}: {\n    player: [${r.player.join(', ')}],\n    portal: [${r.portal.join(', ')}],\n    tiles: [\n`;
      for (let y = 0; y < r.h; y++) {
        const row = Array.from(r.tiles.subarray(y * r.w, (y + 1) * r.w), t => String(t).padStart(2));
        s += `      [${row.join(',')}],\n`;
      }
      s += '    ],\n  },\n';
    }
    return s + '};\n';
  }

  window.TileMap = {
    TILE, COLS, VOID, VOID_COLOR, TS,
    isSolid, solidAt, makeRoom, refresh, fromMap, blank, generate, render, reachable, problem, serialize,
  };
})();
