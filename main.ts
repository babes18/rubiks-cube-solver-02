// Rubik's Cube solver v2 for make.fun (rubiks-cube-solver-01-run-20261206).
// min2phase (cs0x7f, MIT — see LICENSE/NOTICE): Herbert Kociemba's two-phase
// algorithm with three-axis + inverse search and premove tails. The driver runs
// it with a fixed DETERMINISTIC probe budget per cube (probeMin): the search
// counts phase-2 probes, never the wall clock, so two runs are byte-identical.
// Calibrated on the 6 Dec practice set (see ../v2/BUILD.md): probeMin 10000
// already converges most cubes; only cubes still at >= 20 moves get a second
// run at probeMin 60000 (more probes never improve the converged 19s, even at
// 200000). Practice: mean 17.60 moves, score 787,974, 10/10 answered,
// ~15 s of the 60 s wall. Probe-counted only: no clock reads, no entropy
// source, no network, no environment reads beyond the input/output dirs.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import min2phase from './min2phase.js';

const PROBE_BASE = 10000;
const PROBE_DEEP = 60000;
const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function solve(facelets, probeMin) {
  let sol = new min2phase.Search().solution(facelets, 21, 1e9, probeMin, 0);
  if (typeof sol !== 'string' || sol.startsWith('Error')) {
    sol = new min2phase.Search().solution(facelets, 21, 1e9, 0, 0);
  }
  if (typeof sol !== 'string' || sol.startsWith('Error')) {
    sol = new min2phase.Search().solution(facelets, 22, 1e9, 0, 0);
  }
  return sol;
}

min2phase.initFull();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  let sol = solve(facelets, PROBE_BASE);
  if (typeof sol !== 'string' || sol.startsWith('Error')) throw new Error(id + ' no solution: ' + sol);
  const len = sol.trim().split(/\s+/).filter(Boolean).length;
  if (len >= 20) {
    // Long cube: a deeper probe budget can still find a shorter solution.
    const deep = solve(facelets, PROBE_DEEP);
    if (typeof deep === 'string' && !deep.startsWith('Error')) {
      const dlen = deep.trim().split(/\s+/).filter(Boolean).length;
      if (dlen < len) sol = deep;
    }
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), sol.trim() + '\n');
}
