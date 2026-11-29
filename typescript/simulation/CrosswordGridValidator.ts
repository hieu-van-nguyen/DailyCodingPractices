/*
 * This problem was asked by Palantir.
 *
 * A typical American-style crossword puzzle grid is an N x N matrix with
 * black and white squares, which obeys the following rules:
 *
 * Every white square must be part of an "across" word and a "down" word.
 * No word can be fewer than three letters long.
 * Every white square must be reachable from every other white square.
 * The grid is rotationally symmetric (for example, the colors of the top left
 * and bottom right squares must match).
 * Write a program to determine whether a given matrix qualifies as a
 * crossword grid.
 */

export {};

const BLACK = "#";

/** A grid: N rows, each a string or an array of cells of any type (the Java String[] / char[][] / Object[][]). */
type Grid = ReadonlyArray<string | ArrayLike<unknown>>;

/** Thrown when the grid is not square (Java IllegalArgumentException). */
class IllegalArgumentError extends Error {}

// --- adapter: BLACK ('#') is a black square and anything else is a white one ---

/**
 * Converts a grid into a boolean matrix of white squares. Only the string "#" is black, so letters or numbers are
 * white. Throws IllegalArgumentError if the grid is not square.
 */
function toWhite(grid: Grid): boolean[][] {
  const n = grid.length;
  for (const row of grid) {
    if (row.length !== n) {
      throw new IllegalArgumentError("the grid must be square");
    }
  }
  const white: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      white[r][c] = grid[r][c] !== BLACK;
    }
  }
  return white;
}

/**
 * The grid is N rows of N cells (strings or arrays); BLACK ('#') is a black square and anything else is a white
 * one (so letters or numbers are white). The four rules become:
 * 1. Across and down words: a white square's across word is the run of white squares around it in its row, its
 *    down word the run in its column, and each must be 3 or more squares long. A run of 1 is not a word (the
 *    square would lack an across or a down word entirely) and a run of 2 is a word that is too short. So every
 *    white square must sit in a horizontal run AND a vertical run of length at least 3, which covers the first two
 *    rules together.
 * 2. Connectivity: a flood fill from any white square must reach all the white squares (moving up, down,
 *    left, right).
 * 3. Rotational symmetry: cell (r, c) and cell (N-1-r, N-1-c) have the same colour, a 180 degree turn.
 * A grid that is not square throws IllegalArgumentError. An empty grid has no squares to violate
 * any rule and is valid; an all-black grid has no white squares and is valid too (there is nothing to connect
 * or fill).
 *
 * Time Complexity: O(N^2)
 * Space Complexity: O(N^2)
 */
function isValidCrossword(grid: Grid): boolean {
  const white = toWhite(grid);
  const n = white.length;

  for (let r = 0; r < n; r++) { // rule 4: 180 degree symmetry
    for (let c = 0; c < n; c++) {
      if (white[r][c] !== white[n - 1 - r][n - 1 - c]) {
        return false;
      }
    }
  }

  const across: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0)); // run length per cell
  const down: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let r = 0; r < n; r++) {
    let c = 0;
    while (c < n) {
      if (!white[r][c]) {
        c++;
        continue;
      }
      let end = c;
      while (end < n && white[r][end]) {
        end++;
      }
      for (let k = c; k < end; k++) {
        across[r][k] = end - c;
      }
      c = end;
    }
  }
  for (let c = 0; c < n; c++) {
    let r = 0;
    while (r < n) {
      if (!white[r][c]) {
        r++;
        continue;
      }
      let end = r;
      while (end < n && white[end][c]) {
        end++;
      }
      for (let k = r; k < end; k++) {
        down[k][c] = end - r;
      }
      r = end;
    }
  }
  let whiteCount = 0;
  let first = -1;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (white[r][c]) {
        if (across[r][c] < 3 || down[r][c] < 3) { // rules 1 and 2
          return false;
        }
        if (first < 0) {
          first = r * n + c;
        }
        whiteCount++;
      }
    }
  }

  if (whiteCount > 0) { // rule 3: connected
    const seen: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
    const queue: number[][] = [];
    let head = 0;
    seen[Math.trunc(first / n)][first % n] = true;
    queue.push([Math.trunc(first / n), first % n]);
    let reached = 1;
    const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (head < queue.length) {
      const cell = queue[head++];
      for (const step of steps) {
        const nr = cell[0] + step[0];
        const nc = cell[1] + step[1];
        if (nr >= 0 && nr < n && nc >= 0 && nc < n && white[nr][nc] && !seen[nr][nc]) {
          seen[nr][nc] = true;
          reached++;
          queue.push([nr, nc]);
        }
      }
    }
    if (reached !== whiteCount) {
      return false;
    }
  }
  return true;
}

function setsEqual(a: Set<number>, b: Set<number>): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const x of a) {
    if (!b.has(x)) {
      return false;
    }
  }
  return true;
}

/**
 * Independent oracle: extract the actual words (maximal runs of white squares, found by splitting each row and
 * column string on black squares), and check the rules on those words and on the cells.
 */
function isValidCrosswordByWords(grid: Grid): boolean {
  const whiteCells = toWhite(grid);
  const n = whiteCells.length;
  const rows: string[] = new Array<string>(n);
  const cols: string[] = new Array<string>(n);
  for (let r = 0; r < n; r++) {
    let sb = "";
    for (let c = 0; c < n; c++) {
      sb += whiteCells[r][c] ? "." : BLACK;
    }
    rows[r] = sb;
  }
  for (let c = 0; c < n; c++) {
    let sb = "";
    for (let r = 0; r < n; r++) {
      sb += rows[r][c];
    }
    cols[c] = sb;
  }

  const across = slots(rows);
  const down = slots(cols);
  for (const list of [across, down]) {
    for (const slot of list) {
      if (slot[2] < 3) {
        return false;
      }
    }
  }
  const coveredAcross = new Set<number>();
  for (const slot of across) {
    for (let c = slot[1]; c < slot[1] + slot[2]; c++) {
      coveredAcross.add(slot[0] * n + c);
    }
  }
  const coveredDown = new Set<number>();
  for (const slot of down) {
    for (let r = slot[1]; r < slot[1] + slot[2]; r++) {
      coveredDown.add(r * n + slot[0]);
    }
  }
  const white = new Set<number>();
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (rows[r][c] === ".") {
        white.add(r * n + c);
      }
    }
  }
  if (!setsEqual(white, coveredAcross) || !setsEqual(white, coveredDown)) {
    return false;
  }
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if ((rows[r][c] === ".") !== (rows[n - 1 - r][n - 1 - c] === ".")) {
        return false;
      }
    }
  }
  if (white.size > 0) { // connectivity by repeatedly growing a region
    const region = new Set<number>();
    region.add(white.values().next().value as number);
    let grew = true;
    while (grew) {
      grew = false;
      for (const cell of Array.from(region)) {
        const r = Math.trunc(cell / n);
        const c = cell % n;
        const neighbours = [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]];
        for (const nb of neighbours) {
          if (nb[0] < 0 || nb[0] >= n || nb[1] < 0 || nb[1] >= n) {
            continue;
          }
          const code = nb[0] * n + nb[1];
          if (white.has(code) && !region.has(code)) {
            region.add(code);
            grew = true;
          }
        }
      }
    }
    if (!setsEqual(region, white)) {
      return false;
    }
  }
  return true;
}

/** Each slot is [lineIndex, startPosition, length]: a maximal run of non-black characters in a line. */
function slots(lines: string[]): number[][] {
  const found: number[][] = [];
  for (let index = 0; index < lines.length; index++) {
    let position = 0;
    for (const piece of lines[index].split(BLACK)) {
      if (piece.length > 0) {
        found.push([index, position, piece.length]);
      }
      position += piece.length + 1;
    }
  }
  return found;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

// Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced.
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

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

function repeat(row: string, times: number): string[] {
  return new Array<string>(times).fill(row);
}

function main(): void {
  const testCases: Array<[string, string[], boolean]> = [
    ["empty grid", [], true],
    ["a single black square", ["#"], true],
    ["a single white square (a word of length 1)", ["."], false],
    ["3 x 3 all white", ["...", "...", "..."], true],
    ["5 x 5 all white", repeat(".....", 5), true],
    ["2 x 2 all white (words of length 2)", ["..", ".."], false],
    ["5 x 5 with a black centre: runs of length 2", [".....", ".....", "..#..", ".....", "....."], false],
    ["5 x 5 with all four corners black: symmetric, every run has 3 squares",
      ["#...#", ".....", ".....", ".....", "#...#"], true],
    ["a symmetric 7 x 7 pattern with black squares",
      ["...#...", ".......", ".......", "##...##", ".......", ".......", "...#..."], true],
    ["a white square isolated in a black wall has runs of length 1",
      ["...#...", "...#...", "...#...", "###.###", "...#...", "...#...", "...#..."], false],
    ["not symmetric", ["#....", ".....", ".....", ".....", "....."], false],
    ["four 3 x 3 blocks cut apart by a black cross: symmetric, all runs are 3 long, but not connected",
      ["...#...", "...#...", "...#...", "#######", "...#...", "...#...", "...#..."], false],
    ["all black 3 x 3", ["###", "###", "###"], true],
    ["a column of black squares making two 3-wide blocks, 7 x 7 split", repeat(".#.#.#.", 7), false],
  ];
  let number = 0;
  for (const testCase of testCases) {
    number++;
    const grid = testCase[1];
    const expected = testCase[2];
    const result = isValidCrossword(grid);
    const oracle = isValidCrosswordByWords(grid);
    check(number, result === expected && oracle === expected,
      `${testCase[0]} | Expected: ${expected}, Got: ${result}, word-extraction oracle: ${oracle}`);
  }

  number++;
  const errors: string[] = [];
  for (const bad of [["...", ".."], ["....", "....", "...."]]) {
    try {
      isValidCrossword(bad);
      errors.push(JSON.stringify(bad));
    } catch (e: unknown) {
      if (!(e instanceof IllegalArgumentError)) {
        errors.push(JSON.stringify(bad));
      }
    }
  }
  check(number, errors.length === 0, "non-square grids raise IllegalArgumentError");

  number++;
  const letters: unknown[][] = [["a", "b", "c"], ["d", "e", "f"], ["g", "h", "i"]];
  const numbers: unknown[][] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  check(number, isValidCrossword(letters) && isValidCrossword(numbers),
    "any non-'#' cell is white, so letters or numbers work too");

  number++;
  const rng = mulberry32(157);
  const badGrids: string[] = [];
  let validCount = 0;
  let invalidCount = 0;
  for (let round = 0; round < 4000; round++) {
    const n = 1 + nextInt(rng, 8);
    const grid: string[][] = Array.from({ length: n }, () => new Array<string>(n).fill("."));
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        grid[r][c] = rng() < 0.15 ? BLACK : ".";
      }
    }
    if (rng() < 0.8) { // make it symmetric most of the time
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          grid[n - 1 - r][n - 1 - c] = grid[r][c];
        }
      }
    }
    const result = isValidCrossword(grid);
    if (result) {
      validCount++;
    } else {
      invalidCount++;
    }
    if (result !== isValidCrosswordByWords(grid)) {
      badGrids.push(`[${grid.map((row) => row.join("")).join(", ")}]`);
    }
  }
  const ok = badGrids.length === 0 && validCount > 100 && invalidCount > 100;
  check(number, ok, `4000 seeded random grids match the word-extraction oracle (${validCount} valid, `
    + `${invalidCount} invalid) | Bad: ${badGrids.length === 0 ? "[]" : `[${badGrids[0]}]`}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
