/*
 * This problem was asked by Amazon.
 *
 * Given a sorted array, find the smallest positive integer that is not the
 * sum of a subset of the array.
 *
 * For example, for the input [1, 2, 3, 10], you should return 7.
 *
 * Do this in O(N) time
 */

export {};

// Java used long here; every value in this file stays far below 2^53 (inputs are 32-bit ints, at most a few
// elements in the tests), so plain numbers are exact.

/** Deterministic seeded PRNG in [0, 1) (the stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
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

/** Java-style Arrays.toString. */
function fmt(values: readonly unknown[]): string {
  return `[${values.join(", ")}]`;
}

/**
 * Keep `reach` = the smallest positive integer not yet buildable, i.e. every sum 1..reach-1 can be
 * formed from the elements seen so far. The next element x (sorted, so no later one is smaller) either
 * extends that range or doesn't:
 * - x <= reach: x together with the sums 1..reach-1 reaches every value up to reach - 1 + x, so
 *   reach grows by x;
 * - x > reach: nothing at all can form `reach` (every remaining element is larger), so the
 *   answer is reach.
 * Starting from reach = 1, the final value is the answer. (Java returned a long because the sum of the
 * elements can exceed the int range; a JS number is exact well beyond that.)
 *
 * The array must be sorted ascending and contain no negative numbers (zeros are harmless and ignored);
 * otherwise Error is thrown.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function smallestUnreachableSum(sortedNums: readonly number[]): number {
  let previous = 0;
  for (const x of sortedNums) {
    if (x < 0 || x < previous) {
      throw new Error("array must be sorted ascending and non-negative");
    }
    previous = x;
  }

  let reach = 1;
  for (const x of sortedNums) {
    if (x > reach) {
      break;
    }
    reach += x;
  }
  return reach;
}

/** Independent oracle: build every subset sum, then find the first missing positive integer. */
function smallestUnreachableSumBruteForce(nums: readonly number[]): number {
  const sums = new Set<number>();
  sums.add(0);
  for (const x of nums) {
    const shifted = new Set<number>();
    for (const s of sums) {
      shifted.add(s + x);
    }
    for (const s of shifted) {
      sums.add(s);
    }
  }
  let candidate = 1;
  while (sums.has(candidate)) {
    candidate++;
  }
  return candidate;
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
  const inputs: number[][] = [
    [1, 2, 3, 10],
    [],
    [1],
    [2], // 1 can't be formed
    [1, 1, 1, 1],
    [1, 2, 4, 8],
    [1, 2, 5, 10, 20, 40],
    [1, 3, 6, 10, 11, 15],
    [0, 0, 1, 2],
    [1, 1, 3, 4],
  ];
  const expecteds = [7, 1, 2, 1, 5, 16, 4, 2, 4, 10];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const input = inputs[i] as number[];
    const result = smallestUnreachableSum(input);
    check(number, result === expecteds[i], `nums=${fmt(input)} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  number++;
  const rng = mulberry32(44);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const nums: number[] = [];
    const len = nextInt(rng, 10);
    for (let i = 0; i < len; i++) {
      nums.push(nextInt(rng, 13));
    }
    nums.sort((a, b) => a - b);
    if (smallestUnreachableSum(nums) !== smallestUnreachableSumBruteForce(nums)) {
      bad++;
    }
  }
  check(number, bad === 0, `500 seeded random sorted arrays match the subset-sum oracle | Bad: ${bad}`);

  const badInputs: number[][] = [[3, 1, 2], [-1, 2]];
  for (const badInput of badInputs) {
    number++;
    try {
      smallestUnreachableSum(badInput);
      check(number, false, `${fmt(badInput)} | Expected: IllegalArgumentException`);
    } catch (e: unknown) {
      check(number, e instanceof Error, `invalid input ${fmt(badInput)} raises IllegalArgumentException`);
    }
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
