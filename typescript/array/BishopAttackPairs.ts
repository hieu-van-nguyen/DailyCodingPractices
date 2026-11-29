/*
 * This problem was asked by Google.
 *
 * On our special chessboard, two bishops attack each other if they share
 * the same diagonal. This includes bishops that have another bishop
 * located between them, i.e. bishops can attack through pieces.
 *
 * You are given N bishops, represented as (row, column) tuples on a M by
 * M chessboard. Write a function to count the number of pairs of bishops
 * that attack each other. The ordering of the pair doesn't matter: (1, 2)
 * is considered the same as (2, 1).
 *
 * For example, given M = 5 and the list of bishops:
 *
 * (0, 0)
 * (1, 2)
 * (2, 2)
 * (4, 0)
 *
 * The board would look like this:
 *
 * [b 0 0 0 0]
 * [0 0 b 0 0]
 * [0 0 b 0 0]
 * [0 0 0 0 0]
 * [b 0 0 0 0]
 *
 * You should return 2, since bishops 1 and 3 attack each other, as well as
 * bishops 3 and 4.
 */

export {};

/**
 * Counts the pairs of bishops that share a diagonal. Each bishop is a [row, col] array.
 *
 * Every square on one diagonal (top-left to bottom-right direction) shares the same value of
 * (row - col); every square on the other diagonal direction shares the same value of (row + col).
 * Group bishops by each of those two keys; any two bishops sharing a group attack each other. Within a
 * group of size k, the number of pairs is k choose 2 = k * (k - 1) / 2.
 *
 * Values stay far below 2^53 (counts are bounded by the number of bishops), so number is used for long.
 *
 * Time Complexity: O(n), where n is the number of bishops
 * Space Complexity: O(n), for the diagonal group counts
 */
function countAttackingPairs(bishops: readonly (readonly number[])[]): number {
  const diag1Counts = new Map<number, number>(); // row - col
  const diag2Counts = new Map<number, number>(); // row + col

  for (const bishop of bishops) {
    diag1Counts.set(bishop[0] - bishop[1], (diag1Counts.get(bishop[0] - bishop[1]) ?? 0) + 1);
    diag2Counts.set(bishop[0] + bishop[1], (diag2Counts.get(bishop[0] + bishop[1]) ?? 0) + 1);
  }

  let total = 0;
  for (const count of diag1Counts.values()) {
    total += pairs(count);
  }
  for (const count of diag2Counts.values()) {
    total += pairs(count);
  }
  return total;
}

function pairs(count: number): number {
  return (count * (count - 1)) / 2;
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
  const bishops: number[][] = [[0, 0], [1, 2], [2, 2], [4, 0]];
  const result1 = countAttackingPairs(bishops);
  check(1, result1 === 2, `Prompt example | Expected: 2, Got: ${result1}`);

  const noPairs: number[][] = [[0, 0], [0, 3], [3, 1]];
  const result2 = countAttackingPairs(noPairs);
  check(2, result2 === 0, `No shared diagonals | Expected: 0, Got: ${result2}`);

  const sameDiag: number[][] = [[0, 0], [1, 1], [2, 2], [3, 3]];
  const result3 = countAttackingPairs(sameDiag);
  check(3, result3 === 6, `4 bishops on one diagonal | Expected: 6, Got: ${result3}`);

  check(4, countAttackingPairs([[0, 0]]) === 0, "Single bishop | Expected: 0");
  check(5, countAttackingPairs([]) === 0, "No bishops | Expected: 0");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
