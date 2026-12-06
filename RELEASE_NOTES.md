# SudokuLab v6.5.2

### Seed exchange

- Copy a seed as an `SL1`–`SL5` string and paste/import it directly from the clipboard.
- Export a standalone UTF-8 `.txt` seed file via Android's system document picker, and import that file via Open Document.
- Validate seed codes before replacing a game, with a confirmation when replacing a game in progress.
- Preserve the existing independent JSON progress backup. The seed contains no saved moves, notes, or solutions.

---

## SudokuLab v6.5.1 maintenance release

Fix Septoku remaining-number counters, consistent highlighting for player-entered matching digits, and mistake counters that no longer reveal hidden correctness when solution checking is disabled. Generation, rule combinations and save file structure are unchanged.

---

# SudokuLab v6.5.0

**First stable release of the redesigned combination builder.**

## What's new
- Choose **9×9, 6×6, 4×4, or septoku (37 hexagons)** as board geometry.
- Add **one or two compatible extra rules** including Killer and parity; invalid or unverified combinations are explained in the selector.
- Combo Rules panel explains the active geometry and each selected constraint.
- Custom puzzle editor supports the new geometry/rule combinations, including septoku with Killer cages and parity.
- Reproducible seeded generation (SL1–SL5); legacy seed formats remain compatible with the previous versions.
- Puzzles, notes, beacons, and progress remain available offline.

## Verification
- Automated rule-combination checks cover **20 single-rule setups** and **42 two-rule setups** with six difficulty levels for pairs.
- The test matrix checks for a unique solution; checks run in GitHub Actions before assembling the APK.

## Known limitations
- **Hyper + non-consecutive** on 9×9 remains disabled because mathematical compatibility is not yet established.
- Certain rules cannot be applied to 4×4 or 6×6 (some have no complete valid grid).
- Difficulty estimation is approximate for many variants.
- The GitHub Actions artifact is a **debug-signed APK**, suitable for testing; use a permanent release-signing keystore before distributing future updates to end users.


## 6.5.3 — визуальные исправления

- Более заметные киллер-области в септодоку, не совпадающие с контуром шестиугольников.
- Единая палитра акцента для большинства интерактивных элементов, включая подсказки и клавиатуру.


## 6.5.4

- Dual dashed Killer boundaries, thinner hex cage strokes.
- Optional colorful Killer cages; neutral outlines follow the theme accent.
