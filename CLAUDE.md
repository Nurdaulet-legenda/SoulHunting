# Soul Hunting — Unit 1.00.2 Codex
Работай в prototype/Unit-1.00.2-Codex. Начни с git status, git log и docs/SESSION_SUMMARY.md. Сверь фактический HEAD с origin. Береги чужие незавершённые изменения, main и все оригиналы в art/. Не сливай ветки. Отвечай на русском.

Основная реализация в web-prototype, запуск двойным щелчком index.html без сервера. Сохраняй редактор, его URL ?room=N и тестовый ?hero=fire_reaper&room=5&demo. Не меняй номера тайлов. Проверь обе роли и старые режимы в браузере, сделай и изучи снимки сцен. Ориентир графики в docs/ART_DIRECTION.md. Не перезаписывай авторские PNG или ZIP. Прежде чем расширять мир, пройди весь путь из меню до улучшения после похода.

Самостоятельно выбирай обратимые детали в рамках задания. Обновляй docs/PROGRESS.md, CHANGELOG, ROADMAP и передачу после этапов. Делай тематические коммиты, при поручении отправляй в рабочую ветку, проверяй удалённый SHA. Оставь 10–15% сессии на проверку и передачу.

Прочти docs/CLAUDE_CODE_PROMPT.md. Перед завершением обнови docs/CODEX_CONTINUE_PROMPT.md.

## Проект за минуту
Готическая 2D action RPG о затопленном королевстве, вид сверху, Canvas 2D без сборки и сервера. Путь игрока: меню → зал душ → ворота → болото из пяти комнат с тайником → награда → усиление в круге душ. Герои: Болотный дух, Огненный жнец (рисунки автора), Лунный странник (открывается победой). Стражи: Звонарь в комнате 3, Ирден в комнате 5. `godot-prototype` и `unity-prototype` — ранние опыты, их не развиваем.

Что уже сделано и что дальше: `docs/ROADMAP.md` (первый неотмеченный P1 — следующая задача), `docs/KNOWN_ISSUES.md`, `docs/PROGRESS.md`. Если документы расходятся с кодом или git, верь коду и поправь документ.

| Нужно изменить | Файл в web-prototype |
|---|---|
| Цикл, удары, враги, HUD, старый режим | game.js |
| Комнаты болота, волны, боссы, ядовитые круги | swamp.js |
| Звонарь, кольца звона, обход колонн | bell.js |
| Фрагменты, рывок, лечение, инвентарь | powers.js |
| Зал: точки, столкновения, меню усилений / ворота и награды | hall.js / portal.js |
| Меню и настройки / сохранение | menu.js / profile.js |
| Карты и редактор | maps.js, tilemap.js, editor.js |

`sprites.js` создаётся командой `node web-prototype/build-sprites.js`, руками не править. Свои листы рисуют `art/source/moon.js` и `art/source/bell.js`. Новый скрипт подключи в index.html до game.js.

## Проверка
Тесты независимы, запускай их одновременно. Нужны Node и Edge, личное сохранение игрока они не трогают. PowerShell из корня, первая строка нужна один раз:

```powershell
npm.cmd install --prefix ./node_modules/unit-check playwright-core --no-audit --no-fund
$env:NODE_PATH=(Resolve-Path node_modules/unit-check/node_modules).Path
node web-prototype/tests/unit.cjs msedge 42            # меню, зал, поход, сохранение, редактор
node web-prototype/tests/unit.cjs msedge 31415 combat  # автопилот проходит пять комнат
node web-prototype/tests/bell.cjs msedge <папка>       # Звонарь, снимки сохраняет в папку
node web-prototype/tests/hall.cjs msedge <папка>       # зал: столкновения, точки, покупки, ворота
```

## Приложение для Windows
Игроки получают один файл `dist/Soul Hunting.exe`. Игра встроена внутрь, поэтому после правок игры или рисунков пересобери его: `powershell -ExecutionPolicy Bypass -File windows/build.ps1`. Перед сборкой закрой игру. `dist` не хранится в git. Адаптер окна в `windows/Program.cs`, самопроверка в `windows/SmokeTest.cs`.
