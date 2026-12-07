# SudokuLab 7.0 — Monster Sudoku (development)

## Engine and generation

- Four geometries; zero, one or two currently supported rules per field.
- Shared global variables with intersected digit domains and all local constraints, including multiple cage memberships.
- Diamond: identical square geometries physically overlap at whole block boundaries; mixed geometries use fixed edge-cell links. The center and four arms are specified before generating a solution.
- Joint generation uses local templates as optional digit-ordering guides, never as independent accepted solutions. Bounded global search validates the whole construction. Generated killer cages and parity marks derive from the joint solution.
- Clue removal retains a removal only if the global solution is proved unique. The six difficulty settings currently target approximate removal fractions; they are not yet logic-based difficulty ratings. Generation may return `limited` or `unsatisfiable`; arbitrary cross-field rule/layout combinations are not guaranteed feasible.

## Remaining work

Playable constructor and rendering, Samurai and chain presets, navigation and camera, global notes/undo/saves, source-aware hints, deterministic seed format, performance and difficulty calibration, Android integration. No release or merge until playable and tested. Existing v6.5.20 behavior remains unchanged apart from exporting an existing generator function for the new module.

Run `node tests/monster-engine.cjs`.
