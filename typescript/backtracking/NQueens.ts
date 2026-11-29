/*
 * This problem was asked by Microsoft.
 *
 * You have an N by N board. Write a function that, given N, returns the
 * number of possible arrangements of the board where N queens can be placed
 * on the board without threatening each other, i.e. no two queens share the
 * same row, column, or diagonal.
 */

export {};

/**
 * Backtracking, placing one queen per row. Since no two queens can share a row by construction, only columns
 * and the two diagonal directions need to be tracked; a queen at (row, col) lies on the diagonal (row - col)
 * and anti-diagonal (row + col), so a boolean flag array for each gives O(1) conflict checks.
 * Returns 0 when n <= 0.
 *
 * Counts are plain numbers (Java used long): every count here stays far below 2^53.
 *
 * Time Complexity: O(n!) worst case (bounded further by pruning)
 * Space Complexity: O(n) for the tracking arrays and recursion stack
 */
function countNQueens(n: number): number {
  if (n <= 0) {
    return 0;
  }
  const columns: boolean[] = new Array<boolean>(n).fill(false);
  const diagonals: boolean[] = new Array<boolean>(2 * n - 1).fill(false);
  const antiDiagonals: boolean[] = new Array<boolean>(2 * n - 1).fill(false);
  return backtrack(0, n, columns, diagonals, antiDiagonals);
}

function backtrack(row: number, n: number, columns: boolean[], diagonals: boolean[], antiDiagonals: boolean[]): number {
  if (row === n) {
    return 1;
  }
  let count = 0;
  for (let col = 0; col < n; col++) {
    const diag = row - col + n - 1; // shifted so the index is non-negative
    const antiDiag = row + col;
    if (columns[col] || diagonals[diag] || antiDiagonals[antiDiag]) {
      continue;
    }
    columns[col] = true;
    diagonals[diag] = true;
    antiDiagonals[antiDiag] = true;

    count += backtrack(row + 1, n, columns, diagonals, antiDiagonals);

    columns[col] = false;
    diagonals[diag] = false;
    antiDiagonals[antiDiag] = false;
  }
  return count;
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
  const cases: [number, number][] = [[1, 1], [2, 0], [3, 0], [4, 2], [5, 10], [8, 92]];
  for (let i = 0; i < cases.length; i++) {
    const n = cases[i]![0];
    const expected = cases[i]![1];
    const result = countNQueens(n);
    check(i + 1, result === expected, `n=${n} | Expected: ${expected}, Got: ${result}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
