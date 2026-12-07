# SudokuLab 7.0 — Monster Sudoku (development)

The first milestone is an isolated composite constraint engine. A field uses an existing geometry (9×9, 6×6, 4×4, Septoku) with zero, one or two currently supported rules. A link identifies local cells as a single global variable; their digit domains intersect. All local constraints survive, including multiple cage memberships. The bounded solver distinguishes an exhausted search budget from a uniqueness proof. `carve` removes givens only after proving the whole puzzle remains unique.

This is not yet a playable mode. The next milestones are joint solution generation and difficulty, physical overlaps for square boards and explicit links for mixed geometry, diamond/Samurai/chain editor, rendering and board navigation, global notes/undo/saves, proof-aware hints and a seed format. Do not merge or publish as v7.0 until those are implemented and tested. Existing v6.5.20 UI and engine stay unchanged.

Run `node tests/monster-engine.cjs`.
