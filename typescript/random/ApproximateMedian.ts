/*
 * This problem was asked by Dropbox.
 *
 * Create an algorithm to efficiently compute the approximate median of a list
 * of numbers.
 *
 * More precisely, given an unordered list of N numbers, find an element whose
 * rank is between N / 4 and 3 * N / 4, with a high level of certainty, in
 * less than O(N) time.
 */

export {};

/** Random source: returns a double in [0, 1) (Math.random or a seeded generator). */
type Rng = () => number;

/** Anything indexable with a length: arrays, or wrappers that observe element reads. */
interface IndexedList<T> {
  readonly length: number;
  get(index: number): T;
}

type ListInput<T> = readonly T[] | IndexedList<T>;

function elementAt<T>(list: ListInput<T>, index: number): T {
  return Array.isArray(list) ? (list as readonly T[])[index] : (list as IndexedList<T>).get(index);
}

function ascending<T extends number | string>(a: T, b: T): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * How many random elements to sample so that the sample's median fails to land in the middle half of the data
 * with probability at most `failureProbability`.
 *
 * A sample median has rank below N/4 only if at least half the samples (s/2 of s) come from the lowest N/4
 * elements; each sample does so independently with probability 1/4. Hoeffding's inequality bounds that by
 * exp(-2 s (1/4)^2) = exp(-s/8), and the same for the top side, so the total failure chance is at most
 * 2 exp(-s/8). Solving for s gives s >= 8 ln(2 / failureProbability). The bound does not depend on N at
 * all. The result is rounded up to an odd number so the sample has a single middle element.
 *
 * The probability must be strictly between 0 and 1 (NaN included), otherwise Error.
 */
function sampleSize(failureProbability: number): number {
  if (!(failureProbability > 0 && failureProbability < 1)) {
    throw new Error("failureProbability must be strictly between 0 and 1");
  }
  const size = Math.ceil(8 * Math.log(2 / failureProbability));
  return size % 2 === 0 ? size + 1 : size;
}

/** Uniform integer in [0, bound) from a double source. */
function nextInt(rng: Rng, bound: number): number {
  return Math.floor(rng() * bound);
}

/** Seeded PRNG (the stream differs from Java's Random). Returns doubles in [0, 1). */
function mulberry32(seed: number): Rng {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Pick a fixed number of elements uniformly at random, with replacement, and return the median of that small
 * sample. With the sample size from sampleSize the returned element's rank is between N/4 and 3N/4
 * with probability at least 1 - failureProbability. For the default of one in a million that is 117 samples:
 * reading 117 elements and sorting them is O(1) in N, i.e. less than O(N), which an exact median (needing a
 * pass over everything) cannot be.
 *
 * If the list is no longer than the sample would be, the exact (lower) median is returned instead
 * (sampling would not save anything). The list is never modified. `rng` supplies the random positions
 * (a seeded generator gives reproducible runs). The list must not be empty (Error).
 * Defaults: failure probability of one in a million and Math.random. A generator may be passed as the
 * second argument to keep the default probability.
 *
 * Time Complexity: O(s log s) with s the sample size: independent of N
 * Space Complexity: O(s)
 */
function approximateMedian<T extends number | string>(numbers: ListInput<T>): T;
function approximateMedian<T extends number | string>(numbers: ListInput<T>, rng: Rng): T;
function approximateMedian<T extends number | string>(numbers: ListInput<T>, failureProbability: number, rng: Rng): T;
function approximateMedian<T extends number | string>(
  numbers: ListInput<T>,
  probabilityOrRng?: number | Rng,
  maybeRng?: Rng,
): T {
  let failureProbability = 1e-6;
  let rng: Rng = Math.random;
  if (typeof probabilityOrRng === "function") {
    rng = probabilityOrRng;
  } else {
    if (probabilityOrRng !== undefined) {
      failureProbability = probabilityOrRng;
    }
    if (maybeRng !== undefined) {
      rng = maybeRng;
    }
  }

  const n = numbers.length;
  if (n === 0) {
    throw new Error("cannot take the median of an empty list");
  }
  const size = sampleSize(failureProbability);
  if (n <= size) {
    const copy: T[] = [];
    for (let i = 0; i < n; i++) {
      copy.push(elementAt(numbers, i));
    }
    copy.sort(ascending);
    return copy[Math.trunc((n - 1) / 2)];
  }
  const sample: T[] = [];
  for (let i = 0; i < size; i++) {
    sample.push(elementAt(numbers, nextInt(rng, n)));
  }
  sample.sort(ascending);
  return sample[Math.trunc(size / 2)];
}

/**
 * The positions (1-based, in sorted order) that `value` can occupy: from (count of smaller elements + 1)
 * to (count of elements <= value), returned as [low, high]. With ties an element covers several ranks; it
 * counts as "in the middle half" if any of them is.
 */
function rankRange<T extends number | string>(numbers: readonly T[], value: T): number[] {
  let smaller = 0;
  let atMost = 0;
  for (const x of numbers) {
    const cmp = ascending(x, value);
    if (cmp < 0) {
      smaller++;
    }
    if (cmp <= 0) {
      atMost++;
    }
  }
  return [smaller + 1, atMost];
}

/** True if some rank of `value` lies in [N/4, 3N/4]. */
function isApproximateMedian<T extends number | string>(numbers: readonly T[], value: T): boolean {
  const range = rankRange(numbers, value);
  const n = numbers.length;
  return range[0] <= (3 * n) / 4.0 && range[1] >= n / 4.0;
}

// --- Test Suite ---

/** Wraps a list and counts how many elements are read through `get`. */
class CountingList implements IndexedList<number> {
  private readonly data: readonly number[];
  reads = 0;

  constructor(data: readonly number[]) {
    this.data = data;
  }

  get length(): number {
    return this.data.length;
  }

  get(index: number): number {
    this.reads++;
    return this.data[index];
  }
}

function range(n: number): number[] {
  const list: number[] = [];
  for (let i = 0; i < n; i++) {
    list.push(i);
  }
  return list;
}

/** Fisher-Yates shuffle in place (Collections.shuffle). */
function shuffle<T>(list: T[], rng: Rng): void {
  for (let i = list.length; i > 1; i--) {
    const j = nextInt(rng, i);
    const tmp = list[i - 1];
    list[i - 1] = list[j];
    list[j] = tmp;
  }
}

function fmt(items: ReadonlyArray<string | number>): string {
  return `[${items.join(", ")}]`;
}

function sameList(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const ps = [0.5, 0.1, 1e-3, 1e-6, 1e-12];
  const sizes: number[] = [];
  let sortedOdd = true;
  for (const p of ps) {
    sizes.push(sampleSize(p));
  }
  for (let i = 0; i < sizes.length; i++) {
    sortedOdd = sortedOdd && sizes[i] % 2 === 1 && (i === 0 || sizes[i - 1] <= sizes[i]);
  }
  check(
    1,
    sizes[3] === 117 && sortedOdd,
    `the sample size grows slowly as the allowed failure shrinks (odd, 117 for one in a million) | Got: ${fmt(sizes)}`,
  );

  check(
    2,
    approximateMedian([5]) === 5 && approximateMedian([3, 1, 2]) === 2 && approximateMedian([4, 1, 3, 2]) === 2,
    "short lists get the exact (lower) median",
  );

  let raised = false;
  try {
    approximateMedian<number>([]);
  } catch (e: unknown) {
    raised = e instanceof Error;
  }
  check(3, raised, "an empty list raises Error");

  const errors: number[] = [];
  for (const p of [0, 1, -0.5, 2, Number.NaN]) {
    try {
      sampleSize(p);
      errors.push(p);
    } catch (e: unknown) {
      if (!(e instanceof Error)) {
        errors.push(p);
      }
    }
  }
  check(4, errors.length === 0, `a failure probability outside (0, 1) raises Error | Accepted: ${fmt(errors)}`);

  const rng = mulberry32(134);
  const numbers = range(10_000);
  shuffle(numbers, rng);
  const original = [...numbers];
  let misses5 = 0;
  for (let i = 0; i < 2000; i++) {
    if (!isApproximateMedian(numbers, approximateMedian(numbers, rng))) {
      misses5++;
    }
  }
  check(
    5,
    misses5 === 0 && sameList(numbers, original),
    "2000 seeded runs on 10000 numbers at the default 1e-6 failure rate: every answer has a rank in " +
      `[N/4, 3N/4] (${misses5} misses), and the list is untouched`,
  );

  // A loose guarantee (failure up to 20%) really does fail sometimes, but never more often than promised.
  const loose = 0.2;
  const trials = 4000;
  let misses = 0;
  for (let i = 0; i < trials; i++) {
    if (!isApproximateMedian(numbers, approximateMedian(numbers, loose, rng))) {
      misses++;
    }
  }
  const missRate = misses / trials;
  check(
    6,
    missRate <= loose,
    `with the failure bound loosened to ${loose} (${sampleSize(loose)} samples) the measured miss rate ` +
      `${missRate.toFixed(4)} stays within the promised bound`,
  );

  const small = new CountingList(range(10_000));
  const large = new CountingList(range(2_000_000));
  approximateMedian(small, rng);
  approximateMedian(large, rng);
  check(
    7,
    small.reads === large.reads && large.reads === sampleSize(1e-6),
    `the number of elements read does not depend on N: ${small.reads} reads for 10000 elements and ` +
      `${large.reads} for 2 million`,
  );

  const skewed: number[] = new Array<number>(9_000).fill(0);
  skewed.push(...range(1_001).slice(1, 1_001));
  shuffle(skewed, rng);
  let ok = true;
  for (let i = 0; i < 300; i++) {
    ok = isApproximateMedian(skewed, approximateMedian(skewed, rng)) && ok;
  }
  check(8, ok, "heavily duplicated data (90% zeros): the value returned still occupies a rank in the middle half");

  const sortedInput = range(100_000);
  ok = true;
  for (let i = 0; i < 300; i++) {
    ok = isApproximateMedian(sortedInput, approximateMedian(sortedInput, rng)) && ok;
  }
  check(9, ok, "already-sorted input works as well (the sampling is random, not positional)");

  ok =
    sameList(rankRange([1, 2, 2, 2, 5], 2), [2, 4]) &&
    !isApproximateMedian(range(8), 0) &&
    isApproximateMedian(range(8), 3);
  check(
    10,
    ok,
    "the rank helpers: a tied value spans ranks 2-4, and the minimum of 8 numbers " +
      "(rank 1 < N/4 = 2) is not an approximate median",
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
