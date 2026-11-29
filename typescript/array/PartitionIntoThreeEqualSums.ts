/*
 * This problem was asked by Facebook.
 *
 * Given a list of strictly positive integers, partition the list into 3 contiguous partitions which each sum up to the same value. If not possible, return null.
 *
 * For example, given the following list:
 *
 * ```python
 * [3, 5, 8, 0, 8]
 * ```
 *
 * Return the following 3 partitions:
 *
 * ```python
 * [[3, 5],
 *  [8, 0],
 *  [8]]
 * ```
 *
 * Which each add up to 8.
 */

export {};

function slice(nums: number[], from: number, to: number): number[] {
  const out: number[] = [];
  for (let i = from; i < to; i++) {
    out.push(nums[i]);
  }
  return out;
}

/**
 * One third of the total, T, must be a whole number, and the first partition ends where the running (prefix) sum
 * reaches T and the second where it reaches 2T; the rest then sums to T automatically. Scan once, recording the
 * LAST index at which the prefix sum equals T and the last one at which it equals 2T. Taking the last cut points
 * keeps any zeros with the partition before them, which is how the prompt's answer is laid out ([8, 0] rather
 * than [8] and [0, 8]). With a positive total the prefix sums never decrease, so the first cut always lies before
 * the second, and because the grand total 3T exceeds 2T there is always something left for the third partition.
 *
 * The prompt says "strictly positive" but its own example contains a 0, so non-negative integers are
 * accepted (negative numbers throw an Error). When the whole array sums to zero (all zeros) any
 * three non-empty parts work; the first two elements and the rest are returned, if there are at least three
 * elements. Otherwise returns `null` (the prompt's "null"), including arrays shorter than
 * three, where three non-empty partitions cannot exist. Java accumulated the total in a long; a number is exact
 * here because the sums stay far below 2^53.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n) for the returned slices
 */
function partitionInThree(nums: number[]): number[][] | null {
  for (const x of nums) {
    if (x < 0) {
      throw new Error("nums must be non-negative integers");
    }
  }
  const n = nums.length;
  let total = 0;
  for (const x of nums) {
    total += x;
  }
  if (n < 3 || total % 3 !== 0) {
    return null;
  }
  const target = total / 3;
  if (target === 0) {
    return [slice(nums, 0, 1), slice(nums, 1, 2), slice(nums, 2, n)];
  }
  let firstCut = -1;
  let secondCut = -1;
  let running = 0;
  for (let index = 0; index < n; index++) {
    running += nums[index];
    if (running === target) {
      firstCut = index;
    } else if (running === 2 * target) {
      secondCut = index;
    }
  }
  if (firstCut === -1 || secondCut === -1) {
    return null;
  }
  return [slice(nums, 0, firstCut + 1), slice(nums, firstCut + 1, secondCut + 1), slice(nums, secondCut + 1, n)];
}

function sum(nums: number[], from: number, to: number): number {
  let s = 0;
  for (let i = from; i < to; i++) {
    s += nums[i];
  }
  return s;
}

/** Independent oracle: try every pair of cut points. */
function canPartitionByBruteForce(nums: number[]): boolean {
  const n = nums.length;
  for (let i = 1; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = sum(nums, 0, i);
      if (a === sum(nums, i, j) && a === sum(nums, j, n)) {
        return true;
      }
    }
  }
  return false;
}

// --- Test Suite ---

/** Java-style Arrays.toString / List.toString (null prints as "null"). */
function fmt(v: unknown): string {
  if (Array.isArray(v)) {
    return `[${v.map(fmt).join(", ")}]`;
  }
  return String(v);
}

/** Deterministic seeded PRNG (the stream differs from java.util.Random). */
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

function nextInt(rand: () => number, n: number): number {
  return Math.floor(rand() * n);
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Structural equality of two (possibly null) lists of lists. */
function sameLists(a: number[][] | null, b: number[][] | null): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Null, or exactly three non-empty contiguous parts of equal sum that concatenate back to nums. */
function valid(nums: number[], result: number[][] | null): boolean {
  if (result === null) {
    return true;
  }
  if (result.length !== 3) {
    return false;
  }
  const joined: number[] = [];
  const sums = [0, 0, 0];
  for (let p = 0; p < 3; p++) {
    if (result[p].length === 0) {
      return false;
    }
    for (const x of result[p]) {
      sums[p] += x;
    }
    joined.push(...result[p]);
  }
  return sums[0] === sums[1] && sums[1] === sums[2] && JSON.stringify(joined) === JSON.stringify(nums);
}

function main(): void {
  const result = partitionInThree([3, 5, 8, 0, 8]);
  check(1, result !== null && sameLists(result, [[3, 5], [8, 0], [8]]), `prompt example | Got: ${fmt(result)}`);

  const inputs: number[][] = [
    [1, 1, 1],
    [1, 2, 3],
    [2, 2, 2, 2],
    [],
    [9],
    [3, 3],
    [1, 2, 1, 2, 1, 2],
    [6, 3, 4, 5],
    [6, 3, 3, 6],
    [4, 4, 4],
    [1, 1, 2, 0, 2],
    [0, 0, 0],
    [0, 0, 0, 0, 0],
    [0, 5, 0, 5, 0, 5, 0],
    [5, 5, 5, 5, 5, 5, 5, 5, 5],
  ];
  const expected: (number[][] | null)[] = [
    [[1], [1], [1]],
    null,
    null,
    null,
    null,
    null,
    [[1, 2], [1, 2], [1, 2]],
    null,
    [[6], [3, 3], [6]],
    [[4], [4], [4]],
    [[1, 1], [2, 0], [2]],
    [[0], [0], [0]],
    [[0], [0], [0, 0, 0]],
    [[0, 5, 0], [5, 0], [5, 0]],
    [[5, 5, 5], [5, 5, 5], [5, 5, 5]],
  ];
  let number = 1;
  for (let c = 0; c < inputs.length; c++) {
    number++;
    const nums = inputs[c];
    const got = partitionInThree(nums);
    const want = expected[c];
    const same = sameLists(want, got);
    const ok = same && valid(nums, got) && (got !== null) === canPartitionByBruteForce(nums);
    check(number, ok, `${fmt(nums)} | Expected: ${fmt(want)}, Got: ${fmt(got)}`);
  }

  number++;
  const errors: string[] = [];
  // Python also rejects floats / bools / strings; those cannot be expressed in an int[], so only negatives remain.
  const badInputs: number[][] = [[1, -1, 2], [-5, 1, 1], [1, 1, -1], [0, 0, -2147483648]];
  for (const bad of badInputs) {
    try {
      partitionInThree(bad);
      errors.push(fmt(bad));
    } catch (e: unknown) {
      // expected
    }
  }
  check(number, errors.length === 0, `negative values raise IllegalArgumentException | Accepted: ${fmt(errors)}`);

  number++;
  const rng = mulberry32(198);
  const badLists: string[] = [];
  let found = 0;
  for (let round = 0; round < 3000; round++) {
    const nums: number[] = new Array<number>(nextInt(rng, 12));
    for (let i = 0; i < nums.length; i++) {
      nums[i] = nextInt(rng, 5);
    }
    const got = partitionInThree(nums);
    if (got !== null) {
      found++;
    }
    if (!valid(nums, got) || (got !== null) !== canPartitionByBruteForce(nums)) {
      badLists.push(fmt(nums));
    }
  }
  check(
    number,
    badLists.length === 0 && found > 100,
    `3000 seeded random lists with zeros (${found} partitionable): possible/impossible matches brute force over all cut pairs and each answer is three non-empty contiguous equal-sum parts | Bad: ${fmt(badLists.slice(0, 2))}`,
  );

  number++;
  const big: number[] = new Array<number>(300_000);
  for (let i = 0; i < big.length; i += 2) {
    big[i] = 1;
    big[i + 1] = 2;
  }
  const bigResult = partitionInThree(big);
  check(
    number,
    bigResult !== null &&
      bigResult[0].length === 100_000 &&
      bigResult[1].length === 100_000 &&
      bigResult[2].length === 100_000,
    "300000 numbers in one pass",
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
