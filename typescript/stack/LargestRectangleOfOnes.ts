/*
 * This question was asked by Google.
 *
 * Given an N by M matrix consisting only of 1's and 0's, find the largest
 * rectangle containing only 1's and return its area.
 *
 * For example, given the following matrix:
 *
 * [[1, 0, 0, 0],
 *  [1, 0, 1, 1],
 *  [1, 0, 1, 1],
 *  [0, 1, 0, 0]]
 *
 * Return 4
 */

export {};

/**
 * Monotonic stack of (start index, height) with increasing heights. When a shorter bar arrives, every taller
 * bar on the stack ends here: pop it and measure the rectangle of its height spanning from its start to the
 * current position, then let the shorter bar inherit the popped bar's start (it extends that far left). A
 * sentinel 0 at the end flushes the stack. The input array is not modified.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function largestRectangleInHistogram(heights: readonly number[]): number {
  let best = 0;
  const stack: [number, number][] = [];
  for (let i = 0; i <= heights.length; i++) {
    const height = i === heights.length ? 0 : heights[i];
    let start = i;
    while (stack.length > 0 && stack[stack.length - 1][1] >= height) {
      const popped = stack.pop() as [number, number];
      start = popped[0];
      best = Math.max(best, popped[1] * (i - start));
    }
    stack.push([start, height]);
  }
  return best;
}

/**
 * Treat each row as the floor of a histogram: heights[c] is the number of consecutive 1s ending at the current
 * row in column c. The largest all-1s rectangle has its bottom edge on some row, so the answer is the best
 * histogram rectangle over all rows. An empty matrix (or one with empty rows) gives 0.
 *
 * Time Complexity: O(rows * cols)
 * Space Complexity: O(cols)
 */
function largestRectangle(matrix: readonly (readonly number[])[]): number {
  if (matrix.length === 0 || matrix[0].length === 0) {
    return 0;
  }
  const heights: number[] = new Array<number>(matrix[0].length).fill(0);
  let best = 0;
  for (const row of matrix) {
    for (let c = 0; c < row.length; c++) {
      heights[c] = row[c] === 1 ? heights[c] + 1 : 0;
    }
    best = Math.max(best, largestRectangleInHistogram(heights));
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

/** Java Arrays.deepToString for int[][]. */
function deepFmt(matrix: readonly (readonly number[])[]): string {
  return "[" + matrix.map((row) => "[" + row.join(", ") + "]").join(", ") + "]";
}

function main(): void {
  const matrices: number[][][] = [
    [[1, 0, 0, 0],
     [1, 0, 1, 1],
     [1, 0, 1, 1],
     [0, 1, 0, 0]], // the 2x2 block beats the 3x1 column
    [[1, 1, 1, 1, 1]], // one wide row
    [[1], [1], [1], [1], [1], [1]], // tall thin rectangle
    [[0, 0], [0, 0]],
    [[1, 1], [1, 1]],
    [],
    [[1, 0, 1, 0, 0],
     [1, 0, 1, 1, 1],
     [1, 1, 1, 1, 1],
     [1, 0, 0, 1, 0]], // the classic: 2x3 block
    [[1, 1, 0], [1, 1, 1], [0, 1, 1]],
  ];
  const expecteds: number[] = [4, 5, 6, 0, 4, 0, 6, 4];

  let number = 0;
  for (let t = 0; t < matrices.length; t++) {
    number++;
    const matrix = matrices[t];
    const snapshot = matrix.map((row) => row.slice());
    const result = largestRectangle(matrix);
    const ok = result === expecteds[t] && JSON.stringify(matrix) === JSON.stringify(snapshot);
    check(number, ok, `matrix=${deepFmt(matrix)} | Expected: ${expecteds[t]}, Got: ${result}`);
  }

  number++;
  const histogram = largestRectangleInHistogram([2, 1, 5, 6, 2, 3]);
  check(number, histogram === 10, `histogram [2,1,5,6,2,3] | Expected: 10, Got: ${histogram}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
