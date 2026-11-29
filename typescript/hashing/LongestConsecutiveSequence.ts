/*
 * This problem was asked by Microsoft.
 *
 * Given an unsorted array of integers, find the length of the longest
 * consecutive elements sequence.
 *
 * For example, given [100, 4, 200, 1, 3, 2], the longest consecutive
 * element sequence is [1, 2, 3, 4]. Return its length: 4.
 *
 * Your algorithm should run in O(n) complexity.
 *
 * This problem was asked by Facebook.
 *
 * Given a list of integers L, find the maximum length of a sequence of consecutive numbers that can be formed using elements from L.
 *
 * For example, given L = [5, 2, 99, 3, 4, 1, 100], return 5 as we can build a sequence [1, 2, 3, 4, 5] which has length 5.
 */

export {};

const INT_MAX = 2147483647;
const INT_MIN = -2147483648;

/**
 * Put every number in a set for O(1) membership checks, then only start counting a run from numbers that
 * are the start of a run (i.e. num - 1 is not in the set). Without that guard, every member of a
 * run of length k would independently walk the whole run, degrading to O(n^2) in the worst case (e.g. a
 * fully consecutive input) despite looking like an O(n) algorithm. JS numbers are doubles, so the probes
 * for num - 1 and num + 1 cannot overflow at the int limits (no 32-bit wrap is applied).
 *
 * Time Complexity: O(n) -- each number is the start of a walked run at most once across the whole function
 * Space Complexity: O(n), for the set
 */
function longestConsecutive(nums: number[]): number {
  const numSet = new Set<number>(nums);
  let longest = 0;
  for (const num of numSet) {
    if (!numSet.has(num - 1)) {
      let length = 1;
      let current = num;
      while (numSet.has(current + 1)) {
        current++;
        length++;
      }
      longest = Math.max(longest, length);
    }
  }
  return longest;
}

/** Independent oracle: sort the distinct values and take the longest run of +1 steps. */
function longestConsecutiveBySorting(nums: number[]): number {
  const distinct = [...new Set<number>(nums)].sort((x, y) => x - y);
  let best = distinct.length === 0 ? 0 : 1;
  let run = best;
  let previous: number | null = null;
  for (const current of distinct) {
    if (previous !== null) {
      run = current === previous + 1 ? run + 1 : 1;
      best = Math.max(best, run);
    }
    previous = current;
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

/** mulberry32 seeded PRNG returning values in [0, 1). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function main(): void {
  const inputs: number[][] = [
    [100, 4, 200, 1, 3, 2],
    [],
    [1],
    [1, 2, 0, 1],                          // duplicates don't inflate the count
    [9, 1, 4, 7, 3, -1, 0, 5, 8, -1, 6],   // -1..1 is a 3-run; 3..9 is a 7-run
    [5, 4, 3, 2, 1],                       // already consecutive, unordered input
  ];
  const expecteds = [4, 0, 1, 3, 7, 5];
  for (let i = 0; i < inputs.length; i++) {
    const result = longestConsecutive(inputs[i]);
    check(i + 1, result === expecteds[i], `nums=[${inputs[i].join(", ")}] | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  // --- second prompt: the same problem (p373) ---
  const result = longestConsecutive([5, 2, 99, 3, 4, 1, 100]);
  check(7, result === 5, `second prompt: [5, 2, 99, 3, 4, 1, 100] builds 1..5 | Expected: 5, Got: ${result}`);

  const rand = mulberry32(373);
  const nextInt = (n: number): number => Math.floor(rand() * n);
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    const nums: number[] = new Array<number>(nextInt(19));
    for (let i = 0; i < nums.length; i++) {
      nums[i] = nextInt(25) - 12;
    }
    if (longestConsecutive(nums) !== longestConsecutiveBySorting(nums)) {
      bad++;
    }
  }
  check(8, bad === 0, `2000 seeded random lists (duplicates, negatives) match the sorting method | Bad: ${bad}`);

  check(9, longestConsecutive([INT_MAX, INT_MIN, INT_MAX - 1]) === 2
      && longestConsecutive([INT_MIN, INT_MIN + 1, INT_MIN + 2]) === 3,
    "extreme int values do not overflow when probing num - 1 and num + 1");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
