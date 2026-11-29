/*
 * This problem was asked by Google.
 *
 * You are given an N by M 2D matrix of lowercase letters. Determine the
 * minimum number of columns that can be removed to ensure that each row is
 * ordered from top to bottom lexicographically. That is, the letter at
 * each column is lexicographically later as you go down each row. It does
 * not matter whether each row itself is ordered lexicographically.
 *
 * For example, given the following table:
 *
 * cba
 * daf
 * ghi
 *
 * This is not ordered because of the a in the center. We can remove the
 * second column to make it ordered:
 *
 * ca
 * df
 * gi
 *
 * So your function should return 1, since we only needed to remove 1
 * column.
 *
 * As another example, given the following table:
 *
 * abcdef
 *
 * Your function should return 0, since the rows are already ordered
 * (there's only one row).
 *
 * As another example, given the following table:
 *
 * zyx
 * wvu
 * tsr
 *
 * Your function should return 3, since we would need to remove all the
 * columns to order it.
 */

export {};

/** Like Java's String.charAt: an out-of-range index throws instead of yielding "". */
function charAtStrict(s: string, index: number): number {
  if (index < 0 || index >= s.length) {
    throw new RangeError(`String index out of range: ${index}`);
  }
  return s.charCodeAt(index);
}

/**
 * Each column is independent: a column survives only if, reading it top to bottom, every consecutive pair of
 * rows is non-decreasing (`rows[r][col] <= rows[r + 1][col]`). Any column that violates
 * this at even one row boundary must be removed. (This is a per-column check, not a whole-row lexicographic
 * comparison -- the given examples' first two rows can already compare as sorted strings while an individual
 * column still goes backwards.)
 *
 * The matrix is given as an array of equal-length strings (one per row). Zero or one row needs no deletions.
 * Rows shorter than the first row cause a `RangeError`, as the Python version raises
 * an IndexError.
 *
 * Time Complexity: O(rows * cols)
 * Space Complexity: O(1)
 */
function minColumnDeletions(rows: readonly string[]): number {
  if (rows.length <= 1) {
    return 0;
  }

  const numCols = rows[0].length;
  let removals = 0;

  for (let col = 0; col < numCols; col++) {
    for (let r = 0; r < rows.length - 1; r++) {
      if (charAtStrict(rows[r], col) > charAtStrict(rows[r + 1], col)) {
        removals++;
        break;
      }
    }
  }

  return removals;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function fmt(arr: readonly unknown[]): string {
  return `[${arr.join(", ")}]`;
}

function main(): void {
  const inputs: string[][] = [
    ["cba", "daf", "ghi"],
    ["abcdef"],
    ["zyx", "wvu", "tsr"],
    ["ab", "cd", "ef"], // already fully ordered
    [],
  ];
  const expected: number[] = [1, 0, 3, 0, 0];

  for (let i = 0; i < inputs.length; i++) {
    const result = minColumnDeletions(inputs[i]);
    check(i + 1, result === expected[i],
      `rows=${fmt(inputs[i])} | Expected: ${expected[i]}, Got: ${result}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
