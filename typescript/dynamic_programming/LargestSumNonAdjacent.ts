/*
 * This problem was asked by Airbnb.
 *
 * Given a list of integers, write a function that returns the largest sum of
 * non-adjacent numbers. Numbers can be 0 or negative.
 *
 * For example, [2, 4, 6, 2, 5] should return 13, since we pick 2, 6, and 5.
 * [5, 1, 1, 5] should return 10, since we pick 5 and 5.
 *
 * Follow-up: Can you do this in O(N) time and constant space?
 *
 * Design note: picking zero numbers is a valid (empty) selection, so an
 * all-negative input returns 0 rather than the least-negative element.
 */

export {};

/**
 * Classic "house robber" recurrence, kept to two rolling variables instead of a dp array to satisfy the O(N)
 * time / O(1) space follow-up:
 * - incl = best sum of a selection that ends by taking the current number
 * - excl = best sum of a selection that skips the current number
 *
 * Both start at 0, which is what allows the empty selection (and thus a result of 0 for all-negative
 * inputs). Java held the sums in a long; here plain numbers are exact as long as every sum stays below
 * 2^53, which holds for 32-bit inputs unless the array has more than about 4 million elements.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function largestSumNonAdjacent(nums: number[]): number {
  let incl = 0;
  let excl = 0;

  for (const num of nums) {
    const newIncl = excl + num;
    excl = Math.max(incl, excl);
    incl = newIncl;
  }

  return Math.max(incl, excl);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function fmt(items: number[]): string {
  return `[${items.join(", ")}]`;
}

function main(): void {
  const inputs: number[][] = [
    [2, 4, 6, 2, 5],
    [5, 1, 1, 5],
    [],
    [-1, -2, -3], // all negative -> empty selection wins
    [0, 0, 0],
    [5],
    [3, -5, 3, -5, 3], // negatives force skipping alternates anyway
  ];
  const expected: number[] = [13, 10, 0, 0, 0, 5, 9];

  for (let i = 0; i < inputs.length; i++) {
    const result = largestSumNonAdjacent(inputs[i]);
    check(i + 1, result === expected[i], `Input: ${fmt(inputs[i])} | Expected: ${expected[i]}, Got: ${result}`);
  }

  const intMax = 2147483647;
  const big = largestSumNonAdjacent([intMax, 0, intMax]);
  check(
    inputs.length + 1,
    big === 2 * intMax,
    `sums beyond the int range are exact | Expected: ${2 * intMax}, Got: ${big}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
