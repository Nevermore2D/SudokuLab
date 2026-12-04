# SudokuLab — Compatibility and verification (v6.5.0-rc1)

Board geometry and two additional rules are independent selections. Only rules defined for a geometry can be selected.

| Geometry | Supported pairs | Considered pairs | Status |
|---|---:|---:|---|
| 9×9 | 27 | 28 | Hyper + nonconsecutive remains unverified |
| 6×6 (2×3 boxes) | 9 | 15 | Six impossible pairs excluded after exhaustive enumeration |
| 4×4 (2×2 boxes) | 5 | 15 | Ten impossible pairs excluded after exhaustive enumeration |
| Septoku (37 hexes) | 1 | 1 | Parity + killer |

## Pair-by-pair status

9×9 includes eight optional rules: diagonal, antiKnight, antiKing, hyper, nonconsecutive, disjoint, parity, killer.

**Unverified:** hyper + nonconsecutive (9×9); disabled pending either a valid completed grid or proof of impossibility.

### 6×6 grid

| Rules | Result |
|---|---|
| diagonal + antiKnight | No solution (exhaustive search) |
| diagonal + antiKing | No solution (exhaustive search) |
| diagonal + nonconsecutive | No solution (exhaustive search) |
| diagonal + parity | Valid grid |
| diagonal + killer | Valid grid |
| antiKnight + antiKing | No solution (exhaustive search) |
| antiKnight + nonconsecutive | No solution (exhaustive search) |
| antiKnight + parity | Valid grid |
| antiKnight + killer | Valid grid |
| antiKing + nonconsecutive | No solution (exhaustive search) |
| antiKing + parity | Valid grid |
| antiKing + killer | Valid grid |
| nonconsecutive + parity | Valid grid |
| nonconsecutive + killer | Valid grid |
| parity + killer | Valid grid |

### 4×4 grid

| Rules | Result |
|---|---|
| diagonal + antiKnight | No solution (exhaustive search) |
| diagonal + antiKing | No solution (exhaustive search) |
| diagonal + nonconsecutive | No solution (exhaustive search) |
| diagonal + parity | Valid grid |
| diagonal + killer | Valid grid |
| antiKnight + antiKing | No solution (exhaustive search) |
| antiKnight + nonconsecutive | No solution (exhaustive search) |
| antiKnight + parity | Valid grid |
| antiKnight + killer | Valid grid |
| antiKing + nonconsecutive | No solution (exhaustive search) |
| antiKing + parity | No solution (exhaustive search) |
| antiKing + killer | No solution (exhaustive search) |
| nonconsecutive + parity | No solution (exhaustive search) |
| nonconsecutive + killer | No solution (exhaustive search) |
| parity + killer | Valid grid |

### Septoku

- `parity + killer`: valid, with connected hexagonal killer cages and parity symbols.

## Verification method

1. A direct backtracking solver exhaustively tested all rule pairs on 4×4 and 6×6 (using their respective subgrid structures). No timeouts occurred.
2. For every supported pair, the SudokuLab engine generated puzzles on each of the six difficulty settings, and a full-solution counter confirmed exactly one completion.
3. Repeated generation with an identical seed produced identical cells, killer cages and parity marks.
4. SL1/SL2/SL3 tests compared generated arrays against the previous RC2 engine, not merely their validity.

**Limitations:** 252 generated puzzles are a regression sample, not a formal correctness proof for every random seed. The 9×9 hyper+nonconsecutive case is not claimed to be unsatisfiable.
## Update for RC2

- Single-rule combos are now available: **20** valid geometry/rule selections (8 on 9×9, 6 on 6×6, 4 on 4×4, 2 on septoku).
- Each was generated and verified to have a unique solution with the `SL5` format.
- 4×4 anti-king and non-consecutive are excluded: exhaustive solving yielded no complete grid.
- The former set of **42 two-rule combos** remains unchanged; Hyper + Non-Consecutive is still excluded pending a conclusive result.
