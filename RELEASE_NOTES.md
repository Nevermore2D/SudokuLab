# SudokuLab v6.5.0-rc2

**Release candidate / testing APK**

### New
- Board geometry is selected independently: **9×9, 6×6, 4×4, septoku (37 hexagons)**.
- Two additional compatible rules can be combined. Killer is available in the combo constructor, including septoku with **killer + even/odd**.
- Cages and parity markers are supported in the custom-puzzle editor for the new combo geometries.
- **SL4** seed format includes board geometry; `SL1`–`SL3` seeds retain identical puzzles.
- Dynamic rule filtering explains unsupported or mathematically inconsistent pairs.

### Verified
- **42** valid rule pairs: 27 (9×9), 9 (6×6), 5 (4×4), 1 (septoku).
- **252** generated test puzzles (all pairs × six difficulties) had a unique solution.
- Legacy seed regression tests: `SL1` 27/27 and `SL2/SL3` 12/12 exact matches against rc2.
- Browser tests included generating and playing combos, saving/reopening custom hexagonal killer puzzles and selecting cards on a phone-sized viewport.

### Known limitations
- 9×9 `hyper + nonconsecutive` is still disabled: neither existence nor impossibility has been established.
- Some pairs on 4×4 and 6×6 have **no valid completed grid** and are unavailable (see compatibility report).
- Generator difficulty outside curated classic puzzles is approximate.
- APK not compiled on an Android SDK nor verified on a physical device in this environment. This is a debug prerelease, not a Play Store build.

## RC2 changes

- One **or** two extra rules can be selected after choosing the board geometry. A single rule is enough to enable generation and to edit a custom puzzle.
- The in-game Rules panel now lists the actual geometry, each enabled constraint, and examples appropriate to the digit range. The combo selector has a collapsible rule preview.
- The custom-puzzle editor has a **No second rule** option.
- Singles on 4×4 exclude anti-king and non-consecutive because the complete constraint search finds no valid full grid; the known unsupported Hyper + Non-Consecutive pair remains unavailable.
- New single-rule seed format: `SL5`. `SL1`–`SL4` remain backward compatible.
- Added `tests/combo-single.cjs` to GitHub Actions.
