/*
 * This problem was asked by Facebook.
 *
 * Given an N by N matrix, rotate it by 90 degrees clockwise.
 *
 * For example, given the following matrix:
 *
 * [[1, 2, 3],
 *  [4, 5, 6],
 *  [7, 8, 9]]
 *
 * you should return:
 *
 * [[7, 4, 1],
 *  [8, 5, 2],
 *  [9, 6, 3]]
 *
 * Follow-up: What if you couldn't use any extra space?
 */

export {};

/** Java-style Arrays.deepToString for number[][]. */
function fmt(matrix: readonly (readonly number[])[]): string {
  return `[${matrix.map((row) => `[${row.join(", ")}]`).join(", ")}]`;
}

function sameMatrix(a: readonly (readonly number[])[], b: readonly (readonly number[])[]): boolean {
  return a.length === b.length
    && a.every((row, i) => {
      const other = b[i] as readonly number[];
      return row.length === other.length && row.every((v, j) => v === other[j]);
    });
}

/**
 * With extra space: reading the original column by column from the bottom row up gives each new row
 * (new[c][r] = old[rows - 1 - r][c]). The input is not modified. Works for any rectangular matrix
 * (the result is cols x rows); an empty matrix gives an empty matrix.
 *
 * Throws Error if the rows have different lengths.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n^2)
 */
function rotateClockwise(matrix: number[][]): number[][] {
  const rows = matrix.length;
  if (rows === 0) {
    return [];
  }
  const cols = (matrix[0] as number[]).length;
  for (const row of matrix) {
    if (row.length !== cols) {
      throw new Error("all rows must have the same length");
    }
  }
  const result: number[][] = Array.from({ length: cols }, () => new Array<number>(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      (result[c] as number[])[r] = (matrix[rows - 1 - r] as number[])[c] as number;
    }
  }
  return result;
}

/**
 * Follow-up, no extra space: rotate one square "ring" at a time. For each position (i, j) on the top edge
 * of a ring, move four cells around the ring in a cycle (top <- left <- bottom <- right <- top),
 * using a single temporary variable. Each ring layer is handled independently, working from the outside in.
 *
 * Mutates `matrix` and returns it. Throws Error if the matrix is not square.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(1)
 */
function rotateClockwiseInPlace(matrix: number[][]): number[][] {
  const n = matrix.length;
  for (const row of matrix) {
    if (row.length !== n) {
      throw new Error("matrix must be square");
    }
  }
  const m = (r: number): number[] => matrix[r] as number[];
  for (let layer = 0; layer < Math.trunc(n / 2); layer++) {
    const first = layer;
    const last = n - 1 - layer;
    for (let i = first; i < last; i++) {
      const offset = i - first;
      const top = m(first)[i] as number;
      m(first)[i] = m(last - offset)[first] as number; // left   -> top
      m(last - offset)[first] = m(last)[last - offset] as number; // bottom -> left
      m(last)[last - offset] = m(i)[last] as number; // right  -> bottom
      m(i)[last] = top; // top    -> right
    }
  }
  return matrix;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function copyOf(matrix: number[][]): number[][] {
  return matrix.map((row) => row.slice());
}

function main(): void {
  const matrices: number[][][] = [
    [[1, 2, 3], [4, 5, 6], [7, 8, 9]],
    [[1]],
    [[1, 2], [3, 4]],
    [],
    [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16]],
    [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10], [11, 12, 13, 14, 15], [16, 17, 18, 19, 20], [21, 22, 23, 24, 25]],
  ];
  const expecteds: number[][][] = [
    [[7, 4, 1], [8, 5, 2], [9, 6, 3]],
    [[1]],
    [[3, 1], [4, 2]],
    [],
    [[13, 9, 5, 1], [14, 10, 6, 2], [15, 11, 7, 3], [16, 12, 8, 4]],
    [[21, 16, 11, 6, 1], [22, 17, 12, 7, 2], [23, 18, 13, 8, 3], [24, 19, 14, 9, 4], [25, 20, 15, 10, 5]],
  ];

  let number = 0;
  for (let i = 0; i < matrices.length; i++) {
    number++;
    const matrix = matrices[i] as number[][];
    const expected = expecteds[i] as number[][];
    const snapshot = copyOf(matrix);
    const result = rotateClockwise(matrix);
    const ok = sameMatrix(result, expected) && sameMatrix(matrix, snapshot);
    check(number, ok, `copy version, n=${matrix.length} | Expected: ${fmt(expected)}, Got: ${fmt(result)}`);
  }

  for (let i = 0; i < matrices.length; i++) {
    number++;
    const expected = expecteds[i] as number[][];
    const target = copyOf(matrices[i] as number[][]);
    const result = rotateClockwiseInPlace(target);
    const ok = sameMatrix(result, expected) && result === target;
    check(number, ok, `in-place version, n=${(matrices[i] as number[][]).length} (same object returned) | Expected: ${fmt(expected)}, Got: ${fmt(result)}`);
  }

  // Four quarter-turns must give back the original.
  number++;
  const original = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
  const turned = copyOf(original);
  for (let i = 0; i < 4; i++) {
    rotateClockwiseInPlace(turned);
  }
  check(number, sameMatrix(turned, original), `four in-place rotations restore the matrix | Got: ${fmt(turned)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
