/*
 * This problem was asked by Google.
 *
 * Given an array of elements, return the length of the longest subarray
 * where all its elements are distinct.
 *
 * For example, given the array [5, 1, 3, 5, 2, 3, 4, 1], return 5 as the
 * longest subarray of distinct elements is [5, 2, 3, 4, 1]
 */

export {};

/**
 * Sliding window [left, right] that always holds distinct elements. `lastSeen` maps each value to the
 * index where it most recently appeared. When nums[right] was seen at an index inside the current window,
 * jump `left` just past that earlier occurrence; the window is distinct again without ever moving
 * `left` backwards. Works for any element type usable as a Map key (SameValueZero equality).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(k), k = distinct values
 */
function longestDistinctSubarray<T>(nums: readonly T[]): number {
  const lastSeen = new Map<T, number>();
  let left = 0;
  let best = 0;
  for (let right = 0; right < nums.length; right++) {
    const value = nums[right];
    const previous = lastSeen.get(value);
    if (previous !== undefined && previous >= left) {
      left = previous + 1;
    }
    lastSeen.set(value, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}

/** Independent oracle: try every start and extend while elements stay distinct. */
function longestDistinctSubarrayBruteForce<T>(nums: readonly T[]): number {
  let best = 0;
  for (let start = 0; start < nums.length; start++) {
    const seen = new Set<T>();
    for (let i = start; i < nums.length; i++) {
      if (seen.has(nums[i])) {
        break;
      }
      seen.add(nums[i]);
    }
    best = Math.max(best, seen.size);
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

function main(): void {
  const inputs: unknown[][] = [
    [5, 1, 3, 5, 2, 3, 4, 1],
    [],
    [7],
    [1, 1, 1, 1],
    [1, 2, 3, 4], // already all distinct
    [1, 2, 1, 3, 4, 2, 3], // [1, 3, 4, 2]
    [2, 1, 2, 1, 2],
    [1, 2, 3, 1, 2, 3],
    ["a", "b", "a", "c"], // not limited to numbers
  ];
  const expecteds = [5, 0, 1, 1, 4, 4, 2, 3, 3];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = longestDistinctSubarray(inputs[i]);
    check(number, result === expecteds[i], `nums=[${inputs[i].join(", ")}] | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  number++;
  const rng = mulberry32(9);
  const bad: number[][] = [];
  for (let round = 0; round < 500; round++) {
    const nums: number[] = [];
    const length = nextInt(rng, 15);
    for (let i = 0; i < length; i++) {
      nums.push(nextInt(rng, 6));
    }
    if (longestDistinctSubarray(nums) !== longestDistinctSubarrayBruteForce(nums)) {
      bad.push(nums);
    }
  }
  check(number, bad.length === 0, "500 seeded random arrays match the oracle | Bad: ["
    + bad.slice(0, 2).map((nums) => `[${nums.join(", ")}]`).join(", ") + "]");

  // The Java int[] overload is the same generic function in TS (number[] works directly).
  number++;
  check(number, longestDistinctSubarray([5, 1, 3, 5, 2, 3, 4, 1]) === 5 && longestDistinctSubarray([] as number[]) === 0,
    "the int[] overload agrees with the list version");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
