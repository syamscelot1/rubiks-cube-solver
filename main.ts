// Rubik's Cube solver for make.fun rubiks-cube-solver-01-run-20261129 (@syamscelot1).
//
// Approach: Herbert Kociemba's two-phase algorithm (cubejs, MIT — twophase.mjs /
// cube.mjs, see NOTICE), run as an IMPROVING search (first:false, maxLength 22):
// it finds a first solution of ~21-22 moves, then keeps searching for shorter ones
// until its node budget is spent. To beat the search's high variance across cubes,
// the same improving search is run on SIX variants of each cube and the shortest
// verified solution wins:
//   - 3 whole-cube orientations (a different face as "up" changes the two-phase
//     coordinates, so a cube that is hard on one axis can be easy on another),
//   - each orientation forward and inverted (solving C^-1 and inverting the
//     solution solves C; the inverse is an independent draw of search difficulty).
// Every candidate solution is verified by replaying it on the original cube
// before it can replace the current best, so a wrong variant can never corrupt
// an answer. A fast first-solution fallback (first:true) guarantees every cube
// gets a valid ~21-22 move answer even if a variant search returns nothing.
//
// Determinism: all budgets are NODE counts, never wall-clock reads; the program
// reads no clock, no randomness, no environment value as a source of variation,
// so two executions on the same set are byte-identical. Total budget per cube
// is ~29M nodes (fallback cap 10M, typically <1M used, + 6 x 4.5M), about 31 s
// of wall for a 10-cube set on this machine, well inside the 60 s wall budget.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { ROTS, rotateFacelets, unrotateMoves } from './rot.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Node cap for the first-solution fallback (stops at the first solution, so it normally spends far less). */
const FALLBACK_NODES = 10_000_000;
/** Node budget per variant of the improving search. */
const PER_VARIANT_NODES = 4_500_000;
/** The six variants: three axes (id, F-up, R-up) x {forward, inverted}. */
const VARIANTS = [
  [ROTS.id, false],
  [ROTS.id, true],
  [ROTS.R1, false],
  [ROTS.R1, true],
  [ROTS.R2, false],
  [ROTS.R2, true],
];

/** The inverse cube: solving C^-1 and inverting the solution solves C. */
function invertCube(c) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) { inv.cp[c.cp[i]] = i; inv.co[c.cp[i]] = (3 - c.co[i]) % 3; }
  for (let i = 0; i < 12; i++) { inv.ep[c.ep[i]] = i; inv.eo[c.ep[i]] = c.eo[i]; }
  return inv;
}
/** Invert a move sequence: reverse order, invert each move (quarter <-> counter-quarter, half stays). */
function invertMoves(moves) {
  return moves.slice().reverse().map((m) => (m % 3 === 1 ? m : ((m / 3) | 0) * 3 + (m % 3 === 0 ? 2 : 0)));
}

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  let best = null;

  const fb = solve(cube, { maxLength: 22, nodes: FALLBACK_NODES, first: true });
  if (fb.moves) best = fb.moves;

  for (const [rot, inv] of VARIANTS) {
    const cRot = Cube.fromFacelets(rotateFacelets(cube.toFacelets(), rot));
    if (cRot === null) throw new Error(`${id}: rotated cube is no cube`);
    const target = inv ? invertCube(cRot) : cRot;
    const r = solve(target, { maxLength: 22, nodes: PER_VARIANT_NODES, first: false });
    if (!r.moves) continue;
    let moves = inv ? invertMoves(r.moves) : r.moves;
    moves = unrotateMoves(moves, rot);
    if (!cube.clone().apply(moves).isSolved()) continue;
    if (!best || moves.length < best.length) best = moves;
  }

  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
