/*
 * This problem was asked by Amazon.
 *
 * Given a matrix of 1s and 0s, return the number of "islands" in the
 * matrix. A 1 represents land and 0 represents water, so an island is a
 * group of 1s that are neighboring whose perimeter is surrounded by water.
 *
 * For example, this matrix has 4 islands.
 *
 * 1 0 0 0 0
 * 0 0 1 1 0
 * 0 1 1 0 0
 * 0 0 0 0 0
 * 1 1 0 0 1
 * 1 1 0 0 1
 */

export {};

/**
 * Flood-fill: scan every cell, and whenever an unvisited land cell is found, DFS outward (with an explicit
 * stack, so huge islands cannot overflow the call stack) through its 4-directionally connected land
 * neighbors, marking all of them visited as one island, then bump the island count. Visited state is
 * tracked in a separate array rather than mutating the input grid, since the caller's matrix shouldn't be
 * silently destroyed as a side effect (and a second call on the same fixture must still return the correct
 * count). Only cells equal to 1 are land. A null or empty grid has no islands.
 *
 * Time Complexity: O(rows * cols)
 * Space Complexity: O(rows * cols), for the visited array
 */
function countIslands(grid: number[][] | null): number {
  if (grid === null || grid.length === 0 || grid[0].length === 0) {
    return 0;
  }

  const rows = grid.length;
  const cols = grid[0].length;
  const visited: boolean[][] = Array.from({ length: rows }, () => new Array<boolean>(cols).fill(false));
  const directions: number[][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  let islands = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 1 && !visited[r][c]) {
        const stack: Array<[number, number]> = [[r, c]];
        visited[r][c] = true;
        while (stack.length > 0) {
          const cell = stack.pop() as [number, number];
          for (const d of directions) {
            const nr = cell[0] + d[0];
            const nc = cell[1] + d[1];
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === 1 && !visited[nr][nc]) {
              visited[nr][nc] = true;
              stack.push([nr, nc]);
            }
          }
        }
        islands++;
      }
    }
  }
  return islands;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function deepEquals(a: number[][], b: number[][]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i].length !== b[i].length) {
      return false;
    }
    for (let j = 0; j < a[i].length; j++) {
      if (a[i][j] !== b[i][j]) {
        return false;
      }
    }
  }
  return true;
}

function main(): void {
  const grid: number[][] = [
    [1, 0, 0, 0, 0],
    [0, 0, 1, 1, 0],
    [0, 1, 1, 0, 0],
    [0, 0, 0, 0, 0],
    [1, 1, 0, 0, 1],
    [1, 1, 0, 0, 1],
  ];

  const result1 = countIslands(grid);
  check(1, result1 === 4, `Prompt example | Expected: 4, Got: ${result1}`);

  const result1Again = countIslands(grid);
  check(2, result1Again === 4, `Re-run on same grid object | Expected: 4, Got: ${result1Again}`);

  check(3, countIslands([]) === 0, "Empty grid | Expected: 0");
  check(4, countIslands([[0, 0], [0, 0]]) === 0, "All water | Expected: 0");
  check(5, countIslands([[1, 1], [1, 1]]) === 1, "All land (one island) | Expected: 1");

  // Extra checks.
  check(6, countIslands(null) === 0 && countIslands([[]]) === 0, "null grid and a grid of empty rows | Expected: 0");
  check(7, countIslands([[1, 0], [0, 1]]) === 2, "diagonal neighbours are separate islands | Expected: 2");
  const copy: number[][] = grid.map((rowCells) => rowCells.slice());
  check(8, deepEquals(copy, grid), "the input grid is not modified by the search");
  const snake: number[][] = Array.from({ length: 1001 }, () => new Array<number>(1001).fill(1));
  check(9, countIslands(snake) === 1, "a 1001 x 1001 block of land is one island (no recursion depth problems)");
  const checker: number[][] = Array.from({ length: 200 }, () => new Array<number>(200).fill(0));
  for (let r = 0; r < 200; r++) {
    for (let c = 0; c < 200; c++) {
      checker[r][c] = (r + c) % 2 === 0 ? 1 : 0;
    }
  }
  check(10, countIslands(checker) === 20000, "a 200 x 200 checkerboard has 20000 one-cell islands");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
