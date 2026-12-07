# SudokuLab — Android

**Version:** 6.5.20

SudokuLab is an offline Sudoku app for Android. The Android shell is written in Kotlin and hosts a bundled HTML/CSS/JavaScript puzzle engine inside a local WebView. No account or network connection is required to generate and solve puzzles.

## Features

- Home screen with Continue, New Puzzle, Custom Puzzles, Statistics, and Settings. The full-screen New Puzzle hub holds 12 modes, combo construction, difficulty, saved-game resume, and seed code import/export. The game screen keeps only solving tools. Android Back closes the topmost screen or returns to Home.
- Page-wide WebView zoom is disabled; two-finger pinch and one-finger pan act only on the Sudoku board (1× to 2.4×, with a reset button). The game timer pauses in Home and other non-game screens. Short screen-enter animations respect reduced-motion preferences.
- Complete, filterable history of finished puzzles (up to 5,000 saved wins), including timestamps, mode, difficulty, time, hints, mistakes, custom titles and shareable seed where available. Prior statistics remain readable.
- SVG settings icons, including dark/light/sepia themes, without emoji glyphs or an external icon font.
- 12 basic variants: classic, diagonal X, anti-knight, anti-king, hyper, non-consecutive, killer, 6×6, 4×4, septoku, disjoint groups, even/odd.
- **Free one- or two-rule constructor:** pick the board geometry independently (9×9, 6×6, 4×4 or 37-cell hexagonal septoku), then pick one or two compatible additional rules. Killer sums and parity markings now work within combinations, including **septoku + killer + even/odd**.
- 42 verified valid pairs plus 20 available single rules across the four geometries, see [`docs/COMBO_VERIFICATION.md`](docs/COMBO_VERIFICATION.md). Incompatible/undefined pairs are rejected explicitly. `hyper + nonconsecutive` on 9×9 remains disabled because its feasibility is not established.
- Six difficulty settings. Uniqueness is checked during puzzle generation. Apart from selected benchmark classic puzzles, difficulty is an estimate based on clues and basic logical techniques rather than a guarantee of advanced-technique requirements.
- Step-by-step hints, pencil notes, candidate removal, highlighting and an optional solution-based error indicator.
- Up to three **beacons** (snapshots) per game, undo/redo, timer, customization, statistics and a victory screen.
- Custom puzzle editor with names, reopen/edit, local library and JSON export/import; custom rule combinations can include cages and parity marks on square and hexagonal boards.
- Reproducible seed codes (`SL1`–`SL5`). Share them **as plain text via the Android clipboard** or **as a standalone `.txt` file** (system document picker), and import using either method. Seed files reproduce the puzzle only, not user progress. Earlier codes remain backward compatible; `SL4` records geometry for two-rule combos, and `SL5` stores single-rule combos.

## Build

Requirements: Android Studio with Android SDK Platform 36 and a JDK 17-compatible Gradle runtime. The CI workflow uses Gradle 8.13.

1. Open the **SudokuLabAndroid** directory as an Android Studio project.
2. Install SDK Platform 36 and Build Tools 35.0.0, sync Gradle.
3. Connect an Android phone with USB debugging enabled and run the `app` configuration.

CLI debug APK build (with system Gradle 8.13 or a locally generated wrapper):

```sh
gradle :app:assembleDebug
```

APK output: `app/build/outputs/apk/debug/app-debug.apk`.

The archive contains the Gradle wrapper configuration but may not contain the executable wrapper JAR/scripts; use Android Studio's built-in Gradle integration or generate a compatible wrapper locally. Do not commit `local.properties`, keystores or credentials.

## Repository structure

```text
SudokuLabAndroid/
├── app/src/main/assets/index.html       # App UI and puzzle engine
├── app/src/main/java/org/sudokulab/app/  # Kotlin WebView host
├── app/src/main/AndroidManifest.xml
├── app/build.gradle.kts
├── .github/workflows/android.yml          # debug APK CI
├── .github/workflows/release.yml          # tagged pre-releases
├── tests/combo-matrix.cjs                 # Two-rule regression checks
├── tests/combo-single.cjs                 # One-rule regression checks
├── tests/seed-exchange.cjs                # Seed format + clipboard/file hooks
├── docs/COMBO_VERIFICATION.md
└── RELEASE_NOTES.md
```

## Testing

```sh
node tests/combo-matrix.cjs
node tests/combo-single.cjs
node tests/seed-exchange.cjs
```

The tests check puzzle uniqueness for 42 supported pairs across six difficulties (252 cases) plus 20 single-rule scenarios; unsupported 4×4 constraints are rejected. The combo rules panel now describes the actual geometry and selected rules rather than generic combo text. The browser UI was additionally exercised manually at mobile viewports. The Android APK was **not compiled or tested on a physical device** in this environment; this release is a candidate, not yet a production-signed release.

## Saves and upgrades

Progress and custom puzzles are saved in the WebView's local storage. Export a JSON backup from the app before replacing installations or changing signing keys. The `comboGeometry` property defaults to `classic` for older combo saves. Only one active game per basic mode (including combo) is kept at a time; the custom-puzzle library is separate.

## Publishing

The tag pattern `v6.5.*` triggers `.github/workflows/release.yml`, which publishes `v6.5.0` as the **stable / Latest** GitHub Release and `-rc` tags as prereleases. The current workflow builds a **debug-signed APK**, suitable for testing only, not a Play Store-ready production build. Configure a persistent release signing key and verify upgrades, saves, puzzle editing, and victory behavior on a physical Android device before recommending the APK for general distribution.

## 6.5.1 fixes

- Septoku remaining-number indicators reflect the frequencies of digits in the 37-cell solution, rather than assuming seven occurrences of each digit.
- Matching player-entered digits highlight consistently in special-rule cells, including hexagonal boards.
- With solution checking off, the mistake counter no longer compares input with the hidden answer. It counts only newly introduced visible rule conflicts when conflict highlighting is on; with both checks off it stays unchanged. Old counts are not retroactively altered.

## 6.5.3 seed exchange

In **New → Seed codes**:
- **Copy string** writes the current `SL1`–`SL5` code to the Android clipboard. **Save .txt** opens the Android Save Document picker and stores one UTF-8 seed string.
- **From clipboard** imports the code directly; **Open .txt** opens the Android Open Document picker. Alternatively paste/type a seed into the field and press **Create from code**. Invalid and multi-line files are rejected.
- Any replacement of a game with player moves requires the existing confirmation. **A seed never carries progress, notes, beacons, or solution data**; for those use the separate JSON progress backup.
- Native clipboard/file buttons require the updated `MainActivity.kt` (updating only `index.html` is not sufficient). Browser HTML uses standard clipboard APIs and file downloads.


### v6.5.3 — оформление

- В септодоку границы киллер-областей перенесены внутрь шестиугольников, получили контрастную двойную линию; суммы в отдельных плашках.
- Выбранный цветовой акцент применяется к основным кнопкам, настройкам, подсказкам, кандидатам и выделению поля. Красный цвет ошибок и различие меток чётности сохранены.


## SudokuLab 6.5.4: Killer UI

- Two inset dashed boundaries when two Killer cages touch on rectangular boards.
- Hexagonal Killer cages use thin double boundaries.
- Killer boundary colors follow the selected UI accent.
- **Settings > Appearance > Colorful Killer regions** toggles per-cage colors.
- This setting is saved with game progress and exported through JSON.


## v6.5.5 — редактор и оформление

- Настройки организованы в компактные раскрывающиеся разделы; добавлена тема «Сепия».
- Исправлен экспорт отдельной пользовательской головоломки через Android-мост и системный выбор файла.
- Редактор: «Создать основу», диагностика конфликтов/числа решений, возможность добавить исходную цифру из допустимого решения.
- Карточки причин подсказок переносят текст и при необходимости прокручиваются вертикально.


### v6.5.7 — обмен собственными задачами / сепия

- В библиотеке собственных головоломок кнопка «Экспорт» раскрывает JSON, копирование кода SLC1 и сохранение этого кода в `.txt`.
- В редакторе доступны импорт JSON/TXT и вставка кода SLC1 из буфера обмена.
- В «Новая → Обмен кодами» поддерживаются SL1–SL5 (генераторные задачи) и SLC1 (самостоятельно заданные цифры и ограничения).
- SLC1 содержит **условия задачи**, включая метки и киллер-области. Решение, прогресс, заметки и маяки не экспортируются. При импорте выполняется проверка единственности решения. Длинный код пользовательской задачи не является коротким генераторным seed.
- Сепия использует единую тёплую гамму, независимо от ранее выбранного цветового акцента; при переключении на обычную тему выбор акцента восстанавливается.


### 6.5.7 UI
- Custom puzzles now have a named start card and explicit Start button; the previous drawer shade is dismissed.
- Menu and game-mode icons use self-contained inline SVG assets, with no external font or network dependency.


### v6.5.10 — информация в игре и быстрые настройки

- В игровом экране снова видны название и правила текущей головоломки, сложность и количество исходных цифр. Информация не является переключателем режима.
- В правом верхнем углу игры добавлена SVG-кнопка настроек; существующие кнопки «Меню» сохранены.
- Открытие настроек приостанавливает таймер, возврат из настроек приводит в тот экран, откуда они были открыты.

### v6.5.11 — игровой заголовок

- Удалена верхняя кнопка «Меню» в правом углу. Верхний угол отведён кнопке настроек.
- Нижняя кнопка «Меню» продолжает возвращать на главный экран; Android Back не изменён.
- Информация о головоломке, счётчик времени и все существующие сохранения остаются без изменений.

### v6.5.12 — читаемые логические подсказки

- Карточки причин исключения цифры теперь перестраиваются в две колонки вместо трёх на телефоне.
- Высота карточки зависит от текста, без обрезания или перекрытия соседних ячеек.
- Объяснения прокручиваются внутри списка; при выборе кандидата позиция прокрутки сохраняется.
- Панель подсказки получает больше места, но остаётся ограниченной по высоте экрана.


### v6.5.14 — компактное меню сохранений

- Плитки сохранённых игр раскрываются по кнопке «Продолжить» на главном экране.
- На узких экранах «Переименовать» и «Закрыть» занимают ширину плитки, без обрезания надписей.
- Android «Назад» сначала закрывает раскрытый список.

### v6.5.13 — сохранённые партии и активный экран

- Плитки всех незавершённых головоломок на главном экране, включая несколько партий одного режима.
- В меню каждой плитки: открыть, переименовать, экспортировать JSON отдельной партии, удалить.
- При создании нового задания предыдущая незавершённая партия этого режима переносится в архив автоматически (до 70 архивных партий), не удаляются маяки и заметки.
- Полный экспорт/импорт сохраняет архив; отдельные партии можно импортировать через «Импорт» главного меню.
- Опциональная настройка «Не гасить экран во время решения» использует Android FLAG_KEEP_SCREEN_ON только при отображении игрового экрана. В браузере не поддерживается.


### v6.5.15 — отдельные сохранения и быстрый ввод

В главном меню нажмите «Продолжить». Отдельный экран сохраняет все прежние операции с партиями. В настройках «Управление вводом» выберите обычный, цифра-сначала или смешанный ввод. В смешанном режиме удержание 480 мс включает кисть, короткое повторное нажатие выбранной цифры выключает. Для заметок первая пустая клетка определяет, добавляется или удаляется кандидат на всём мазке. Заполненные клетки защищены; используйте обычный ввод или ластик для исправлений. Один мазок отменяется целиком. Масштабирование двумя пальцами остаётся доступным.

`node tests/brush-input.cjs` — регрессии кисти и отмены.

### v6.5.16 — пошаговые доказательства

- Временные цифры, причины исключений, пошаговое противоречие и окончательный вывод.
- Камера показывает цепочку целиком; для обычных подсказок подбирается ограниченное приближение.
- Текст и причины прокручиваются вместе.

### v6.5.17 — единая камера поля

- Сетка и SVG-разметка дополнительных правил находятся в едином трансформируемом слое.
- Длинные названия правил переносятся над полем; интерфейс и кнопка сброса масштаба остаются вне камеры.
- При перехвате анимированной камеры используется фактическая текущая матрица.

### v6.5.18 — стабильная панель подсказок

- Полноширинные строки оснований с переносом текста и общей прокруткой.
- Высота панели не зависит от наличия оснований на текущем шаге.
- Описание правил раскрывается в прямоугольной панели с прокруткой.

### v6.5.20 — стабилизация камеры и новый значок

- Покадровая камера с ограничением смещения и сохранением ракурса при видимых клетках.
- Компактные объяснения и причины исключения без искусственных отступов.
- Адаптивная иконка Android с цифрами 1, 4 и 7 и поддержкой тематических значков.

### v6.5.19 — возвращение камеры подсказок

- Автоматический фокус на цели и основаниях на каждом шаге, в том числе условных цепочек и септоку.
- Масштаб до 170%; широкие области остаются видимыми целиком. Настройка камеры и ручной зум сохраняются.
