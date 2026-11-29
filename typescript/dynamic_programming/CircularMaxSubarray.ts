/*
 * This problem was asked by Facebook.
 *
 * Given a circular array, compute its maximum subarray sum in O(n) time. A
 * subarray can be empty, and in this case the sum is 0.
 *
 * For example, given [8, -1, 3, 4], return 15 as we choose the numbers 3,
 * 4, and 8 where the 8 is obtained from wrapping around.
 *
 * Given [-4, 5, 1, 0], return 6 as we choose the numbers 5 and 1
 */

export {};

/**
 * A best circular subarray is either an ordinary one, or one that wraps around the ends; the elements it
 * leaves out form an ordinary contiguous block in the middle. Maximising the wrapped sum is therefore
 * total - (minimum ordinary subarray sum). So run Kadane twice, once for the maximum and once for the
 * minimum, with empty subarrays allowed (each starts from 0), and take max(maxSum, total - minSum).
 *
 * Empty is allowed, so the answer is never negative: with all-negative input the minimum block is the
 * whole array and the wrapped candidate is 0, matching the empty subarray. A subarray never uses an element
 * twice, since it excludes the (possibly empty) middle block.
 *
 * Sums stay far below 2^53 for any realistic input length, so plain numbers are exact (Java used long).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function maxCircularSubarraySum(nums: number[]): number {
  let total = 0;
  let maxEnding = 0;
  let minEnding = 0;
  let maxSum = 0;
  let minSum = 0;
  for (const x of nums) {
    total += x;
    maxEnding = Math.max(0, maxEnding + x);
    minEnding = Math.min(0, minEnding + x);
    maxSum = Math.max(maxSum, maxEnding);
    minSum = Math.min(minSum, minEnding);
  }
  return Math.max(maxSum, total - minSum);
}

/** Independent oracle: every start and every length 0..n, wrapping with modulo. */
function maxCircularSubarraySumBruteForce(nums: number[]): number {
  const n = nums.length;
  let best = 0;
  for (let start = 0; start < n; start++) {
    let running = 0;
    for (let length = 0; length < n; length++) {
      running += nums[(start + length) % n];
      best = Math.max(best, running);
    }
  }
  return best;
}

// --- Test Suite ---

/** Seeded PRNG (stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function fmt(arr: number[]): string {
  return `[${arr.join(", ")}]`;
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const inputs: number[][] = [
    [8, -1, 3, 4],
    [-4, 5, 1, 0],
    [-3, -1, -2], // empty subarray beats any negative one
    [],
    [5],
    [-5],
    [1, 2, 3], // the whole circle
    [5, -3, 5], // wraps: 5 + 5
    [3, -2, 2, -3],
    [-2, 4, -5, 4, -5, 9, 4], // 9 + 4 + (wrap) 4 + ... hand-checked below
  ];
  const expecteds: number[] = [15, 6, 0, 0, 5, 0, 6, 10, 3, 15];

  let testNumber = 0;
  for (let i = 0; i < inputs.length; i++) {
    testNumber++;
    const result = maxCircularSubarraySum(inputs[i]);
    check(testNumber, result === expecteds[i], `nums=${fmt(inputs[i])} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  testNumber++;
  const rng = mulberry32(15);
  let bad = 0;
  for (let round = 0; round < 600; round++) {
    const nums: number[] = new Array<number>(nextInt(rng, 11)).fill(0);
    for (let i = 0; i < nums.length; i++) {
      nums[i] = nextInt(rng, 13) - 6;
    }
    if (maxCircularSubarraySum(nums) !== maxCircularSubarraySumBruteForce(nums)) {
      bad++;
    }
  }
  check(testNumber, bad === 0, `600 seeded random arrays match the circular brute force | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
