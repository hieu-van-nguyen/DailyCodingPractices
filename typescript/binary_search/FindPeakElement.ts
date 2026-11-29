/*
 * This problem was asked by Sumo Logic.
 *
 * Given an unsorted array, in which all elements are distinct, find a "peak"
 * element in O(log N) time.
 *
 * An element is considered a peak if it is greater than both its left and
 * right neighbors. It is guaranteed that the first and last elements are
 * lower than all others
 */

export {};

/** Java's IllegalArgumentException. */
class IllegalArgumentError extends Error {}

/**
 * Binary search on the slope. Look at the middle element:
 * - if it is greater than both neighbours, it is a peak;
 * - if it is smaller than its right neighbour, the sequence is rising there. Since the last element is
 *   lower than everything else, it must come back down somewhere to the right, so a peak exists in the right
 *   half;
 * - otherwise it is falling to the right (and not a peak, so its left neighbour is higher): the first
 *   element is lower than everything, so the sequence climbs from there to a peak somewhere in the left
 *   half.
 *
 * Each step discards half of the candidates. The first and last elements are never candidates (they cannot
 * exceed a neighbour they lack).
 *
 * Returns the index of a peak (there may be several; any one is correct). Needs at least 3 elements
 * (IllegalArgumentError otherwise). If the promised guarantees do not hold and the search runs
 * out of candidates, IllegalArgumentError is thrown.
 *
 * Two forms (as in Java): `findPeakIndex(values)` over an array, and `findPeakIndex(length, at)` over a
 * read-only view where `at` returns the element at an index in [0, length); it lets the tests count how
 * many elements are read.
 *
 * Time Complexity: O(log N)
 * Space Complexity: O(1)
 */
function findPeakIndex(values: number[]): number;
function findPeakIndex(length: number, at: (index: number) => number): number;
function findPeakIndex(a: number[] | number, b?: (index: number) => number): number {
  if (typeof a === "number") {
    return findPeakIndexView(a, b as (index: number) => number);
  }
  const values = a;
  return findPeakIndexView(values.length, (i) => values[i]);
}

function findPeakIndexView(length: number, at: (index: number) => number): number {
  if (length < 3) {
    throw new IllegalArgumentError("need at least three elements");
  }
  let low = 1;
  let high = length - 2;
  while (low <= high) {
    const mid = low + Math.trunc((high - low) / 2);
    const left = at(mid - 1);
    const middle = at(mid);
    const right = at(mid + 1);
    if (left < middle && middle > right) {
      return mid;
    }
    if (middle < right) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  throw new IllegalArgumentError("no peak found: the array breaks the stated guarantees");
}

/** The peak element itself rather than its index. */
function findPeak(values: number[]): number {
  return values[findPeakIndex(values)];
}

/** Independent oracle: every index that beats both neighbours, by a plain scan. */
function allPeakIndices(values: number[]): number[] {
  const peaks: number[] = [];
  for (let i = 1; i < values.length - 1; i++) {
    if (values[i - 1] < values[i] && values[i] > values[i + 1]) {
      peaks.push(i);
    }
  }
  return peaks;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Seeded PRNG (the stream differs from java.util.Random). Returns values in [0, 1). */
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

function throwsIllegalArgument(values: number[]): boolean {
  try {
    findPeakIndex(values);
    return false;
  } catch (expected: unknown) {
    return expected instanceof IllegalArgumentError;
  }
}

let permutationBad = 0;
let permutationChecked = 0;

/** Fills values[position..] with every ordering of the unused values from [2, n), testing each full array. */
function permute(values: number[], used: boolean[], position: number, n: number, end0: number, end1: number): void {
  if (position === n - 1) {
    values[0] = end0;
    values[n - 1] = end1;
    permutationChecked++;
    if (!allPeakIndices(values).includes(findPeakIndex(values))) {
      permutationBad++;
    }
    return;
  }
  for (let v = 2; v < n; v++) {
    if (!used[v]) {
      used[v] = true;
      values[position] = v;
      permute(values, used, position + 1, n, end0, end1);
      used[v] = false;
    }
  }
}

function main(): void {
  let values = [1, 3, 5, 4, 2, 0];
  let result = findPeakIndex(values);
  check(1, result === 2 && findPeak(values) === 5, `a single mountain | Expected index 2 (value 5), Got: ${result}`);

  values = [0, 5, 2, 8, 3, 1];
  result = findPeakIndex(values);
  check(
    2,
    result === 1 || result === 3,
    `two peaks: either is acceptable | Got index ${result}, value ${values[result]}`,
  );

  check(3, findPeakIndex([0, 9, 1]) === 1, "the smallest valid array");
  check(4, findPeak([0, 1, 2, 3, 4, 5, 6, 2, 1]) === 6, "strictly rising then falling");

  let accepted = 0;
  const invalid: number[][] = [[], [1], [1, 2], [5, 4, 3, 2, 1], [1, 2, 3, 4, 5]];
  for (const bad of invalid) {
    if (!throwsIllegalArgument(bad)) {
      accepted++;
    }
  }
  check(
    5,
    accepted === 0,
    "too short, or breaking the end-point guarantee (monotone), throws " +
      `IllegalArgumentException | Accepted: ${accepted}`,
  );

  for (let n = 3; n < 8; n++) {
    permute(new Array<number>(n).fill(0), new Array<boolean>(n).fill(false), 1, n, 0, 1);
    permute(new Array<number>(n).fill(0), new Array<boolean>(n).fill(false), 1, n, 1, 0);
  }
  check(
    6,
    permutationBad === 0,
    `every valid array of 3 to 7 elements (${permutationChecked} of them): the index returned really is a peak | ` +
      `Bad: ${permutationBad}`,
  );

  const rng = mulberry32(125);
  let badRandom = 0;
  for (let round = 0; round < 1000; round++) {
    const n = 3 + nextInt(rng, 58);
    const chosen = new Set<number>();
    const arr: number[] = new Array<number>(n).fill(0);
    arr[0] = nextInt(rng, 2);
    for (let i = 1; i < n - 1; i++) {
      let v: number;
      do {
        v = 10 + nextInt(rng, 5 * n); // distinct, values spread out
      } while (chosen.has(v));
      chosen.add(v);
      arr[i] = v;
    }
    arr[n - 1] = 1 - arr[0];
    if (!allPeakIndices(arr).includes(findPeakIndex(arr))) {
      badRandom++;
    }
  }
  check(7, badRandom === 0, `1000 seeded random valid arrays (up to 60 elements, values spread out) | Bad: ${badRandom}`);

  const n = 1_000_000;
  const big: number[] = new Array<number>(n).fill(0);
  const chosenBig = new Set<number>();
  big[0] = 0;
  for (let i = 1; i < n - 1; i++) {
    let v: number;
    do {
      v = 2 + nextInt(rng, 10 * n - 2);
    } while (chosenBig.has(v));
    chosenBig.add(v);
    big[i] = v;
  }
  big[n - 1] = 1;
  let reads = 0;
  const index = findPeakIndex(n, (i) => {
    reads++;
    return big[i];
  });
  const limit = 3 * Math.ceil(Math.log(n) / Math.log(2)) + 6;
  const ok = allPeakIndices(big).includes(index) && reads <= limit;
  check(
    8,
    ok,
    `a random array of a million elements: only ${reads} reads (limit ${limit}, a scan would need ${n})`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
