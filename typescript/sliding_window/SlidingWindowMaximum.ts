/*
 * This problem was asked by Google.
 *
 * Given an array of integers and a number k, where 1 <= k <= length of the
 * array, compute the maximum values of each subarray of length k.
 *
 * For example, given array = [10, 5, 2, 7, 8, 7] and k = 3, we should get:
 * [10, 7, 8, 8], since:
 *
 * 10 = max(10, 5, 2)
 * 7 = max(5, 2, 7)
 * 8 = max(2, 7, 8)
 * 8 = max(7, 8, 7)
 *
 * Do this in O(n) time and O(k) space. You can modify the input array
 * in-place and you do not need to store the results. You can simply print
 * them out as you compute them.
 */

export {};

/**
 * Monotonic decreasing deque of indices: before adding the current index, pop from the back any indices
 * whose values are <= the current value (they can never be the max again while the current value is in
 * the window). Pop from the front any index that has fallen out of the window (done before the push, so at most k indices are ever held). The front of the deque is
 * always the max for the current window. The deque is a small circular buffer of capacity k, so the working
 * space really is O(k).
 *
 * Returns an empty array for an empty input, k <= 0, or k larger than the array.
 *
 * Time Complexity: O(n) - each index is pushed and popped at most once
 * Space Complexity: O(k) working space (the deque holds at most k indices); the returned array is
 * O(n-k+1) and not counted toward the problem's O(k) bound
 */
function slidingWindowMaximum(nums: readonly number[], k: number): number[] {
  if (nums.length === 0 || k <= 0 || k > nums.length) {
    return [];
  }

  const window: number[] = new Array<number>(k).fill(0); // circular buffer of indices, values in decreasing order
  let head = 0;
  let size = 0;
  const result: number[] = new Array<number>(nums.length - k + 1).fill(0);

  for (let i = 0; i < nums.length; i++) {
    if (size > 0 && (window[head] as number) <= i - k) {
      // front index has fallen out of the window
      head = (head + 1) % k;
      size--;
    }
    while (size > 0 && (nums[window[(head + size - 1) % k] as number] as number) <= (nums[i] as number)) {
      size--;
    }
    window[(head + size) % k] = i;
    size++;

    if (i >= k - 1) {
      result[i - k + 1] = nums[window[head] as number] as number;
    }
  }

  return result;
}

/** Independent oracle: scan every window. */
function slidingWindowMaximumBruteForce(nums: readonly number[], k: number): number[] {
  if (nums.length === 0 || k <= 0 || k > nums.length) {
    return [];
  }
  const result: number[] = new Array<number>(nums.length - k + 1).fill(0);
  for (let start = 0; start < result.length; start++) {
    let max = nums[start] as number;
    for (let i = start + 1; i < start + k; i++) {
      max = Math.max(max, nums[i] as number);
    }
    result[start] = max;
  }
  return result;
}

// --- Test Suite ---

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function fmt(values: readonly number[]): string {
  return `[${values.join(", ")}]`;
}

function sameArray(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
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
    [10, 5, 2, 7, 8, 7],
    [1, 2, 3, 4, 5],
    [5, 4, 3, 2, 1],
    [9],
    [4, 4, 4, 4],
    [1, 3, -1, -3, 5, 3, 6, 7],
  ];
  const ks = [3, 1, 5, 1, 2, 3];
  const expecteds: number[][] = [[10, 7, 8, 8], [1, 2, 3, 4, 5], [5], [9], [4, 4, 4], [3, 3, 5, 5, 6, 7]];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const input = inputs[i] as number[];
    const expected = expecteds[i] as number[];
    const result = slidingWindowMaximum(input.slice(), ks[i] as number);
    check(
      number,
      sameArray(result, expected),
      `Input: ${fmt(input)}, k=${ks[i]} | Expected: ${fmt(expected)}, Got: ${fmt(result)}`,
    );
  }

  // Extra (Java): degenerate arguments return an empty array.
  number++;
  check(
    number,
    slidingWindowMaximum([], 3).length === 0 &&
      slidingWindowMaximum([1, 2], 0).length === 0 &&
      slidingWindowMaximum([1, 2], 3).length === 0,
    "empty input, k <= 0 and k > n give an empty result",
  );

  // Extra (Java): seeded random arrays match the brute-force oracle (including negatives and extremes).
  number++;
  const rng = mulberry32(71);
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    const nums: number[] = [];
    const len = 1 + nextInt(rng, 20);
    for (let i = 0; i < len; i++) {
      nums.push(nextInt(rng, 9) - 4);
    }
    if (round % 50 === 0) {
      nums[0] = -2147483648;
      nums[nums.length - 1] = 2147483647;
    }
    const k = 1 + nextInt(rng, nums.length);
    if (!sameArray(slidingWindowMaximum(nums, k), slidingWindowMaximumBruteForce(nums, k))) {
      bad++;
    }
  }
  check(number, bad === 0, `1000 seeded random arrays match the brute-force oracle | Bad: ${bad}`);

  // Extra (Java): large input runs in linear time.
  number++;
  const n = 1_000_000;
  const big: number[] = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    big[i] = (i * 7919) % 10007; // i * 7919 < 2^53, so number is exact
  }
  const maxima = slidingWindowMaximum(big, 1000);
  const firstWindow = slidingWindowMaximumBruteForce(big.slice(0, 1000), 1000);
  const lastWindow = slidingWindowMaximumBruteForce(big.slice(n - 1000, n), 1000);
  check(
    number,
    maxima.length === n - 999 &&
      maxima[0] === firstWindow[0] &&
      maxima[maxima.length - 1] === lastWindow[0],
    `${n} elements with a window of 1000 (first and last windows checked)`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
