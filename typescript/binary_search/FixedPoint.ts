/*
 * This problem was asked by Apple.
 *
 * A fixed point in an array is an element whose value is equal to its index.
 *
 * Given a sorted array of distinct elements, return a fixed point, if one
 * exists. Otherwise, return False.
 *
 * For example, given [-6, 0, 2, 40], you should return 2. Given [1, 5, 7, 8],
 * you should return False
 *
 * This problem was asked by Amazon.
 *
 * Given a sorted array arr of distinct integers, return the lowest index i for which arr[i] == i. Return null if there is no such index.
 *
 * For example, given the array [-5, -3, 2, 3], return 2 since arr[2] == 2. Even though arr[3] == 3, we return 2 since it's the lowest index.
 *
 * (In TypeScript, "False" in the first prompt is returned as null by findFixedPoint, the same as the second prompt.)
 */

export {};

/**
 * Binary search on a[i] - i. For a sorted array of DISTINCT INTEGERS the neighbours differ by at least 1, so
 * a[i+1] - (i+1) >= a[i] - i: the difference never decreases. A fixed point is where it equals 0, so:
 * - a[mid] - mid < 0 (a[mid] < mid): every fixed point is to the right;
 * - a[mid] - mid > 0: every fixed point is to the left;
 * - equal: found.
 *
 * Since the difference is non-decreasing the zeros, if any, form one contiguous run (e.g. [0, 1, 2] is all
 * fixed points); any one of them is a valid answer, and this returns whichever the search hits first.
 *
 * Returns the fixed point's value (which equals its index), or `null` where the prompt says False.
 * A fixed point at index 0 is returned as 0, so callers must compare with `=== null`, not by
 * truthiness.
 *
 * Time Complexity: O(log n)
 * Space Complexity: O(1)
 */
function findFixedPoint(sortedDistinct: number[]): number | null {
  let low = 0;
  let high = sortedDistinct.length - 1;
  while (low <= high) {
    const mid = low + Math.trunc((high - low) / 2);
    const value = sortedDistinct[mid];
    if (value === mid) {
      return mid;
    }
    if (value < mid) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return null;
}

/** Independent oracle: every index whose value equals it. */
function findFixedPointsLinear(values: number[]): number[] {
  const result: number[] = [];
  for (let i = 0; i < values.length; i++) {
    if (values[i] === i) {
      result.push(i);
    }
  }
  return result;
}

/**
 * The same monotone difference a[i] - i, but now searching for the LOWEST index where it is 0. Because the
 * difference never decreases, the first index with a[i] - i >= 0 is the only candidate: if its difference
 * is 0 it is the lowest fixed point, and if it is above 0 then every later index is above 0 too, so there is
 * none. A leftmost binary search finds that index.
 *
 * Returns the index (which equals the value there) or `null`. Index 0 is a valid answer, so compare
 * with `=== null`.
 *
 * Time Complexity: O(log n)
 * Space Complexity: O(1)
 */
function findLowestFixedPoint(sortedDistinct: number[]): number | null {
  let low = 0;
  let high = sortedDistinct.length;
  while (low < high) {
    const mid = low + Math.trunc((high - low) / 2);
    // JS numbers are doubles, so the subtraction cannot overflow (Java widened to long here).
    if (sortedDistinct[mid] - mid >= 0) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  if (low < sortedDistinct.length && sortedDistinct[low] === low) {
    return low;
  }
  return null;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Small seeded PRNG returning a float in [0, 1) (the stream differs from Java's Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Uniform int in [0, n). */
function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

/** Sorted distinct random sample of the given size from [from, to), like Python's sorted(rng.sample(range)). */
function sortedSample(rng: () => number, from: number, to: number, size: number): number[] {
  const pool: number[] = [];
  for (let v = from; v < to; v++) {
    pool.push(v);
  }
  // Fisher-Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = nextInt(rng, i + 1);
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  const sample = pool.slice(0, size);
  sample.sort((x, y) => x - y);
  return sample;
}

function main(): void {
  let result = findFixedPoint([-6, 0, 2, 40]);
  check(1, result !== null && result === 2, `prompt example | Expected: 2, Got: ${result}`);

  result = findFixedPoint([1, 5, 7, 8]);
  check(2, result === null, `prompt example with no fixed point (null stands for False) | Expected: null, Got: ${result}`);

  result = findFixedPoint([0, 5]);
  check(3, result !== null && result === 0, `a fixed point at index 0 is the integer 0, not null | Got: ${result}`);

  result = findFixedPoint([]);
  check(4, result === null, `empty array | Got: ${result}`);

  result = findFixedPoint([-3, -1, 2, 7]);
  check(5, result !== null && result === 2, `negatives before the fixed point | Got: ${result}`);

  result = findFixedPoint([-5, -4, -3, 3]);
  check(6, result !== null && result === 3, `fixed point at the last index | Got: ${result}`);

  result = findFixedPoint([0, 1, 2, 3]);
  check(7, result !== null && result >= 0 && result <= 3, `every element is a fixed point; any one will do | Got: ${result}`);

  const single0 = findFixedPoint([0]);
  check(8, findFixedPoint([5]) === null && single0 !== null && single0 === 0, "single elements");
  check(
    9,
    findFixedPoint([2, 3, 4]) === null && findFixedPoint([-3, -2, -1]) === null,
    "all values above or all below their index",
  );

  const rng = mulberry32(99);
  let bad = 0;
  let found = 0;
  let missing = 0;
  for (let round = 0; round < 3000; round++) {
    const size = nextInt(rng, 10);
    const values = sortedSample(rng, -8, 14, size);
    const r = findFixedPoint(values);
    const expected = findFixedPointsLinear(values);
    let wrong: boolean;
    if (expected.length > 0) {
      found++;
      wrong = r === null || !expected.includes(r);
    } else {
      missing++;
      wrong = r !== null;
    }
    if (wrong) {
      bad++;
    }
  }
  check(
    10,
    bad === 0 && found > 300 && missing > 300,
    `3000 seeded random sorted distinct arrays: finds a true fixed point exactly when one exists (${found} with, ${missing} without) | Bad: ${bad}`,
  );

  const million = 1_000_000;
  const below: number[] = new Array<number>(million);
  const identity: number[] = new Array<number>(million);
  for (let i = 0; i < million; i++) {
    below[i] = i - million;
    identity[i] = i;
  }
  const fromIdentity = findFixedPoint(identity);
  check(
    11,
    findFixedPoint(below) === null && fromIdentity !== null && fromIdentity >= 0 && fromIdentity < million,
    "a million elements",
  );

  // --- second prompt: the LOWEST fixed point, null when absent ---
  result = findLowestFixedPoint([-5, -3, 2, 3]);
  check(
    12,
    result !== null && result === 2,
    `second prompt: [-5, -3, 2, 3] has fixed points 2 and 3; the lowest is 2 | Got: ${result}`,
  );

  const zeroFirst = findLowestFixedPoint([0, 5]);
  const run = findLowestFixedPoint([0, 1, 2, 3]);
  const last = findLowestFixedPoint([-2, -1, 0, 3]);
  const ok =
    findLowestFixedPoint([]) === null &&
    findLowestFixedPoint([1, 5, 7]) === null &&
    zeroFirst !== null &&
    zeroFirst === 0 &&
    run !== null &&
    run === 0 &&
    last !== null &&
    last === 3 &&
    findLowestFixedPoint([-3, -2, -1]) === null;
  check(
    13,
    ok,
    "empty, none, index 0 (returned as 0, not null), a run of fixed points (the first one) and the last index",
  );

  bad = 0;
  for (let round = 0; round < 3000; round++) {
    const values = sortedSample(rng, -8, 14, nextInt(rng, 10));
    const expected = findFixedPointsLinear(values);
    const lowest = findLowestFixedPoint(values);
    const want = expected.length === 0 ? null : expected[0];
    if (lowest === null ? want !== null : lowest !== want) {
      bad++;
    }
  }
  check(
    14,
    bad === 0,
    `3000 seeded random sorted distinct arrays: the lowest fixed point equals the first hit of a linear scan | Bad: ${bad}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
