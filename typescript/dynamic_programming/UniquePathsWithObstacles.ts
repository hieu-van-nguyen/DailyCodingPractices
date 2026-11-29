/*
 * This problem was asked by Slack.
 *
 * You are given an N by M matrix of 0s and 1s. Starting from the top left
 * corner, how many ways are there to reach the bottom right corner?
 *
 * You can only move right and down. 0 represents an empty space while 1
 * represents a wall you cannot walk through.
 *
 * For example, given the following matrix:
 *
 * [[0, 0, 1],
 *  [0, 0, 1],
 *  [1, 0, 0]]
 *
 * Return two, as there are only two ways to get to the bottom right:
 *
 * - Right, down, down, right
 * - Down, right, down, right
 *
 * The top left corner and bottom right corner will always be 0
 *
 * (See UniquePaths.ts for the version with no walls.)
 */

export {};

const LONG_MAX: bigint = 2n ** 63n - 1n;

/** Mirrors Java's Math.addExact on long: RangeError (ArithmeticException in Java) beyond the 64-bit range. */
function addExact(a: bigint, b: bigint): bigint {
  const sum = a + b;
  if (sum > LONG_MAX) {
    throw new RangeError("long overflow");
  }
  return sum;
}

/**
 * ways[r][c] = ways to reach (r, c): a wall has 0 ways, otherwise it is the sum of the ways to reach the cell
 * above and the cell to the left. A single rolling row suffices since each row depends only on the previous
 * one. The start and end are guaranteed open by the prompt, but a wall on the start is handled anyway (0
 * paths). Only the value 1 is a wall (as in the Python); the grid is not modified. Counts are bigints
 * (Java long) and use addExact, so a result beyond the signed 64-bit range throws RangeError.
 *
 * Time Complexity: O(rows * cols)
 * Space Complexity: O(cols)
 */
function countPaths(grid: number[][]): bigint {
  if (grid.length === 0 || grid[0].length === 0) {
    return 0n;
  }

  const cols = grid[0].length;
  const ways: bigint[] = new Array<bigint>(cols).fill(0n);
  ways[0] = grid[0][0] === 0 ? 1n : 0n;

  for (const row of grid) {
    for (let c = 0; c < cols; c++) {
      if (row[c] === 1) {
        ways[c] = 0n;
      } else if (c > 0) {
        ways[c] = addExact(ways[c], ways[c - 1]);
      }
    }
  }
  return ways[cols - 1];
}

/** Independent oracle (not in the Python): the full 2-D table instead of one rolling row. */
function countPathsTable(grid: number[][]): bigint {
  if (grid.length === 0 || grid[0].length === 0) {
    return 0n;
  }
  const rows = grid.length;
  const cols = grid[0].length;
  const ways: bigint[][] = Array.from({ length: rows }, () => new Array<bigint>(cols).fill(0n));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 1) {
        continue;
      }
      if (r === 0 && c === 0) {
        ways[r][c] = 1n;
      } else {
        ways[r][c] = (r > 0 ? ways[r - 1][c] : 0n) + (c > 0 ? ways[r][c - 1] : 0n);
      }
    }
  }
  return ways[rows - 1][cols - 1];
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rand: () => number, bound: number): number {
  return Math.floor(rand() * bound);
}

function deepEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function main(): void {
  const grids: number[][][] = [
    [[0, 0, 1], [0, 0, 1], [1, 0, 0]],
    [[0]],
    [[0, 0], [0, 0]],
    [[0, 1], [1, 0]],                           // walled off
    [[0, 0, 0], [0, 1, 0], [0, 0, 0]],          // wall in the middle
    [[0, 0, 0, 0]],                             // single row
    [[0], [0], [0]],                            // single column
    [[0, 0, 0], [0, 0, 0], [0, 0, 0]],          // no walls: C(4, 2)
    // Hand count: (1,1) is reachable 1 way, (1,2) 1 way, (2,1) 1 way,
    // so (2,2) = (2,1) + (1,2) = 2.
    [[0, 1, 0], [0, 0, 0], [1, 0, 0]],
    [],
  ];
  const expecteds: number[] = [2, 1, 2, 0, 2, 1, 1, 6, 2, 0];
  let number = 0;
  for (let i = 0; i < grids.length; i++) {
    number++;
    const snapshot = grids[i].map((row) => row.slice());
    const result = countPaths(grids[i]);
    const ok = result === BigInt(expecteds[i]) && deepEqual(grids[i], snapshot);
    check(number, ok, `grid=${JSON.stringify(grids[i])} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  // Extra: random grids against the full-table oracle.
  number++;
  const rng = mulberry32(808);
  const bad: string[] = [];
  let reachable = 0;
  for (let round = 0; round < 1000; round++) {
    const rows = 1 + nextInt(rng, 7);
    const cols = 1 + nextInt(rng, 7);
    const grid: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
    for (const row of grid) {
      for (let c = 0; c < row.length; c++) {
        row[c] = nextInt(rng, 5) === 0 ? 1 : 0;
      }
    }
    grid[0][0] = 0;
    grid[grid.length - 1][grid[0].length - 1] = 0;
    const result = countPaths(grid);
    if (result > 0n) {
      reachable++;
    }
    if (result !== countPathsTable(grid)) {
      bad.push(JSON.stringify(grid));
    }
  }
  check(number, bad.length === 0 && reachable > 300,
    `1000 seeded random grids match the full-table oracle (${reachable} reachable) | Bad: [${bad.slice(0, 1).join(", ")}]`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
