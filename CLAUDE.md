# Soul Hunting — Бета 0.4.1
Работай в beta/0.4.1. Начни с git status, git log и docs/SESSION_SUMMARY.md. Сверь фактический HEAD с origin. Береги чужие незавершённые изменения, main и все оригиналы в art/. Не сливай ветки. Отвечай на русском.

Основная реализация в web-prototype, запуск двойным щелчком index.html без сервера. Сохраняй редактор, его URL ?room=N и тестовый ?hero=fire_reaper&room=5&demo. Не меняй номера тайлов. Проверь обе роли и старые режимы в браузере, сделай и изучи снимки сцен. Ориентир графики в docs/ART_DIRECTION.md. Не перезаписывай авторские PNG или ZIP. Прежде чем расширять мир, пройди весь путь из меню до улучшения после похода.

Самостоятельно выбирай обратимые детали в рамках задания. Обновляй docs/PROGRESS.md, CHANGELOG, ROADMAP и передачу после этапов. Делай тематические коммиты, при поручении отправляй в рабочую ветку, проверяй удалённый SHA. Оставь 10–15% сессии на проверку и передачу.

Прочти docs/CLAUDE_CODE_PROMPT.md. Перед завершением обнови docs/CODEX_CONTINUE_PROMPT.md.

## Проект за минуту
Готическая 2D action RPG о затопленном королевстве, вид сверху, Canvas 2D без сборки и сервера. Путь игрока: меню → зал душ → ворота → болото из пяти комнат с тайником → награда → усиление в круге душ. Герои: Pixie (рисунок автора, главный), Мирон Медник и Ратмир (доступны сразу), Лунный странник (открывается победой). Болотный дух и Огненный жнец — монстры, управлять ими можно только по тестовой ссылке ?hero=. Ещё четыре монстра в таблице MOBS: Ночной ловец, Алый звонарь, Могильная моль, Корнеед. Стражи: Звонарь в комнате 3, Ирден в комнате 5. `godot-prototype` и `unity-prototype` — ранние опыты, их не развиваем.

Что уже сделано и что дальше: `docs/ROADMAP.md` (первый неотмеченный P1 — следующая задача), `docs/KNOWN_ISSUES.md`, `docs/PROGRESS.md`. Если документы расходятся с кодом или git, верь коду и поправь документ.

| Нужно изменить | Файл в web-prototype |
|---|---|
| Цикл, удары, враги, HUD, старый режим | game.js |
| Комнаты болота, волны, боссы, ядовитые круги | swamp.js |
| Звонарь, кольца звона, обход колонн | bell.js |
| Фрагменты, рывок, лечение, инвентарь | powers.js |
| Зал: точки, столкновения, меню усилений / ворота и награды | hall.js / portal.js |
| Стороны персонажей, взгляд, точка удара | facing.js |
| Герои Pixie / Лунный странник | pixie.js / moon.js |
| Герой Ратмир, четыре монстра и их атаки, предупреждения на полу | guardians.js |
| Заставка студии Datadir при запуске | intro.js, видео art/intro/datadir.mp4 |
| Меню и настройки / сохранение | menu.js / profile.js |
| Телефон: джойстик, кнопки, автоприцел | touch.js |
| Голоса и инструменты / запуск звуков, громкость / партитуры | synth.js / audio.js / music.js |
| Карты и редактор | maps.js, tilemap.js, editor.js |

Игра загружает листы 128×128 из `art/sprites128`. После правки оригинала в `art/sprites`: `node art/source/to-128.js`, затем `node web-prototype/build-sprites.js`. `sprites128` и `sprites.js` руками не править. Pixie собирает `art/source/pixie.js` из `pixie.gif`. Свои листы рисуют `art/source/moon.js` и `art/source/bell.js`, ракурсы Мирона `art/source/alchemist.js`, ракурсы остальных `art/source/turn.js` (пишет `turn.png` и `turn.json`; после изменения движений запусти снова), движения Ратмира и четырёх монстров `art/source/guardians.js` (их `sheet.png` в sprites128 — авторские из Guardians-128.zip, не менять). Новый скрипт подключи в index.html до game.js. Новому действию героя или врага добавь строку в CUES (audio.js) и рецепт `<персонаж>.<действие>` в synth.js.

## Проверка
Тесты независимы, запускай их одновременно. Нужны Node и Edge, личное сохранение игрока они не трогают. Адрес с любым параметром открывается без заставки, для меню бери ?nointro. PowerShell из корня, первая строка нужна один раз:

```powershell
npm.cmd install --prefix ./node_modules/unit-check playwright-core --no-audit --no-fund
$env:NODE_PATH=(Resolve-Path node_modules/unit-check/node_modules).Path
node web-prototype/tests/unit.cjs msedge 42            # меню, зал, поход, сохранение, редактор
node web-prototype/tests/unit.cjs msedge 31415 combat  # автопилот проходит пять комнат
node web-prototype/tests/bell.cjs msedge <папка>       # Звонарь, снимки сохраняет в папку
node web-prototype/tests/hall.cjs msedge <папка>       # лобби: зал и сад, камера, столкновения, точки, покупки, ворота
node web-prototype/tests/turn.cjs msedge <папка>       # Мирон: восемь сторон, струя по прицелу
node web-prototype/tests/facing.cjs msedge <папка>     # все персонажи: восемь сторон, удары по взгляду, альбом снимков
node web-prototype/tests/pixie.cjs msedge <папка>      # Pixie: приёмы, кадры, старые сохранения, походы автопилота
node web-prototype/tests/guardians.cjs msedge <папка>  # Ратмир и четыре монстра: удары, зал, старый режим, походы автопилота
node web-prototype/tests/touch.cjs msedge <папка>      # телефон: касания, джойстик, автоприцел, кнопки, поворот
node web-prototype/tests/intro.cjs msedge <папка>      # заставка: до конца, пропуск, сломанное видео, путь приложений
node web-prototype/tests/audio.cjs msedge <папка>      # звук: кадры ударов, голоса, музыка сцен; пишет .wav для прослушивания
```

## Приложение для Android
`powershell -ExecutionPolicy Bypass -File android/build.ps1` собирает `dist/Soul Hunting.apk`. Инструменты лежат в %LOCALAPPDATA%\SoulHuntingAndroidTools, ключ подписи в %USERPROFILE%\.soul-hunting. Ключ не удалять и не класть в git: без него обновление не встанет поверх старой версии. Номер версии задан в build.ps1. Новые подсказки клавиш пиши через `keyTag` или `touch.on`, движение бери из `moveAxes()`.

## Приложение для Windows
Игроки получают один файл `dist/Soul Hunting.exe`. Игра встроена внутрь, поэтому после правок игры или рисунков пересобери его: `powershell -ExecutionPolicy Bypass -File windows/build.ps1`. Перед сборкой закрой игру. `dist` не хранится в git. Адаптер окна в `windows/Program.cs`, самопроверка в `windows/SmokeTest.cs`.
