/*
 * This problem was asked by Two Sigma.
 *
 * You are given an unsorted list of 999,000 unique integers, each from 1 and 1,000,000.
 * Find the missing 1000 numbers. What is the computational and space complexity of your solution?
 */

export {};

const DEFAULT_UPPER = 1_000_000;

/**
 * Mark which values are present in a bitmap, then report the unmarked ones, in increasing order.
 * 1. Allocate one bit per possible value 1..upper (a byte array of (upper + 1) / 8 rounded up bytes:
 *    125 KB for a million).
 * 2. Set the bit of every number in the array.
 * 3. Scan the values 1..upper in order and collect those whose bit is clear.
 *
 * The result comes out already sorted. Input checks: every number must be in 1..upper and appear only
 * once (the prompt promises unique values), otherwise an Error is thrown. (The Python original
 * also rejects non-integers; the Java port used an int[] which makes that impossible. A negative upper is
 * rejected too.)
 *
 * Complexity: one pass over the n inputs plus one pass over the range:
 * Time Complexity: O(n + upper), here about 2 million steps
 * Space Complexity: O(upper) bits, here 125 KB, plus the output of k missing numbers
 * (O(1) extra beyond that bitmap; it does not grow with n)
 */
function findMissingBitmap(numbers: number[], upper: number = DEFAULT_UPPER): number[] {
  if (upper < 0) {
    throw new Error("upper must not be negative");
  }
  const bitmap = new Uint8Array((upper >> 3) + 1);
  for (const value of numbers) {
    if (value < 1 || value > upper) {
      throw new Error(`${value} is not an integer from 1 to ${upper}`);
    }
    const index = value >> 3;
    const bit = 1 << (value & 7);
    if ((bitmap[index] & bit) !== 0) {
      throw new Error(`${value} appears more than once`);
    }
    bitmap[index] = bitmap[index] | bit;
  }
  const missing: number[] = [];
  for (let value = 1; value <= upper; value++) {
    if ((bitmap[value >> 3] & (1 << (value & 7))) === 0) {
      missing.push(value);
    }
  }
  return missing;
}

/**
 * Alternative that needs no extra bitmap when the array may be sorted in place: sort, then walk the sorted
 * array and the expected values 1..upper together and report the gaps. Validation is the same as for the
 * bitmap version (Error).
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(1) extra if sorted in place (this version sorts a copy: O(n))
 */
function findMissingBySorting(numbers: number[], upper: number = DEFAULT_UPPER): number[] {
  const ordered = numbers.slice().sort((a, b) => a - b);
  const missing: number[] = [];
  let expected = 1; // values stay far below 2^53, so number is safe here
  for (const value of ordered) {
    if (value < 1 || value > upper) {
      throw new Error(`${value} is not an integer from 1 to ${upper}`);
    }
    if (value < expected) {
      throw new Error(`${value} appears more than once`);
    }
    for (let gap = expected; gap < value; gap++) {
      missing.push(gap);
    }
    expected = value + 1;
  }
  for (let gap = expected; gap <= upper; gap++) {
    missing.push(gap);
  }
  return missing;
}

/**
 * Independent oracle: the set of all values 1..upper minus the set of values present, in increasing order.
 */
function findMissingBySetDifference(numbers: number[], upper: number = DEFAULT_UPPER): number[] {
  const present = new Set<number>();
  for (const value of numbers) {
    present.add(value);
  }
  const missing: number[] = [];
  for (let value = 1; value <= upper; value++) {
    if (!present.has(value)) {
      missing.push(value);
    }
  }
  return missing;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Seeded PRNG (the stream differs from java.util.Random). */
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

function shuffle<T>(list: T[], rng: () => number): void {
  for (let i = list.length - 1; i > 0; i--) {
    const j = nextInt(rng, i + 1);
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
}

/** Java-style list text: [1, 2, 3]. */
function fmt(values: number[]): string {
  return `[${values.join(", ")}]`;
}

function sameList(a: number[], b: number[]): boolean {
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

function main(): void {
  const rng = mulberry32(190);
  const everything: number[] = [];
  for (let value = 1; value <= 1_000_000; value++) {
    everything.push(value);
  }
  shuffle(everything, rng);
  const missing = everything.slice(0, 1000).sort((a, b) => a - b);
  const present = everything.slice(1000); // the remaining values, already in shuffled order

  let result = findMissingBitmap(present);
  check(1, sameList(result, missing) && result.length === 1000,
    `the prompt's scale: 999000 unique numbers from 1..1000000, the 1000 missing ones found (bitmap, O(n + N) time, 125 KB) | Found ${result.length}`);

  result = findMissingBySorting(present);
  check(2, sameList(result, missing), "the sorting method finds the same 1000 numbers (O(n log n))");

  check(3, sameList(findMissingBySetDifference(present), missing), "the set-difference oracle agrees");

  const numbersCases: number[][] = [[], [1, 2, 3], [3, 1], [5], [1], []];
  const uppers = [5, 3, 4, 5, 1, 0];
  const expectedCases: number[][] = [[1, 2, 3, 4, 5], [], [2, 4], [1, 2, 3, 4], [], []];
  let testNumber = 3;
  for (let i = 0; i < numbersCases.length; i++) {
    testNumber++;
    const bitmap = findMissingBitmap(numbersCases[i], uppers[i]);
    const sorting = findMissingBySorting(numbersCases[i], uppers[i]);
    const oracle = findMissingBySetDifference(numbersCases[i], uppers[i]);
    const ok = sameList(bitmap, expectedCases[i]) && sameList(sorting, expectedCases[i])
      && sameList(oracle, expectedCases[i]);
    check(testNumber, ok, `${fmt(numbersCases[i])} within 1..${uppers[i]} | Expected: ${fmt(expectedCases[i])}, Got: ${fmt(bitmap)}`);
  }

  testNumber++;
  // The Python test also feeds 1.5, "2" and True; the Java port only had int cases, so only those remain.
  const badInputs: number[][] = [[0, 1], [1, 6], [1, 1], [-3]];
  const accepted: string[] = [];
  for (const numbers of badInputs) {
    try {
      findMissingBitmap(numbers, 5);
      accepted.push(`findMissingBitmap ${fmt(numbers)}`);
    } catch (_e: unknown) {
      // rejected, as required
    }
    try {
      findMissingBySorting(numbers, 5);
      accepted.push(`findMissingBySorting ${fmt(numbers)}`);
    } catch (_e: unknown) {
      // rejected, as required
    }
  }
  check(testNumber, accepted.length === 0, `out-of-range and repeated values are rejected | Accepted: [${accepted.join(", ")}]`);

  testNumber++;
  let bad = 0;
  let firstBad = "[]";
  for (let round = 0; round < 500; round++) {
    const upper = 1 + nextInt(rng, 60);
    const values: number[] = [];
    for (let v = 1; v <= upper; v++) {
      values.push(v);
    }
    shuffle(values, rng);
    const numbers = values.slice(0, nextInt(rng, upper + 1));
    const expected = findMissingBySetDifference(numbers, upper);
    if (!sameList(findMissingBitmap(numbers, upper), expected) || !sameList(findMissingBySorting(numbers, upper), expected)) {
      if (bad === 0) {
        firstBad = `(${upper}, ${fmt(numbers)})`;
      }
      bad++;
    }
  }
  check(testNumber, bad === 0, `500 seeded random small cases match the oracle | Bad: ${firstBad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
