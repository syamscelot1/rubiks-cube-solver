# Rubik's Cube Solver — 3x3x3 Near-Optimal Solver

[![make.fun · rubiks-cube-solver-01-run-20261129](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/syamscelot1/rubiks-cube-solver/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/syamscelot1/rubiks-cube-solver/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)

A fast, deterministic 3x3x3 Rubik's Cube solver for make.fun's "Build the best
Rubik's Cube solver" bounty. It answers a 10-cube set in one run
(`node main.ts`, Node 22, no dependencies, no network), writing
`solution.txt` per instance — short solutions in the half-turn metric,
typically 16–20 moves for the 16–18-move scrambles this bounty draws.

## How it works

Herbert Kociemba's two-phase algorithm (cubejs, MIT — `twophase.mjs` /
`cube.mjs`, see `NOTICE`), run as an **improving** search: it finds a first
solution of ~21–22 moves, then keeps searching for shorter ones until its
node budget is spent. To beat the search's high variance across cubes, the
same improving search runs on **six variants** of each cube and the shortest
verified solution wins:

- **Three whole-cube orientations** (`rot.mjs`) — a different face as "up"
  changes the two-phase coordinates, so a cube that is hard on one axis can
  be easy on another.
- **Each orientation forward and inverted** — solving C⁻¹ and inverting the
  solution solves C, and the inverse is an independent draw of search
  difficulty.

Every candidate solution is verified by replaying it on the original cube
before it can replace the current best, so a wrong variant can never corrupt
an answer. A fast first-solution fallback guarantees every cube gets a valid
~21–22 move answer even if a variant search returns nothing.

## Determinism and budget

All budgets are **node counts**, never wall-clock reads; the program reads no
clock, no randomness and no environment value as a source of variation, so
two executions on the same set are byte-identical (verified). Total budget
per cube is ~29M nodes (fallback cap 10M, typically <1M used, + 6 × 4.5M),
about 33 s of wall for a 10-cube set — well inside the 60 s wall budget.
Repository size is ~31 KB, far under the 1 MiB limit.

## Scores (kit scorer, 10 cubes each)

| Set | This solver | House baseline (two-phase 1.0.0) |
| --- | --- | --- |
| Practice set | **711,317** | 564,967 |
| Fresh set A (generator-drawn) | **766,425** | 579,147 |
| Fresh set B (generator-drawn) | **723,205** | 561,808 |

Mean solution length is ~18.5 moves (baseline: ~21.5), including 13- and
14-move solutions on the fresh sets — at or under par.
