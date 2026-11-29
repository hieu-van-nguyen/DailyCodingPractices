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

export {};

/**
 * Every land cell contributes 4 sides, and every pair of land cells that share a side hides 2 of them (one from
 * each cell). So `perimeter = 4 * landCells - 2 * adjacentLandPairs`. Only the right and the lower
 * neighbour of each cell are checked, so each pair is counted once. No search is needed because the prompt
 * promises a single island with no enclosed lakes (water inside an island would be counted as perimeter too,
 * since it also borders land).
 *
 * The grid must be a rectangle of 0s and 1s, otherwise an Error is thrown.
 * (Java long -> number: all values stay far below 2^53.)
 *
 * Time Complexity: O(rows * cols)
 * Space Complexity: O(1)
 */
function islandPerimeter(grid: (number[] | null)[] | null): number {
  validate(grid);
  const g = grid as number[][];
  let land = 0;
  let pairs = 0;
  for (let r = 0; r < g.length; r++) {
    const row = g[r];
    for (let c = 0; c < row.length; c++) {
      if (row[c] !== 0) {
        land++;
        if (c + 1 < row.length && row[c + 1] !== 0) {
          pairs++;
        }
        if (r + 1 < g.length && g[r + 1][c] !== 0) {
          pairs++;
        }
      }
    }
  }
  return 4 * land - 2 * pairs;
}

function validate(grid: (number[] | null)[] | null): void {
  if (grid === null) {
    throw new Error("grid must be a rectangular array of rows");
  }
  for (const row of grid) {
    if (row === null || row.length !== (grid[0] as number[]).length) {
      throw new Error("grid must be a rectangular array of rows");
    }
  }
  for (const row of grid) {
    for (const cell of row as number[]) {
      if (cell !== 0 && cell !== 1) {
        throw new Error("grid cells must be 0 or 1");
      }
    }
  }
}

/**
 * Independent oracle: draw every land cell's four unit edges and cancel the ones drawn twice (shared by two
 * cells); what remains is the boundary.
 */
function islandPerimeterByEdges(grid: number[][]): number {
  const edges = new Set<number>();
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] !== 0) {
        const drawn = [edge(0, r, c), edge(0, r + 1, c), edge(1, r, c), edge(1, r, c + 1)];
        for (const e of drawn) {
          if (edges.has(e)) {
            edges.delete(e); // symmetric difference: drawn twice cancels out
          } else {
            edges.add(e);
          }
        }
      }
    }
  }
  return edges.size;
}

// kind * 1_000_003^2 stays below 2^53 for the small grids used here.
function edge(kind: number, r: number, c: number): number {
  return (kind * 1_000_003 + r) * 1_000_003 + c;
}

/** Java Arrays.deepToString style. */
function deepToString(grid: number[][]): string {
  return `[${grid.map((row) => `[${row.join(", ")}]`).join(", ")}]`;
}

/** Seeded PRNG (Java's Random stream is not reproduced). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const grid = [
    [0, 1, 1, 0],
    [1, 1, 1, 0],
    [0, 1, 1, 0],
    [0, 0, 1, 0],
  ];
  let result = islandPerimeter(grid);
  check(1, result === 14, `prompt example | Expected: 14, Got: ${result}`);

  const grids: number[][][] = [
    [[1]],
    [[1, 1]],
    [[1], [1]],
    [[1, 1], [1, 1]],
    [[0, 1, 0], [1, 1, 1], [0, 1, 0]],
    [[1, 1, 1]],
    [[1, 0, 1]],
    [[0]],
    [],
    [[1, 1, 1], [1, 0, 1], [1, 1, 1]],
  ];
  const expecteds = [4, 6, 6, 8, 12, 8, 8, 0, 0, 16];
  let testNumber = 1;
  for (let i = 0; i < grids.length; i++) {
    testNumber++;
    result = islandPerimeter(grids[i]);
    check(
      testNumber,
      result === expecteds[i] && expecteds[i] === islandPerimeterByEdges(grids[i]),
      `${deepToString(grids[i])} | Expected: ${expecteds[i]}, Got: ${result}`,
    );
  }

  testNumber++;
  // Python also feeds booleans, strings and non-lists; in TS the nearest bad inputs are ragged rows,
  // out-of-range cell values, null rows and a null grid.
  const accepted: string[] = [];
  const badGrids: ((number[] | null)[] | null)[] = [
    [[1, 0], [1]],
    [[2]],
    [[-1]],
    [[1, 0], null],
    null,
    [[0, 1], [1, 0, 1]],
  ];
  const badNames = ["ragged", "cell 2", "cell -1", "null row", "null grid", "ragged wider row"];
  for (let i = 0; i < badGrids.length; i++) {
    try {
      islandPerimeter(badGrids[i]);
      accepted.push(badNames[i]);
    } catch (e: unknown) {
      // expected
    }
  }
  check(
    testNumber,
    accepted.length === 0,
    `ragged grids, other cell values and null grids/rows raise an Error | Accepted: [${accepted.join(", ")}]`,
  );

  testNumber++;
  const rng = mulberry32(192);
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    const rows = 1 + nextInt(rng, 8);
    const cols = 1 + nextInt(rng, 8);
    const g: number[][] = [];
    for (let r = 0; r < rows; r++) {
      const row: number[] = [];
      for (let c = 0; c < cols; c++) {
        row.push(nextInt(rng, 2));
      }
      g.push(row);
    }
    if (islandPerimeter(g) !== islandPerimeterByEdges(g)) {
      bad++;
    }
  }
  check(
    testNumber,
    bad === 0,
    "1000 seeded random grids equal the edge-cancelling method (also for several " +
      `islands, where it is the total boundary) | Bad: ${bad}`,
  );

  testNumber++;
  const n = 1000;
  const block: number[][] = [];
  for (let r = 0; r < n; r++) {
    block.push(new Array<number>(n).fill(1));
  }
  check(
    testNumber,
    islandPerimeter(block) === 4 * n,
    `a ${n} x ${n} block of land in a single pass: perimeter ${4 * n}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
