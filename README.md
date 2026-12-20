# SOUL HUNTING

Игра про охоту за душами. В репозитории два прототипа (Godot и Unity) и общий конвейер для рисунков.

## Что где лежит

| Папка | Что внутри |
|---|---|
| `docs/` | Документы, не код: промпт для Claude (`PROMPT_SOUL_HUNTING.md`) и гейм-дизайн (`game-design.md`) |
| `art/sketches/` | Наброски: фото рисунков с бумаги |
| `art/source/` | Исходники генератора спрайтов: `gen.js`, `frames.json`, кадры в `svg/` |
| `art/sprites/` | Готовые спрайт-листы PNG и их разметка JSON. Их создаёт `gen.js`, руками не правим |
| `art/previews/` | Превью для проверки: `preview.html` показывает анимации |
| `godot-prototype/` | Прототип на Godot 4 (C#): сцены `Room`, `Player`, `Bullet` |
| `unity-prototype/` | Прототип на Unity (C#): скрипты `PlayerController`, `Bullet` |

## Рисунки: от SVG до движка

1. Нарисуй кадр в SVG (32×32) и положи в `art/source/svg/<персонаж>/`.
2. Пропиши кадр в `art/source/frames.json`.
3. Собери листы:
   ```sh
   cd art/source
   npm install      # один раз: ставит @resvg/resvg-js для экспорта в PNG
   npm run gen
   ```
4. Генератор кладёт PNG и JSON в `art/sprites/` и копирует их в `godot-prototype/assets/` и `unity-prototype/Assets/Sprites/`.
5. Открой `art/previews/preview.html` в браузере и проверь анимации.

## Godot-прототип

Нужен **Godot 4.3+ .NET** (версия с C#) и .NET SDK 8.

1. В Godot: Import → `godot-prototype/project.godot`.
2. Нажми Build (молоток), затем Run. Стартовая сцена: `scenes/Room.tscn`.

Управление: WASD или стрелки для движения, ЛКМ или пробел для стрельбы в сторону курсора.
Действия ввода регистрируются в коде (`Player.cs`), поэтому в Project Settings → Input Map их нет.

## Unity-прототип

Здесь лежат только `Assets/`: остальные файлы проекта Unity создаёт сам.

1. Unity Hub → New project → шаблон **2D** → папка `unity-prototype` (или создай проект рядом и перенеси туда `Assets/`).
2. Создай сцену `Assets/Scenes/Room.unity`:
   - **Player**: Sprite Renderer, Rigidbody2D, CircleCollider2D, `PlayerController`.
   - **Bullet** (префаб): Sprite Renderer, Rigidbody2D, CircleCollider2D, `Bullet`. Перетащи префаб в поле `Bullet Prefab` у игрока.
   - **Стены**: объекты с BoxCollider2D.
3. Работает и со старым Input Manager, и с новым Input System.
