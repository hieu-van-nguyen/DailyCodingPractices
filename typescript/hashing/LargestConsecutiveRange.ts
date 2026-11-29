/*
 * This problem was asked by Airbnb.
 *
 * Given an array of integers, return the largest range, inclusive, of integers that are all included in the array.
 *
 * For example, given the array [9, 6, 1, 3, 8, 10, 12, 11], return (8, 12) since 8, 9, 10, 11, and 12 are all in the array
 *
 * (The range is returned as a [low, high] pair; an empty array has no range and returns null.)
 */

export {};

/** A range as [low, high], both inclusive. */
type Range = [number, number];

/**
 * Put the numbers in a set. A number n starts a range exactly when n - 1 is NOT in the set; from each such
 * start, walk upward while the next integer is present. Each number is visited a constant number of times
 * (once as a possible start check, and at most once inside a walk, because walks only begin at range
 * starts), so the whole thing is linear. Returns [low, high], both inclusive. Ties between ranges of equal
 * size go to the smaller range start. An empty array returns null; duplicates are fine. Inputs are 32-bit
 * ints; JS numbers hold every value (and n - 1 / n + 1 of them) exactly, since all stay far below 2^53, so
 * Integer.MAX_VALUE and Integer.MIN_VALUE cause no overflow.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function largestRange(nums: number[]): Range | null {
  const present = new Set<number>(nums);
  let best: Range | null = null;
  for (const start of present) {
    if (present.has(start - 1)) {
      continue;
    }
    let end = start;
    while (present.has(end + 1)) {
      end++;
    }
    if (best === null || end - start > best[1] - best[0] || (end - start === best[1] - best[0] && start < best[0])) {
      best = [start, end];
    }
  }
  return best;
}

/** Independent oracle: sort the distinct values and scan for the longest run of consecutive integers. */
function largestRangeBySorting(nums: number[]): Range | null {
  const values = [...new Set(nums)].sort((a, b) => a - b);
  if (values.length === 0) {
    return null;
  }
  let best = values[0];
  let runStart = values[0];
  let bestEnd = values[0];
  for (let i = 1; i < values.length; i++) {
    const previous = values[i - 1];
    const current = values[i];
    if (current !== previous + 1) {
      runStart = current;
    }
    if (current - runStart > bestEnd - best) {
      best = runStart;
      bestEnd = current;
    }
  }
  return [best, bestEnd];
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function show(range: Range | null): string {
  return range === null ? "null" : `(${range[0]}, ${range[1]})`;
}

function rangeEqual(a: Range | null, b: Range | null): boolean {
  if (a === null || b === null) {
    return a === b;
  }
  return a[0] === b[0] && a[1] === b[1];
}

/** Seeded PRNG returning values in [0, 1). */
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

const INT_MAX = 2147483647;
const INT_MIN = -2147483648;

function main(): void {
  const prompt = [9, 6, 1, 3, 8, 10, 12, 11];
  let result = largestRange(prompt);
  check(1, rangeEqual(result, [8, 12]), `prompt example | Expected: (8, 12), Got: ${show(result)}`);

  const inputs: number[][] = [[], [5], [1, 2, 3], [3, 2, 1], [1, 3, 5], [10, 10, 10], [-3, -2, -1, 0, 1], [100, 4, 200, 1, 3, 2], [1, 2, 10, 11], [0, 1, 5, 6, 7, 20]];
  const expecteds: (Range | null)[] = [null, [5, 5], [1, 3], [1, 3], [1, 1], [10, 10], [-3, 1], [1, 4], [1, 2], [5, 7]];
  let number = 1;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    result = largestRange(inputs[i]);
    check(
      number,
      rangeEqual(result, expecteds[i]) && rangeEqual(result, largestRangeBySorting(inputs[i])),
      `[${inputs[i].join(", ")}] | Expected: ${show(expecteds[i])}, Got: ${show(result)}`,
    );
  }

  number++;
  const rng = mulberry32(193);
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    const nums: number[] = [];
    const length = nextInt(rng, 21);
    for (let i = 0; i < length; i++) {
      nums.push(nextInt(rng, 31) - 15);
    }
    if (!rangeEqual(largestRange(nums), largestRangeBySorting(nums))) {
      bad++;
    }
  }
  check(number, bad === 0, `2000 seeded random arrays (with duplicates and negatives) match the sorting method | Bad: ${bad}`);

  number++;
  const n = 300_000;
  const big: number[] = [];
  for (let i = 0; i < n; i += 2) {
    big.push(i);
  }
  for (let i = 1; i < n; i += 2) {
    big.push(i);
  }
  const shuffleRng = mulberry32(7);
  for (let i = big.length - 1; i > 0; i--) {
    const j = nextInt(shuffleRng, i + 1);
    [big[i], big[j]] = [big[j], big[i]];
  }
  check(number, rangeEqual(largestRange(big), [0, n - 1]), `${n} shuffled numbers forming one range, in linear time`);

  number++;
  check(
    number,
    rangeEqual(largestRange([INT_MAX, INT_MAX - 1, INT_MIN]), [INT_MAX - 1, INT_MAX]) &&
      rangeEqual(largestRange([INT_MIN, INT_MIN + 1]), [INT_MIN, INT_MIN + 1]),
    "extreme int values do not overflow when probing n - 1 and n + 1",
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
