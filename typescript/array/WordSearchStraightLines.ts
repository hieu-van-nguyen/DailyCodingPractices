/*
 * This problem was asked by Microsoft.
 *
 * Given a 2D matrix of characters and a target word, write a function that
 * returns whether the word can be found in the matrix by going
 * left-to-right, or up-to-down.
 *
 * For example, given the following matrix:
 *
 * [['F', 'A', 'C', 'I'],
 *  ['O', 'B', 'Q', 'P'],
 *  ['A', 'N', 'O', 'B'],
 *  ['M', 'A', 'S', 'S']]
 *
 * and the target word 'FOAM', you should return true, since it's the
 * leftmost column. Similarly, given the target word 'MASS', you should
 * return true, since it's the last row.
 */

export {};

/**
 * Only two directions are allowed -- left-to-right along a row, or top-to-bottom along a column (no
 * reverse, no diagonal) -- so the whole matrix reduces to a set of row-strings and column-strings, and the
 * question becomes a plain substring check against each one.
 *
 * Returns `false` for a matrix with no rows or empty rows. All rows are assumed to have the same
 * length as the first row (a shorter row would yield "undefined" characters in the column strings;
 * the Java version raised ArrayIndexOutOfBoundsException).
 *
 * Time Complexity: O(rows * cols), to build the row/column strings; substring search is linear in
 * string length
 * Space Complexity: O(rows * cols), for the row/column strings
 */
function wordSearch(matrix: string[][], word: string): boolean {
  if (matrix.length === 0 || matrix[0]!.length === 0) {
    return false;
  }

  const rows = matrix.length;
  const cols = matrix[0]!.length;

  for (const row of matrix) {
    if (row.join("").includes(word)) {
      return true;
    }
  }

  for (let c = 0; c < cols; c++) {
    const column: string[] = [];
    for (let r = 0; r < rows; r++) {
      const cell = matrix[r]![c];
      if (cell === undefined) {
        throw new RangeError("index out of bounds");
      }
      column.push(cell);
    }
    if (column.join("").includes(word)) {
      return true;
    }
  }

  return false;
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
  const matrix: string[][] = [
    ["F", "A", "C", "I"],
    ["O", "B", "Q", "P"],
    ["A", "N", "O", "B"],
    ["M", "A", "S", "S"],
  ];

  const words: string[] = [
    "FOAM", // leftmost column, top-to-bottom
    "MASS", // last row, left-to-right
    "ACIP", // not a contiguous straight run
    "MAOF", // 'FOAM' spelled backwards -- must NOT match (no reverse)
    "BQ", // contiguous substring within row 1
    "XYZ", // not present at all
  ];
  const expecteds: boolean[] = [true, true, false, false, true, false];

  for (let i = 0; i < words.length; i++) {
    const result = wordSearch(matrix, words[i]!);
    check(i + 1, result === expecteds[i], `word='${words[i]}' | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
