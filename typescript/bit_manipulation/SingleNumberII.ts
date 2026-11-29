/*
 * This problem was asked by Google.
 *
 * Given an array of integers where every integer occurs three times except
 * for one integer, which only occurs once, find and return the
 * non-duplicated integer.
 *
 * For example, given [6, 1, 3, 3, 3, 6, 6], return 1. Given
 * [13, 19, 13, 13], return 19.
 *
 * Do this in O(N) time and O(1) space.
 *
 * Note: the Python implementation assumes non-negative integers, because Python integers are
 * arbitrary-precision and the bitwise trick below relies on a fixed-width two's-complement representation. The
 * TypeScript port (like the Java one) uses 32-bit integers (JS bitwise operators), which is exactly that
 * fixed-width representation, so it also handles negative numbers.
 */

export {};

/**
 * Finds the integer that occurs once when every other integer occurs three times.
 *
 * Tracks, per bit position, how many numbers seen so far have that bit set -- but only modulo 3, using two
 * accumulators instead of 32 separate counters. `ones` holds bits that have appeared exactly once
 * (mod 3) since being last cleared; `twos` holds bits that have appeared exactly twice (mod 3). A bit
 * cycles ones -> twos -> cleared as it's seen a 1st, 2nd, and 3rd time, so any bit still set in
 * `ones` after processing every number belongs to the singleton.
 *
 * Supported range: any signed 32-bit int, negative values included. An empty array returns 0 (as in the Python
 * version); input that does not follow the three-times rule gives an unspecified result.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function singleNumber(nums: number[]): number {
  let ones = 0;
  let twos = 0;

  for (const num of nums) {
    ones = (ones ^ num) & ~twos;
    twos = (twos ^ num) & ~ones;
  }

  return ones | 0;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Deterministic seeded PRNG returning values in [0, 1). The stream differs from Java's Random. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

/** Random signed 32-bit int (like Random.nextInt()). */
function nextInt32(rng: () => number): number {
  return Math.floor(rng() * 4294967296) | 0;
}

/** In-place Fisher-Yates shuffle (like Collections.shuffle(list, rng)). */
function shuffle<T>(list: T[], rng: () => number): void {
  for (let i = list.length; i > 1; i--) {
    const j = nextInt(rng, i);
    const tmp = list[i - 1];
    list[i - 1] = list[j];
    list[j] = tmp;
  }
}

function main(): void {
  const inputs: number[][] = [
    [6, 1, 3, 3, 3, 6, 6],
    [13, 19, 13, 13],
    [0, 0, 0, 5],
    [42],
    [2, 2, 2, 7, 7, 7, 9],
  ];
  const expected: number[] = [1, 19, 5, 42, 9];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = singleNumber(inputs[i]);
    check(number, result === expected[i], `Input: [${inputs[i].join(", ")}] | Expected: ${expected[i]}, Got: ${result}`);
  }

  number++;
  const INT_MIN = -2147483648;
  const INT_MAX = 2147483647;
  check(
    number,
    singleNumber([-7, -7, 4, -7]) === 4 &&
      singleNumber([-3, 5, 5, 5, -3, -3, -2]) === -2 &&
      singleNumber([INT_MIN, 9, 9, 9]) === INT_MIN &&
      singleNumber([INT_MAX, INT_MAX, -1, INT_MAX]) === -1 &&
      singleNumber([]) === 0,
    "negative numbers, Integer.MIN_VALUE and the empty array (an extension of the non-negative Python version)",
  );

  number++;
  const rng = mulberry32(33);
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    const list: number[] = [];
    const counts = new Map<number, number>();
    const single = nextInt32(rng);
    list.push(single);
    counts.set(single, 1);
    const groups = nextInt(rng, 8);
    for (let g = 0; g < groups; g++) {
      const v = nextInt(rng, 4) === 0 ? nextInt(rng, 7) - 3 : nextInt32(rng);
      if (counts.has(v)) {
        continue;
      }
      counts.set(v, 3);
      list.push(v, v, v);
    }
    shuffle(list, rng);
    let oracle = 0;
    for (const [key, count] of counts) {
      if (count === 1) {
        oracle = key;
      }
    }
    if (singleNumber(list) !== oracle) {
      bad++;
    }
  }
  check(number, bad === 0, `2000 seeded random shuffled arrays match a frequency-map oracle | Mismatches: ${bad}`);

  number++;
  const big: number[] = new Array<number>(3 * 50000 + 1);
  for (let i = 0; i < 50000; i++) {
    big[3 * i] = i;
    big[3 * i + 1] = i;
    big[3 * i + 2] = i;
  }
  big[big.length - 1] = 123456789;
  check(number, singleNumber(big) === 123456789, "150001 elements in one linear pass finds the single number");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
