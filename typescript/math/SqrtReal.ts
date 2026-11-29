/*
 * Given a real number n, find the square root of n. For example, given
 * n = 9, return 3
 */

export {};

/**
 * Binary search on the answer. For n >= 1 the root lies in [0, n]; for 0 <= n < 1 the root is
 * larger than n (sqrt(0.25) = 0.5), so the upper bound must be 1, not n. Starting from
 * hi = max(1, n) covers both cases. A fixed iteration count (200 halvings, far more than the ~60 needed to
 * exhaust double precision for moderate n) avoids the infinite loops an epsilon-based stop condition can
 * hit on floats. (For astronomically large n, beyond about 1e60, 200 halvings are no longer enough to
 * reach full precision.)
 *
 * Throws Error for negative or non-finite input (NaN, infinities).
 *
 * Time Complexity: O(1) -- a fixed number of iterations
 * Space Complexity: O(1)
 */
function sqrtReal(n: number): number {
  if (Number.isNaN(n) || !Number.isFinite(n) || n < 0) {
    throw new Error("n must be a non-negative finite number");
  }
  if (n === 0) {
    return 0.0;
  }

  let lo = 0.0;
  let hi = Math.max(1.0, n);
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (mid * mid > n) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  return (lo + hi) / 2;
}

// --- Test Suite ---

/** Seeded PRNG (the stream differs from Java's Random). Returns doubles in [0, 1). */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Java-style double formatting for integral values (3 -> "3.0"). */
function fmtDouble(x: number): string {
  return Number.isInteger(x) ? x.toFixed(1) : String(x);
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const testCases: number[][] = [
    [9, 3.0],
    [2, 1.4142135623730951],
    [0.25, 0.5], // n < 1: the root is larger than n
    [0.01, 0.1],
    [0, 0.0],
    [1, 1.0],
    [1e12, 1e6],
    [1e-8, 1e-4],
    [16.0, 4.0],
  ];

  let number = 0;
  for (const testCase of testCases) {
    number++;
    const result = sqrtReal(testCase[0]);
    const ok = Math.abs(result - testCase[1]) <= 1e-12 * Math.max(testCase[1], 1e-300);
    check(
      number,
      ok,
      `sqrtReal(${fmtDouble(testCase[0])}) | Expected: ${fmtDouble(testCase[1])}, Got: ${fmtDouble(result)}`,
    );
  }

  for (const bad of [-4, Number.POSITIVE_INFINITY]) {
    number++;
    try {
      sqrtReal(bad);
      check(number, false, `sqrtReal(${fmtDouble(bad)}) | Expected: Error, Got: no exception`);
    } catch (e: unknown) {
      check(number, e instanceof Error, `sqrtReal(${fmtDouble(bad)}) raises Error`);
    }
  }

  // Extras: NaN is non-finite too, and the result agrees with Math.sqrt over a range of inputs.
  number++;
  let nanRejected = false;
  try {
    sqrtReal(Number.NaN);
  } catch (e: unknown) {
    nanRejected = e instanceof Error;
  }
  check(number, nanRejected, "sqrtReal(NaN) raises Error");

  number++;
  const nextDouble = mulberry32(7);
  let badCount = 0;
  for (let round = 0; round < 2000; round++) {
    const n = Math.pow(10, nextDouble() * 24 - 12);
    const expected = Math.sqrt(n);
    if (Math.abs(sqrtReal(n) - expected) > 1e-12 * expected) {
      badCount++;
    }
  }
  check(number, badCount === 0, `2000 seeded random inputs between 1e-12 and 1e12 agree with Math.sqrt | Bad: ${badCount}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
