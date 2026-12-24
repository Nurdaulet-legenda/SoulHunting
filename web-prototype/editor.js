'use strict';
// Редактор карт SOUL HUNTING: рисуешь комнату своими тайлами, сохраняешь в maps.js, игра берёт её оттуда.
// Адрес: editor.html?room=3 открывает комнату 3, &photo сразу показывает чистое фото карты.

const TM = window.TileMap, TILE = TM.TILE, COLS = TM.COLS, TS = TM.TS;
const params = new URLSearchParams(location.search);
const $ = id => document.getElementById(id);
const dpr = () => window.devicePixelRatio || 1;
const ZOOMS = [0.5, 1, 1.5, 2, 3, 4];

// ---------- Данные ----------
// maps.js есть, но MAPS не появился: в файле ошибка. Тогда сохранять нельзя, иначе пропадут карты
if (!window.MAPS && !window.MAPS_MISSING) window.MAPS_ERROR ||= 'файл не читается, в тексте ошибка';
const rooms = {}; // номер комнаты → комната (как в tilemap.js)
for (const [n, m] of Object.entries(window.MAPS || {})) rooms[n] = TM.fromMap(m);

const E = {
  n: Math.max(1, parseInt(params.get('room'), 10) || 1),
  tool: 'brush', lastTool: 'brush', tile: TS.auto.wallFace[0] ?? 0,
  zoom: 2, grid: true, solid: false, dirty: false,
  img: null, tileRows: 4,
  hover: null, drag: null, pan: null, shift: false,
  base: document.createElement('canvas'), baseDirty: true,
  fileHandle: null,
};
const hist = {}; // номер комнаты → { undo: [], redo: [] }
const room = () => rooms[E.n] || null;
const H = () => (hist[E.n] ||= { undo: [], redo: [] });

// ---------- Отмена ----------
function snap() {
  const r = room();
  return r && { w: r.w, h: r.h, tiles: r.tiles.slice(), player: [...r.player], portal: [...r.portal] };
}
function restore(s) {
  if (!s) delete rooms[E.n];
  else rooms[E.n] = TM.makeRoom(s.w, s.h, s.tiles.slice(), [...s.player], [...s.portal]);
}
const sameState = (s, r) => (!s && !r) || (!!s && !!r && s.w === r.w && s.h === r.h &&
  String(s.player) === String(r.player) && String(s.portal) === String(r.portal) && s.tiles.every((t, i) => t === r.tiles[i]));

function begin() {
  const h = H();
  h.undo.push(snap());
  if (h.undo.length > 300) h.undo.shift();
  h.redo = [];
}
function commit() {
  const u = H().undo;
  if (u.length && sameState(u[u.length - 1], room())) u.pop();
  else setDirty(true);
  changed();
}
function undo() {
  const h = H();
  if (!h.undo.length) return;
  h.redo.push(snap());
  restore(h.undo.pop());
  setDirty(true);
  changed(true);
}
function redo() {
  const h = H();
  if (!h.redo.length) return;
  h.undo.push(snap());
  restore(h.redo.pop());
  setDirty(true);
  changed(true);
}

function setDirty(v) {
  E.dirty = v;
  document.title = (v ? '• ' : '') + 'SOUL HUNTING: редактор карт';
}

// ---------- Правка карты ----------
function setTile(x, y, t) {
  const r = room();
  if (!r || x < 0 || y < 0 || x >= r.w || y >= r.h) return;
  const i = y * r.w + x;
  if (r.tiles[i] === t) return;
  r.tiles[i] = t;
  r.solid[i] = TM.isSolid(t) ? 1 : 0;
  E.baseDirty = true;
}
const tileAt = (x, y) => { const r = room(); return r.tiles[y * r.w + x]; };
const inside = c => { const r = room(); return r && c && c[0] >= 0 && c[1] >= 0 && c[0] < r.w && c[1] < r.h; };

function line(a, b, fn) { // все клетки от a до b, чтобы быстрая кисть не оставляла дыр
  let [x, y] = a;
  const [x1, y1] = b, dx = Math.abs(x1 - x), dy = -Math.abs(y1 - y), sx = x < x1 ? 1 : -1, sy = y < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    fn(x, y);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}

function floodFill(x, y, t) {
  const r = room(), from = tileAt(x, y);
  if (from === t) return;
  const stack = [[x, y]];
  while (stack.length) {
    const [cx, cy] = stack.pop();
    if (cx < 0 || cy < 0 || cx >= r.w || cy >= r.h || tileAt(cx, cy) !== from) continue;
    setTile(cx, cy, t);
    stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
  }
}

function rectCells(a, b, outline, fn) {
  const x0 = Math.min(a[0], b[0]), x1 = Math.max(a[0], b[0]), y0 = Math.min(a[1], b[1]), y1 = Math.max(a[1], b[1]);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++)
    if (!outline || x === x0 || x === x1 || y === y0 || y === y1) fn(x, y);
}

function createMap(random) {
  begin();
  rooms[E.n] = random ? TM.generate(E.n % 5 === 0) : TM.blank(20, 14);
  commit();
  fitZoom();
  status(random ? 'Взята случайная комната: поправь её как хочешь.' : 'Пустая комната со стенами по краям. Рисуй!');
}

function deleteMap() {
  if (!room() || !confirm(`Удалить карту комнаты ${E.n}? Игра будет строить эту комнату случайно.`)) return;
  begin();
  delete rooms[E.n];
  commit();
}

function resizeMap(w, h) {
  const r = room();
  w = Math.max(5, Math.min(100, w | 0)); h = Math.max(5, Math.min(100, h | 0));
  if (!r || (w === r.w && h === r.h)) return;
  begin();
  const tiles = new Int16Array(w * h).fill(TM.VOID);
  for (let y = 0; y < Math.min(h, r.h); y++) for (let x = 0; x < Math.min(w, r.w); x++) tiles[y * w + x] = r.tiles[y * r.w + x];
  const clampCell = c => [Math.min(c[0], w - 1), Math.min(c[1], h - 1)];
  rooms[E.n] = TM.makeRoom(w, h, tiles, clampCell(r.player), clampCell(r.portal));
  commit();
  status(w > r.w || h > r.h ? 'Новые клетки пустые: дорисуй пол и стены.' : '');
}

// ---------- Мышь на карте ----------
const mapCanvas = $('map'), mctx = mapCanvas.getContext('2d');
const view = $('view');

function cellFromEvent(e) {
  const b = mapCanvas.getBoundingClientRect();
  return [Math.floor((e.clientX - b.left) / (TILE * E.zoom)), Math.floor((e.clientY - b.top) / (TILE * E.zoom))];
}

function pickTile(c) {
  if (!inside(c)) return;
  selectTile(tileAt(c[0], c[1]));
}

mapCanvas.addEventListener('contextmenu', e => e.preventDefault());
mapCanvas.addEventListener('mousedown', e => {
  if (!room()) return;
  const c = cellFromEvent(e);
  if (e.button === 1) { // средняя кнопка: двигать карту
    e.preventDefault();
    E.pan = { x: e.clientX, y: e.clientY, sl: view.scrollLeft, st: view.scrollTop };
    return;
  }
  if (e.button === 2 || (e.button === 0 && e.altKey)) { pickTile(c); return; }
  if (e.button !== 0 || !inside(c)) return;
  const tool = E.tool;
  if (tool === 'pick') { pickTile(c); setTool(E.lastTool); return; }
  begin();
  E.drag = { tool, start: c, last: c };
  if (tool === 'brush') setTile(c[0], c[1], E.tile);
  else if (tool === 'fill') { floodFill(c[0], c[1], E.tile); E.drag = null; commit(); return; }
  else if (tool === 'player' || tool === 'portal') room()[tool] = c;
  requestDraw();
});

addEventListener('mousemove', e => {
  if (E.pan) {
    view.scrollLeft = E.pan.sl - (e.clientX - E.pan.x);
    view.scrollTop = E.pan.st - (e.clientY - E.pan.y);
    return;
  }
  if (!room()) return;
  const c = cellFromEvent(e), over = e.target === mapCanvas;
  E.hover = over && inside(c) ? c : null;
  E.shift = e.shiftKey;
  const d = E.drag;
  if (d && inside(c)) {
    if (d.tool === 'brush') line(d.last, c, (x, y) => setTile(x, y, E.tile));
    else if (d.tool === 'player' || d.tool === 'portal') room()[d.tool] = c;
    d.last = c;
  }
  showHoverInfo();
  requestDraw();
});

addEventListener('mouseup', e => {
  if (e.button === 1) E.pan = null;
  const d = E.drag;
  if (!d || e.button !== 0) return;
  if (d.tool === 'rect') rectCells(d.start, d.last, e.shiftKey, (x, y) => setTile(x, y, E.tile));
  E.drag = null;
  commit();
});

mapCanvas.addEventListener('mouseleave', () => { E.hover = null; showHoverInfo(); requestDraw(); });

view.addEventListener('wheel', e => {
  if (!e.ctrlKey) return;
  e.preventDefault();
  const i = ZOOMS.indexOf(E.zoom);
  setZoom(ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, i + (e.deltaY < 0 ? 1 : -1)))], e);
}, { passive: false });

// ---------- Масштаб ----------
function setZoom(z, e) {
  const r = room();
  if (!r || z === E.zoom) { E.zoom = z; layout(); return; }
  // точка под курсором остаётся на месте
  const b = mapCanvas.getBoundingClientRect();
  const vb = view.getBoundingClientRect();
  const cx = e ? e.clientX : vb.left + vb.width / 2, cy = e ? e.clientY : vb.top + vb.height / 2;
  const mx = (cx - b.left) / E.zoom, my = (cy - b.top) / E.zoom;
  E.zoom = z;
  layout();
  const nb = mapCanvas.getBoundingClientRect();
  view.scrollLeft += nb.left + mx * z - cx;
  view.scrollTop += nb.top + my * z - cy;
}
function fitZoom() {
  const r = room();
  if (!r) return;
  const vw = view.clientWidth - 32, vh = view.clientHeight - 32;
  E.zoom = [...ZOOMS].reverse().find(z => r.pw * z <= vw && r.ph * z <= vh) || 1;
  if (E.zoom < 1) E.zoom = 1;
  layout();
}
function layout() {
  const r = room();
  $('zoomLabel').textContent = `масштаб ×${E.zoom}`;
  if (!r) return;
  mapCanvas.style.width = r.pw * E.zoom + 'px';
  mapCanvas.style.height = r.ph * E.zoom + 'px';
  mapCanvas.width = Math.round(r.pw * E.zoom * dpr());
  mapCanvas.height = Math.round(r.ph * E.zoom * dpr());
  requestDraw();
}

// ---------- Отрисовка карты ----------
let drawQueued = false;
function requestDraw() {
  if (drawQueued) return;
  drawQueued = true;
  requestAnimationFrame(() => { drawQueued = false; draw(); });
}

function renderBase() {
  const r = room();
  if (E.base.width !== r.pw || E.base.height !== r.ph) { E.base.width = r.pw; E.base.height = r.ph; }
  TM.render(E.base.getContext('2d'), E.img, r);
  E.baseDirty = false;
}

function drawTile(g, t, x, y, s, alpha = 1) {
  g.globalAlpha = alpha;
  if (t < 0) {
    g.fillStyle = TM.VOID_COLOR; g.fillRect(x, y, s, s);
    g.strokeStyle = '#3b3552'; g.lineWidth = Math.max(1, s / 32);
    g.beginPath(); g.moveTo(x + s * 0.25, y + s * 0.25); g.lineTo(x + s * 0.75, y + s * 0.75);
    g.moveTo(x + s * 0.75, y + s * 0.25); g.lineTo(x + s * 0.25, y + s * 0.75); g.stroke();
  } else if (E.img) {
    const S = TS.size;
    g.drawImage(E.img, (t % COLS) * S, Math.floor(t / COLS) * S, S, S, x, y, s, s);
  }
  g.globalAlpha = 1;
}

function drawMarker(g, cell, s, color, letter) {
  const r = room(), cx = (cell[0] + 0.5) * s, cy = (cell[1] + 0.5) * s, rad = s * 0.34;
  g.fillStyle = 'rgba(7,6,11,0.65)';
  g.beginPath(); g.arc(cx, cy, rad + Math.max(2, s / 16), 0, Math.PI * 2); g.fill();
  g.fillStyle = color;
  g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#07060b';
  g.font = `bold ${Math.round(rad * 1.2)}px "Segoe UI", system-ui, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(letter, cx, cy + rad * 0.05);
  if (TM.solidAt(r, cell[0], cell[1])) { // стоит в стене: игра не сможет его тут поставить
    g.strokeStyle = '#ff4d6a'; g.lineWidth = Math.max(2, s / 12);
    g.beginPath(); g.arc(cx, cy, rad + s * 0.08, 0, Math.PI * 2); g.stroke();
  }
}

function draw() {
  const r = room();
  showRoomInfo();
  if (!r) return;
  if (E.baseDirty || !E.base.width) renderBase();
  const g = mctx, z = E.zoom * dpr(), s = TILE * z;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  g.drawImage(E.base, 0, 0, r.pw * z, r.ph * z);

  if (E.solid) {
    g.fillStyle = 'rgba(255,60,100,0.32)';
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) if (r.solid[y * r.w + x]) g.fillRect(x * s, y * s, s, s);
  }
  if (E.grid && s >= 12) {
    g.fillStyle = 'rgba(255,255,255,0.07)';
    const lw = Math.max(1, Math.round(dpr()));
    for (let x = 1; x < r.w; x++) g.fillRect(Math.round(x * s), 0, lw, r.ph * z);
    for (let y = 1; y < r.h; y++) g.fillRect(0, Math.round(y * s), r.pw * z, lw);
  }

  // что будет нарисовано
  const d = E.drag;
  if (d && d.tool === 'rect') rectCells(d.start, d.last, E.shift, (x, y) => drawTile(g, E.tile, x * s, y * s, s, 0.75));
  else if (E.hover && !d && (E.tool === 'brush' || E.tool === 'rect')) drawTile(g, E.tile, E.hover[0] * s, E.hover[1] * s, s, 0.6);

  drawMarker(g, r.portal, s, '#b48cff', 'П');
  drawMarker(g, r.player, s, '#8ff7ff', 'И');

  if (E.hover) {
    g.strokeStyle = '#8ff7ff'; g.lineWidth = Math.max(1, Math.round(dpr()));
    g.strokeRect(E.hover[0] * s + 0.5, E.hover[1] * s + 0.5, s - 1, s - 1);
  }
}

// ---------- Палитра ----------
const palCanvas = $('palette'), pctx = palCanvas.getContext('2d');
const PAL = { cell: 32, gap: 2, head: 22, heads: [] };
let palItems = [];

function buildPalette() {
  palItems = [];
  const floorRows = TS.floorRows, rows = E.tileRows;
  let y = 0;
  const heads = [];
  for (let row = 0; row < rows; row++) {
    if (row === 0) { heads.push({ y, text: 'Пол: ходить можно' }); y += PAL.head; }
    if (row === floorRows) { y += 6; heads.push({ y, text: 'Стены и препятствия: не пройти' }); y += PAL.head; }
    for (let col = 0; col < COLS; col++) palItems.push({ t: row * COLS + col, x: col * (PAL.cell + PAL.gap), y });
    y += PAL.cell + PAL.gap;
  }
  const w = COLS * (PAL.cell + PAL.gap) - PAL.gap, h = y - PAL.gap;
  palCanvas.style.width = w + 'px'; palCanvas.style.height = h + 'px';
  palCanvas.width = Math.round(w * dpr()); palCanvas.height = Math.round(h * dpr());
  PAL.heads = heads;
  drawPalette();
}

function drawPalette(hoverT) {
  const g = pctx, k = dpr(), c = PAL.cell;
  g.setTransform(k, 0, 0, k, 0, 0);
  g.clearRect(0, 0, palCanvas.width, palCanvas.height);
  g.imageSmoothingEnabled = false;
  g.font = '12px "Segoe UI", system-ui, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
  for (const h of PAL.heads) { g.fillStyle = '#a59fc0'; g.fillText(h.text, 0, h.y + PAL.head / 2 - 1); }
  for (const it of palItems) {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { // шахматка: видно прозрачные места
      g.fillStyle = (i + j) % 2 ? '#1b1727' : '#15121f';
      g.fillRect(it.x + i * 8, it.y + j * 8, 8, 8);
    }
    drawTile(g, it.t, it.x, it.y, c);
    if (it.t === hoverT) { g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1; g.strokeRect(it.x + 0.5, it.y + 0.5, c - 1, c - 1); }
    if (it.t === E.tile) { g.strokeStyle = '#8ff7ff'; g.lineWidth = 2; g.strokeRect(it.x + 1, it.y + 1, c - 2, c - 2); }
  }
}

function paletteItemAt(e) {
  const b = palCanvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
  return palItems.find(it => x >= it.x && x < it.x + PAL.cell && y >= it.y && y < it.y + PAL.cell);
}
palCanvas.addEventListener('mousemove', e => { const it = paletteItemAt(e); drawPalette(it && it.t); showTileInfo(it ? it.t : E.tile); });
palCanvas.addEventListener('mouseleave', () => { drawPalette(); showTileInfo(E.tile); });
palCanvas.addEventListener('click', e => { const it = paletteItemAt(e); if (it) selectTile(it.t); });

const tileKind = t => (t < 0 ? 'пустота, не пройти' : TM.isSolid(t) ? 'стена, не пройти' : 'пол');
function showTileInfo(t) { $('tileInfo').textContent = t < 0 ? 'Пустота: не пройти' : `Тайл ${t}: ${tileKind(t)}`; }

function selectTile(t) {
  E.tile = t;
  if (!['brush', 'rect', 'fill'].includes(E.tool)) setTool('brush');
  $('voidTile').classList.toggle('on', t < 0);
  drawPalette();
  showTileInfo(t);
  requestDraw();
}

// ---------- Панель ----------
function setTool(tool) {
  if (tool !== 'pick') E.lastTool = tool;
  E.tool = tool;
  document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === tool));
  requestDraw();
}

function showRoomInfo() {
  const r = room(), boss = E.n % 5 === 0;
  if (document.activeElement !== $('roomNo')) $('roomNo').value = E.n;
  $('roomInfo').textContent = r
    ? `Своя карта, ${r.w}×${r.h} клеток.${boss ? ' Комната босса.' : ''}`
    : `Своей карты нет: игра строит комнату случайно.${boss ? ' Это комната босса.' : ''}`;
  $('sizeBox').style.display = r ? '' : 'none';
  $('delMap').style.display = r ? '' : 'none';
  mapCanvas.style.display = r ? '' : 'none';
  $('empty').style.display = r ? 'none' : 'flex';
  $('emptyText').textContent = `У комнаты ${E.n} нет своей карты.`;
  if (r && document.activeElement !== $('mapW') && document.activeElement !== $('mapH')) {
    $('mapW').value = r.w; $('mapH').value = r.h;
  }
}

function showHoverInfo() {
  const c = E.hover;
  if (!c) { $('foot').textContent = room() ? 'Наведи на карту: тут будут номер клетки и тайла.' : ''; return; }
  const t = tileAt(c[0], c[1]);
  $('foot').textContent = `Клетка ${c[0]}, ${c[1]} · ${t < 0 ? 'пустота' : 'тайл ' + t} (${tileKind(t)})`;
}

function changed(roomSwitched) {
  E.baseDirty = true;
  if (roomSwitched) layout();
  else requestDraw();
  showRoomInfo();
}

function goRoom(n) {
  E.n = Math.max(1, n | 0);
  E.drag = null; E.hover = null;
  E.baseDirty = true;
  fitZoom();
  changed(true);
  showHoverInfo();
}

function status(text, kind = '', link) {
  const el = $('status');
  el.className = kind;
  el.textContent = text;
  if (link) {
    const a = document.createElement('a');
    a.href = link.href; a.target = 'soulhunting-game'; a.textContent = link.text;
    el.append(' ', a);
  }
  if (text) el.scrollIntoView({ block: 'nearest' }); // строка стоит под кнопками, её может срезать край окна
}

// ---------- Сохранение ----------
// Chrome и Edge пишут прямо в файл maps.js. Другие браузеры скачивают его в «Загрузки».
function idb() {
  return new Promise((res, rej) => {
    const q = indexedDB.open('soulhunting-editor', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('kv');
    q.onsuccess = () => res(q.result);
    q.onerror = () => rej(q.error);
  });
}
async function loadHandle() {
  try {
    const db = await idb();
    return await new Promise(res => {
      const q = db.transaction('kv').objectStore('kv').get('maps');
      q.onsuccess = () => res(q.result || null);
      q.onerror = () => res(null);
    });
  } catch { return null; }
}
async function storeHandle(h) {
  try { (await idb()).transaction('kv', 'readwrite').objectStore('kv').put(h, 'maps'); } catch { /* не страшно: спросим ещё раз */ }
}

function download(text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/javascript' }));
  a.download = 'maps.js';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function save() {
  if (window.MAPS_ERROR) {
    status(`В maps.js ошибка: ${window.MAPS_ERROR}. Исправь файл, иначе сохранение сотрёт старые карты.`, 'err');
    return false;
  }
  const text = TM.serialize(rooms);
  // Непроходимую комнату сохраняем только после повторного нажатия.
  const bad = Object.keys(rooms).map(n => [n, TM.problem(rooms[n])]).filter(([, why]) => why);
  if (bad.length && E.warned !== text) {
    E.warned = text;
    status(`${bad.map(([n, why]) => `Комната ${n}: ${why}`).join('. ')}. Поправь карту или нажми ещё раз, чтобы сохранить так.`, 'err');
    return false;
  }
  if (window.showSaveFilePicker) {
    try {
      let h = E.fileHandle || await loadHandle();
      if (h && (await h.queryPermission({ mode: 'readwrite' })) !== 'granted' &&
          (await h.requestPermission({ mode: 'readwrite' })) !== 'granted') h = null;
      if (!h) {
        h = await showSaveFilePicker({
          suggestedName: 'maps.js',
          types: [{ description: 'Карты комнат', accept: { 'text/javascript': ['.js'] } }],
        });
        storeHandle(h);
      }
      const out = await h.createWritable();
      await out.write(text);
      await out.close();
      E.fileHandle = h;
      setDirty(false);
      if (h.name === 'maps.js') status('Сохранено в maps.js', 'ok');
      else status(`Сохранено в ${h.name}, но игра читает только web-prototype/maps.js`, 'warn');
      return true;
    } catch (err) {
      if (err.name === 'AbortError') { status('Сохранение отменено'); return false; }
      console.warn(err);
    }
  }
  download(text);
  setDirty(false);
  status('maps.js скачан в «Загрузки». Перенеси его в папку web-prototype с заменой.', 'warn');
  return true;
}

async function play() {
  if (E.dirty && !(await save())) return;
  const href = `index.html?room=${E.n}`;
  const win = window.open(href, 'soulhunting-game');
  if (!win) status('Браузер не дал открыть вкладку.', 'warn', { href, text: 'Открыть игру' });
}

// ---------- Фото карты ----------
function showPhoto(clean) {
  const r = room();
  if (!r) { status('Сначала создай карту.', 'warn'); return; }
  if (E.baseDirty) renderBase();
  const pc = $('photoCanvas'), g = pc.getContext('2d');
  const fit = Math.min((innerWidth - 32) / r.pw, (innerHeight - 64) / r.ph);
  const z = fit >= 1 ? Math.floor(fit) : fit;
  pc.width = Math.round(r.pw * z * dpr()); pc.height = Math.round(r.ph * z * dpr());
  pc.style.width = r.pw * z + 'px'; pc.style.height = r.ph * z + 'px';
  g.imageSmoothingEnabled = false;
  g.drawImage(E.base, 0, 0, pc.width, pc.height);
  $('photoView').style.display = 'flex';
  const hint = $('photoHint');
  hint.style.display = clean ? 'none' : '';
  hint.style.opacity = 1;
  setTimeout(() => { hint.style.opacity = 0; }, 2500);
}
const hidePhoto = () => { $('photoView').style.display = 'none'; };
$('photoView').addEventListener('click', hidePhoto);

// ---------- Кнопки и клавиши ----------
document.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('click', () => setTool(b.dataset.tool)));
$('prev').onclick = () => goRoom(E.n - 1);
$('next').onclick = () => goRoom(E.n + 1);
$('roomNo').onchange = e => goRoom(parseInt(e.target.value, 10) || 1);
$('newBlank').onclick = () => createMap(false);
$('newRandom').onclick = () => createMap(true);
$('delMap').onclick = deleteMap;
$('applySize').onclick = () => resizeMap(parseInt($('mapW').value, 10), parseInt($('mapH').value, 10));
$('voidTile').onclick = () => selectTile(TM.VOID);
$('showGrid').onchange = e => { E.grid = e.target.checked; requestDraw(); };
$('showSolid').onchange = e => { E.solid = e.target.checked; requestDraw(); };
$('zoomIn').onclick = () => setZoom(ZOOMS[Math.min(ZOOMS.length - 1, ZOOMS.indexOf(E.zoom) + 1)]);
$('zoomOut').onclick = () => setZoom(ZOOMS[Math.max(0, ZOOMS.indexOf(E.zoom) - 1)]);
$('save').onclick = save;
$('play').onclick = play;
$('photo').onclick = () => showPhoto(false);

addEventListener('keydown', e => {
  if ($('photoView').style.display === 'flex') { if (e.code === 'Escape') hidePhoto(); return; }
  const ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && e.code === 'KeyS') { e.preventDefault(); save(); return; }
  if (e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') return;
  if (ctrl && e.code === 'KeyZ') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (ctrl && e.code === 'KeyY') { e.preventDefault(); redo(); return; }
  if (ctrl || e.altKey) return;
  const tools = { KeyB: 'brush', KeyR: 'rect', KeyF: 'fill', KeyI: 'pick', KeyP: 'player', KeyO: 'portal' };
  if (tools[e.code]) setTool(tools[e.code]);
  else if (e.code === 'KeyG') { $('showGrid').click(); }
  else if (e.code === 'KeyH') { $('showSolid').click(); }
  else if (e.code === 'Equal' || e.code === 'NumpadAdd') $('zoomIn').click();
  else if (e.code === 'Minus' || e.code === 'NumpadSubtract') $('zoomOut').click();
  else if (e.code === 'Escape' && E.drag) { restore(H().undo.pop()); E.drag = null; changed(); }
  if (e.key === 'Shift') { E.shift = true; requestDraw(); }
});
addEventListener('keyup', e => { if (e.key === 'Shift') { E.shift = false; requestDraw(); } });
addEventListener('beforeunload', e => { if (E.dirty) { e.preventDefault(); e.returnValue = ''; } });
addEventListener('resize', () => { buildPalette(); layout(); });

// ---------- Старт ----------
function start() {
  setTool('brush');
  buildPalette();
  selectTile(E.tile);
  goRoom(E.n);
  if (window.MAPS_ERROR) status(`В maps.js ошибка: ${window.MAPS_ERROR}. Сохранение выключено, чтобы не стереть карты.`, 'err');
  if (params.has('photo')) showPhoto(true);
}

const img = new Image();
img.onload = () => {
  E.img = img;
  E.tileRows = Math.max(1, Math.floor(img.height / TS.size));
  start();
};
img.onerror = () => {
  start();
  status(`Не загрузилась картинка с тайлами: ${TS.image}`, 'err');
};
img.src = TS.image;
