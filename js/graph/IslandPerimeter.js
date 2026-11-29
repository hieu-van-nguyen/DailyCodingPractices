/*
 * This problem was asked by Google.
 *
 * You are given a 2D matrix of 1s and 0s where 1 represents land and 0 represents water.
 *
 * Grid cells are connected horizontally orvertically (not diagonally). The grid is completely surrounded by water, and there is exactly one island (i.e., one or more connected land cells).
 *
 * An island is a group is cells connected horizontally or vertically, but not diagonally. There is guaranteed to be exactly one island in this grid, and the island doesn't have water inside that isn't connected to the water around the island. Each cell has a side length of 1.
 *
 * Determine the perimeter of this island.
 *
 * For example, given the following matrix:
 *
 * {{0, 1, 1, 0},
 *  {1, 1, 1, 0},
 *  {0, 1, 1, 0},
 *  {0, 0, 1, 0}}
 *
 * Return 14
 */

"use strict";

/** Seeded PRNG (mulberry32) standing in for java.util.Random(seed). */
class SeededRandom {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  next32() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextInt(bound) {
    return Math.floor((this.next32() / 4294967296) * bound);
  }

  nextDouble() {
    return this.next32() / 4294967296;
  }

  nextBoolean() {
    return this.nextInt(2) === 1;
  }
}

/**
 * Every land cell contributes 4 sides, and every pair of land cells that share a side hides 2 of them (one from
 * each cell). So perimeter = 4 * landCells - 2 * adjacentLandPairs. Only the right and the lower
 * neighbour of each cell are checked, so each pair is counted once. No search is needed because the prompt
 * promises a single island with no enclosed lakes (water inside an island would be counted as perimeter too,
 * since it also borders land).
 *
 * The grid must be a rectangle of 0s and 1s, otherwise RangeError.
 *
 * Time Complexity: O(rows * cols)
 * Space Complexity: O(1)
 */
function islandPerimeter(grid) {
  validate(grid);
  let land = 0;
  let pairs = 0;
  for (let r = 0; r < grid.length; r++) {
    const row = grid[r];
    for (let c = 0; c < row.length; c++) {
      if (row[c] !== 0) {
        land++;
        if (c + 1 < row.length && row[c + 1] !== 0) {
          pairs++;
        }
        if (r + 1 < grid.length && grid[r + 1][c] !== 0) {
          pairs++;
        }
      }
    }
  }
  return 4 * land - 2 * pairs;
}

function validate(grid) {
  if (!Array.isArray(grid)) {
    throw new RangeError("grid must be a rectangular array of rows");
  }
  for (const row of grid) {
    if (!Array.isArray(row) || row.length !== grid[0].length) {
      throw new RangeError("grid must be a rectangular array of rows");
    }
  }
  for (const row of grid) {
    for (const cell of row) {
      if (cell !== 0 && cell !== 1) {
        throw new RangeError("grid cells must be 0 or 1");
      }
    }
  }
}

/**
 * Independent oracle: draw every land cell's four unit edges and cancel the ones drawn twice (shared by two
 * cells); what remains is the boundary.
 */
function islandPerimeterByEdges(grid) {
  const edges = new Set();
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] !== 0) {
        const drawn = [edge(0, r, c), edge(0, r + 1, c), edge(1, r, c), edge(1, r, c + 1)];
        for (const e of drawn) {
          if (edges.has(e)) {
            edges.delete(e);          // symmetric difference: drawn twice cancels out
          } else {
            edges.add(e);
          }
        }
      }
    }
  }
  return edges.size;
}

function edge(kind, r, c) {
  return ((kind * 1000003 + r) * 1000003) + c;
}

/** Formats nested arrays like Java's Arrays.deepToString. */
function fmt(x) {
  if (Array.isArray(x)) return "[" + x.map(fmt).join(", ") + "]";
  return String(x);
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function runTests() {
  const grid = [[0, 1, 1, 0], [1, 1, 1, 0], [0, 1, 1, 0], [0, 0, 1, 0]];
  let result = islandPerimeter(grid);
  check(1, result === 14, "prompt example | Expected: 14, Got: " + result);

  const grids = [[[1]], [[1, 1]], [[1], [1]], [[1, 1], [1, 1]], [[0, 1, 0], [1, 1, 1], [0, 1, 0]],
    [[1, 1, 1]], [[1, 0, 1]], [[0]], [], [[1, 1, 1], [1, 0, 1], [1, 1, 1]]];
  const expecteds = [4, 6, 6, 8, 12, 8, 8, 0, 0, 16];
  let testNumber = 1;
  for (let i = 0; i < grids.length; i++) {
    testNumber++;
    result = islandPerimeter(grids[i]);
    check(testNumber, result === expecteds[i] && expecteds[i] === islandPerimeterByEdges(grids[i]),
      fmt(grids[i]) + " | Expected: " + expecteds[i] + ", Got: " + result);
  }

  testNumber++;
  // Python also feeds booleans, strings and non-lists; here the nearest bad inputs are ragged rows,
  // out-of-range cell values, null rows and a null grid (plus a few non-array/non-number values).
  const accepted = [];
  const badGrids = [[[1, 0], [1]], [[2]], [[-1]], [[1, 0], null], null, [[0, 1], [1, 0, 1]]];
  const badNames = ["ragged", "cell 2", "cell -1", "null row", "null grid", "ragged wider row"];
  for (let i = 0; i < badGrids.length; i++) {
    if (!throwsError(() => islandPerimeter(badGrids[i]), RangeError)) {
      accepted.push(badNames[i]);
    }
  }
  check(testNumber, accepted.length === 0,
    "ragged grids, other cell values and null grids/rows raise RangeError | Accepted: " + fmt(accepted));

  testNumber++;
  const rng = new SeededRandom(192);
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    const rows = 1 + rng.nextInt(8);
    const cols = 1 + rng.nextInt(8);
    const g = Array.from({ length: rows }, () => new Array(cols).fill(0));
    for (const row of g) {
      for (let c = 0; c < cols; c++) {
        row[c] = rng.nextInt(2);
      }
    }
    if (islandPerimeter(g) !== islandPerimeterByEdges(g)) {
      bad++;
    }
  }
  check(testNumber, bad === 0, "1000 seeded random grids equal the edge-cancelling method (also for several "
    + "islands, where it is the total boundary) | Bad: " + bad);

  testNumber++;
  const n = 1000;
  const block = Array.from({ length: n }, () => new Array(n).fill(1));
  check(testNumber, islandPerimeter(block) === 4 * n,
    "a " + n + " x " + n + " block of land in a single pass: perimeter " + 4 * n);

  if (failures > 0) process.exitCode = 1;
}

runTests();
