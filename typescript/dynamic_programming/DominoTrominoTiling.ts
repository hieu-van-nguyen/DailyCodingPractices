/*
 * This problem was asked by Wayfair.
 *
 * You are given a 2 x N board, and instructed to completely cover the board
 * with the following shapes:
 *
 * Dominoes, or 2 x 1 rectangles.
 * Trominoes, or L-shapes.
 * For example, if N = 4, here is one possible configuration, where A is a
 * domino, and B and C are trominoes.
 *
 * A B B C
 * A B C C
 * Given an integer N, determine in how many ways this task is possible.
 */

export {};

/**
 * Let f(n) be the number of ways to tile a 2 x n board (dominoes may lie flat or upright, trominoes may be
 * turned any of four ways; the letters A, B, C in the prompt are only labels, so tilings that differ just in
 * the naming are the same). Look at the leftmost column:
 * - an upright domino covers it: f(n - 1) ways for the rest;
 * - two flat dominoes cover the first two columns: f(n - 2);
 * - otherwise a tromino covers it. Its extra cell sticks into column 2, and the cell next to that extra
 *   cell can only be filled by a flat domino sticking out further (or by a closing tromino). The forced shape
 *   is: a tromino, then k >= 0 staggered flat dominoes, then a closing tromino, which fills a 2 x (k + 3)
 *   block in exactly 2 ways (the mirror image), leaving f(n - 3 - k): 2 * (f(n-3) + ... + f(0)).
 *
 * So f(n) = f(n-1) + f(n-2) + 2 * (f(n-3) + ... + f(0)). Subtracting that same formula written for n - 1
 * collapses it to f(n) = 2 * f(n - 1) + f(n - 3), f(0) = 1, f(1) = 1, f(2) = 2, giving 1, 2, 5, 11, 24, 53,
 * 117, ... for n = 1, 2, 3, ...; the prompt's board has f(4) = 11 tilings.
 *
 * n = 0 (an empty board) has exactly one tiling; negative n throws an Error.
 * Results are exact big integers (bigint).
 *
 * Time Complexity: O(n) big-integer additions
 * Space Complexity: O(1) big integers
 */
function countTilings(n: number): bigint {
  if (n < 0) {
    throw new Error("n must not be negative");
  }
  let a = 1n; // f(0)
  let b = 1n; // f(1)
  let c = 2n; // f(2)
  if (n < 3) {
    return n === 0 ? a : n === 1 ? b : c;
  }
  for (let i = 3; i <= n; i++) {
    const next = (c << 1n) + a;
    a = b;
    b = c;
    c = next;
  }
  return c;
}

/** The pieces as lists of [row, column] cells. */
const PIECES: number[][][] = [
  [[0, 0], [1, 0]], // upright domino
  [[0, 0], [0, 1]], // flat domino (one shape: the row it lies in is decided by the position)
  [[0, 0], [0, 1], [1, 0]], // L-trominoes in all four turnings
  [[0, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [1, 1]],
  [[0, 1], [1, 0], [1, 1]],
];

/**
 * Independent oracle: backtracking over the actual board. Take the first empty cell (scanning column by
 * column, top before bottom) and try every piece in every position that covers exactly that cell as its
 * first cell; count the ways to complete the board. (Counts stay far below 2^53 for the sizes tested.)
 */
function countTilingsBySearch(n: number): number {
  const filled: boolean[][] = [new Array<boolean>(n).fill(false), new Array<boolean>(n).fill(false)];
  return search(filled, n);
}

function search(filled: boolean[][], n: number): number {
  let targetRow = -1;
  let targetCol = -1;
  outer: for (let c = 0; c < n; c++) {
    for (let r = 0; r < 2; r++) {
      if (!filled[r][c]) {
        targetRow = r;
        targetCol = c;
        break outer;
      }
    }
  }
  if (targetRow < 0) {
    return 1;
  }
  let total = 0;
  for (const piece of PIECES) {
    const anchor = firstCell(piece);
    const shiftRow = targetRow - anchor[0];
    const shiftCol = targetCol - anchor[1];
    let fits = true;
    for (const cell of piece) {
      const r = cell[0] + shiftRow;
      const c = cell[1] + shiftCol;
      if (r < 0 || r >= 2 || c < 0 || c >= n || filled[r][c]) {
        fits = false;
        break;
      }
    }
    if (!fits) {
      continue;
    }
    for (const cell of piece) {
      filled[cell[0] + shiftRow][cell[1] + shiftCol] = true;
    }
    total += search(filled, n);
    for (const cell of piece) {
      filled[cell[0] + shiftRow][cell[1] + shiftCol] = false;
    }
  }
  return total;
}

/** The cell with the smallest (column, row). */
function firstCell(piece: number[][]): number[] {
  let best = piece[0];
  for (const cell of piece) {
    if (cell[1] < best[1] || (cell[1] === best[1] && cell[0] < best[0])) {
      best = cell;
    }
  }
  return best;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function f(n: number): bigint {
  return countTilings(n);
}

function main(): void {
  const result = countTilings(4);
  check(1, result === 11n, `the prompt's 2 x 4 board | Expected: 11, Got: ${result}`);

  const firstTerms: bigint[] = [1n, 1n, 2n, 5n, 11n, 24n, 53n, 117n];
  let sequence = "[";
  let termsOk = true;
  for (let n = 0; n <= 10; n++) {
    sequence += (n > 0 ? ", " : "") + f(n);
    if (n < firstTerms.length && f(n) !== firstTerms[n]) {
      termsOk = false;
    }
  }
  sequence += "]";
  check(2, termsOk, `the first terms 1, 1, 2, 5, 11, 24, 53, 117 | Got: ${sequence}`);

  let bad = "";
  for (let n = 0; n <= 8; n++) {
    if (f(n) !== BigInt(countTilingsBySearch(n))) {
      bad += `${n} `;
    }
  }
  check(3, bad.length === 0, `n = 0..8 equals exhaustive placement of every piece on the real board | Bad: ${bad}`);

  bad = "";
  for (let n = 3; n < 60; n++) {
    let sum = 0n;
    for (let k = 0; k <= n - 3; k++) {
      sum += f(k);
    }
    if (f(n) !== f(n - 1) + f(n - 2) + (sum << 1n)) {
      bad += `${n} `;
    }
  }
  check(
    4,
    bad.length === 0,
    `the closed recurrence agrees with f(n) = f(n-1) + f(n-2) + 2 * (f(n-3) + ... + f(0)) up to n = 59 | Bad: ${bad}`,
  );

  check(
    5,
    f(0) === 1n && f(1) === 1n && f(2) === 2n,
    "tiny boards: an empty board has one tiling, 2 x 1 one, 2 x 2 two (two upright, two flat)",
  );

  const value = f(1000);
  check(
    6,
    value > 10n ** 300n && value === (f(999) << 1n) + f(997),
    `n = 1000 is an exact ${value.toString().length}-digit integer`,
  );

  try {
    countTilings(-1);
    check(7, false, "n = -1 | Expected: Error");
  } catch (e: unknown) {
    check(7, e instanceof Error, "negative n raises Error");
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
