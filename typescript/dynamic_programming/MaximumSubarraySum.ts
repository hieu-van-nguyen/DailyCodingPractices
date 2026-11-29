/*
 * This problem was asked by Amazon.
 *
 * Given an array of numbers, find the maximum sum of any contiguous
 * subarray of the array.
 *
 * For example, given the array [34, -50, 42, 14, -5, 86], the maximum sum
 * would be 137, since we would take elements 42, 14, -5, and 86.
 *
 * Given the array [-5, -1, -8, -9], the maximum sum would be 0, since we
 * would not take any elements.
 *
 * Do this in O(N) time.
 */

export {};

/**
 * Kadane's algorithm, with the empty subarray (sum 0) always available as a fallback per this problem's
 * variant: at each position, either extend the best running subarray ending at the previous position, or --
 * if that running sum has gone negative -- abandon it and start fresh from 0 rather than from the current
 * element, since even a single-element subarray isn't required to be taken. Sums are accumulated in a plain
 * number (Java used a long; for 32-bit elements the sum is exact below 2^53, i.e. for up to about 2^21
 * elements of maximum magnitude).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function maxSubarraySum(nums: readonly number[]): number {
  let best = 0;
  let current = 0;
  for (const num of nums) {
    current = Math.max(0, current + num);
    best = Math.max(best, current);
  }
  return best;
}

/** Independent oracle: try every contiguous subarray (including the empty one). */
function bruteForce(nums: readonly number[]): number {
  let best = 0;
  for (let i = 0; i < nums.length; i++) {
    let sum = 0;
    for (let j = i; j < nums.length; j++) {
      sum += nums[j];
      best = Math.max(best, sum);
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

/** Small seeded PRNG (the stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a: number = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t: number = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function fmt(list: readonly number[]): string {
  return `[${list.join(", ")}]`;
}

function main(): void {
  const inputs: number[][] = [
    [34, -50, 42, 14, -5, 86],
    [-5, -1, -8, -9],
    [],
    [5],
    [-5],
    [1, 2, 3, 4],
  ];
  const expecteds: number[] = [137, 0, 0, 5, 0, 10];

  for (let i = 0; i < inputs.length; i++) {
    const result: number = maxSubarraySum(inputs[i]);
    check(i + 1, result === expecteds[i], `Input: ${fmt(inputs[i])} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  const rng: () => number = mulberry32(7);
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    const nums: number[] = new Array<number>(nextInt(rng, 12)).fill(0);
    for (let i = 0; i < nums.length; i++) {
      nums[i] = nextInt(rng, 41) - 20;
    }
    if (maxSubarraySum(nums) !== bruteForce(nums)) {
      bad++;
    }
  }
  check(7, bad === 0, `2000 seeded random arrays match the O(n^2) subarray enumeration | Mismatches: ${bad}`);

  const huge: number[] = new Array<number>(100000).fill(2147483647);
  check(8, maxSubarraySum(huge) === 100000 * 2147483647,
    `sums far beyond the int range are accumulated beyond 32 bits | Got: ${maxSubarraySum(huge)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
