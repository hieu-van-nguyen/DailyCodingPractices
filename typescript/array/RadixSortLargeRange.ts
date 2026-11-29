/*
 * This problem was asked by Amazon.
 *
 * Given an array of a million integers between zero and a billion, out of
 * order, how can you efficiently sort it? Assume that you cannot store an
 * array of a billion elements in memory.
 */

export {};

/**
 * LSD (least significant digit) radix sort. A direct counting sort would need a table with one slot per possible
 * value, a billion of them, which is exactly what the prompt rules out. Instead, split every number into digits
 * of `bitsPerPass` bits (default 15) and sort by one digit at a time, least significant first, each pass with a
 * small bucket table (2^15 = 32768 buckets) and keeping the previous order among equal digits (stability is what
 * makes the passes combine into a full sort). Numbers below a billion need 30 bits, so two passes of 15 bits
 * suffice; the number of passes adapts to the largest value present. Each pass is a stable counting sort (bucket
 * counts, prefix offsets, then a stable scatter into a second array).
 *
 * Cost for n numbers below 2^b: about ceil(b / bitsPerPass) passes of O(n + 2^bitsPerPass), i.e. O(n) for a
 * fixed range, versus O(n log n) for a comparison sort. Memory is O(n + 2^bitsPerPass), nowhere near a billion.
 * (A comparison sort such as Array.prototype.sort is also fine at a million elements; radix sort shows how to
 * exploit the bounded range. For data too big for memory one would sort chunks and merge them.)
 *
 * Returns a new sorted array; the input is not modified. Negative numbers throw an Error, as
 * does bitsPerPass < 1. Because the table has 2^bitsPerPass slots, bitsPerPass above 30 is also rejected with
 * an Error (in Python the value is unbounded; here ints keep it within a sane table size).
 *
 * Time Complexity: O(passes * (n + 2^bitsPerPass))
 * Space Complexity: O(n + 2^bitsPerPass)
 */
function radixSort(nums: number[], bitsPerPass: number = 15): number[] {
  for (const x of nums) {
    if (x < 0) {
      throw new Error("numbers must be non-negative");
    }
  }
  if (bitsPerPass < 1) {
    throw new Error("bitsPerPass must be at least 1");
  }
  if (bitsPerPass > 30) {
    throw new Error("bitsPerPass must be at most 30");
  }

  let result = nums.slice();
  if (result.length < 2) {
    return result;
  }

  const mask = (1 << bitsPerPass) - 1;
  let largest = 0;
  for (const x of result) {
    largest = Math.max(largest, x);
  }
  let scratch: number[] = new Array<number>(result.length);
  let shift = 0;
  // JS shifts count modulo 32 (Java's long shift does not), so cut off at 31 bits explicitly.
  while ((shift < 31 ? largest >> shift : 0) !== 0) {
    const offsets = new Int32Array(mask + 2);
    for (const x of result) {
      offsets[((x >> shift) & mask) + 1]++;
    }
    for (let b = 0; b <= mask; b++) {
      offsets[b + 1] += offsets[b];
    }
    for (const x of result) {
      scratch[offsets[(x >> shift) & mask]++] = x;
    }
    const tmp = result;
    result = scratch;
    scratch = tmp;
    shift += bitsPerPass;
  }
  return result;
}

// --- Test Suite ---

/** Java-style Arrays.toString / List.toString. */
function fmt(v: unknown): string {
  if (Array.isArray(v)) {
    return `[${v.map(fmt).join(", ")}]`;
  }
  return String(v);
}

function arraysEqual(a: number[], b: number[]): boolean {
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

/** Numeric ascending copy (Arrays.sort on an int[]). */
function sortedCopy(a: number[]): number[] {
  return Array.from(Int32Array.from(a).sort());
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

function main(): void {
  const inputs: number[][] = [
    [],
    [5],
    [3, 1, 2],
    [0, 0, 0],
    [1000000000, 0, 999999999, 1],
    [2, 2, 1, 1, 3, 3],
    [32768, 1, 32767, 65536, 32769], // digit boundaries at 2^15
  ];
  const expected: number[][] = [
    [],
    [5],
    [1, 2, 3],
    [0, 0, 0],
    [0, 1, 999999999, 1000000000],
    [1, 1, 2, 2, 3, 3],
    [1, 32767, 32768, 32769, 65536],
  ];

  let number = 0;
  for (let c = 0; c < inputs.length; c++) {
    number++;
    const snapshot = inputs[c].slice();
    const result = radixSort(inputs[c]);
    check(
      number,
      arraysEqual(result, expected[c]) && arraysEqual(inputs[c], snapshot),
      `nums=${fmt(inputs[c])} | Expected: ${fmt(expected[c])}, Got: ${fmt(result)}`,
    );
  }

  const rng = mulberry32(71);

  number++;
  const bad: number[] = [];
  for (const bits of [1, 3, 8, 15, 16]) {
    const data: number[] = new Array<number>(3000);
    for (let i = 0; i < data.length; i++) {
      data[i] = nextInt(rng, 1_000_000_001);
    }
    if (!arraysEqual(radixSort(data, bits), sortedCopy(data))) {
      bad.push(bits);
    }
  }
  check(number, bad.length === 0, `the result does not depend on the digit size (1, 3, 8, 15 and 16 bits) | Bad: ${fmt(bad)}`);

  number++;
  const data: number[] = new Array<number>(1_000_000);
  for (let i = 0; i < data.length; i++) {
    data[i] = nextInt(rng, 1_000_000_001);
  }
  const started = process.hrtime.bigint();
  const result = radixSort(data);
  const elapsed = Number(process.hrtime.bigint() - started) / 1e9;
  const ok = arraysEqual(result, sortedCopy(data)) && elapsed < 10;
  check(number, ok, `one million integers up to a billion, equal to the built-in sort | Radix took ${elapsed.toFixed(2)}s`);

  number++;
  let threw = false;
  try {
    radixSort([3, -1]);
  } catch (e: unknown) {
    threw = e instanceof Error;
  }
  check(number, threw, "negative number raises IllegalArgumentException");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
