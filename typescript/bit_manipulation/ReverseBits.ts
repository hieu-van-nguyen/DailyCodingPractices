/*
 * This problem was asked by Facebook.
 *
 * Given a 32-bit integer, return the number with its bits reversed.
 *
 * For example, given the binary number 1111 0000 1111 0000 1111 0000 1111
 * 0000, return 0000 1111 0000 1111 0000 1111 0000 1111
 */

export {};

class IllegalArgumentError extends Error {}

/**
 * Reverses the 32 bits of an unsigned 32-bit value.
 *
 * Repeats 32 times: shift the result left to make room, copy n's lowest bit into it, then shift n right to
 * expose the next bit. The first bit read (n's least significant) ends up as the result's most significant
 * bit.
 *
 * The value is passed and returned as a plain number holding an unsigned 32-bit value (every value stays
 * below 2^53, so number is exact; `>>> 0` after each shift keeps the value unsigned so the top bit never
 * turns into a sign bit). Throws IllegalArgumentError if n is not an integer in [0, 2^32).
 *
 * Time Complexity: O(32) = O(1)
 * Space Complexity: O(1)
 */
function reverseBits(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n >= 2 ** 32) {
    throw new IllegalArgumentError("n must be an unsigned 32-bit integer");
  }

  let result = 0;
  for (let i = 0; i < 32; i++) {
    result = ((result << 1) | (n & 1)) >>> 0;
    n >>>= 1;
  }
  return result;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function bin32(v: number): string {
  const s = v.toString(2);
  return "0".repeat(Math.max(0, 32 - s.length)) + s;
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

/** Random signed 32-bit int (like Random.nextInt()). */
function nextInt32(rng: () => number): number {
  return Math.floor(rng() * 4294967296) | 0;
}

/** Independent 32-bit reversal (the JDK's Integer.reverse), written with the classic swap-halves method. */
function integerReverse(x: number): number {
  x = ((x & 0x55555555) << 1) | ((x >>> 1) & 0x55555555);
  x = ((x & 0x33333333) << 2) | ((x >>> 2) & 0x33333333);
  x = ((x & 0x0f0f0f0f) << 4) | ((x >>> 4) & 0x0f0f0f0f);
  x = ((x & 0x00ff00ff) << 8) | ((x >>> 8) & 0x00ff00ff);
  return ((x << 16) | (x >>> 16)) | 0;
}

function main(): void {
  const cases: [number, number][] = [
    [0xf0f0f0f0, 0x0f0f0f0f], // the prompt's example
    [0x00000000, 0x00000000],
    [0xffffffff, 0xffffffff],
    [0x00000001, 0x80000000],
    [0x80000000, 0x00000001],
    [0x00000002, 0x40000000],
    [0b1011, 0b11010000000000000000000000000000], // 1011 -> 1101 followed by 28 zeros
  ];

  let number = 0;
  for (const c of cases) {
    number++;
    const result = reverseBits(c[0]);
    check(number, result === c[1], `n=${bin32(c[0])} | Expected: ${bin32(c[1])}, Got: ${bin32(result)}`);
  }

  // Reversing twice must return the original, for a spread of values.
  number++;
  const samples: number[] = [0, 1, 12345, 0xdeadbeef, 0x12345678, 0xfffffffe, 2 ** 31 + 1];
  let ok = true;
  for (const n of samples) {
    ok = ok && reverseBits(reverseBits(n)) === n;
  }
  check(number, ok, "reversing twice restores the original");

  // Cross-check against the string-reversal formulation.
  number++;
  ok = true;
  for (const n of samples) {
    ok = ok && reverseBits(n) === parseInt([...bin32(n)].reverse().join(""), 2);
  }
  check(number, ok, "matches reversing the 32-character binary string");

  for (const badValue of [-1, 2 ** 32]) {
    number++;
    try {
      reverseBits(badValue);
      check(number, false, `n=${badValue} | Expected: IllegalArgumentException, Got: no exception`);
    } catch (e: unknown) {
      check(number, e instanceof IllegalArgumentError, `n=${badValue} raises IllegalArgumentException`);
    }
  }

  // Extra check: agrees with an independent Integer.reverse on the unsigned view of random ints.
  number++;
  const rng = mulberry32(32);
  let bad = 0;
  for (let round = 0; round < 5000; round++) {
    const x = nextInt32(rng);
    if (reverseBits(x >>> 0) !== integerReverse(x) >>> 0) {
      bad++;
    }
  }
  check(number, bad === 0, `5000 seeded random ints match Integer.reverse (via >>> 0) | Mismatches: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
