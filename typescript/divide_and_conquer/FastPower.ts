/*
 * This problem was asked by Google.
 *
 * Implement integer exponentiation. That is, implement the pow(x, y)
 * function, where x and y are integers and returns x^y.
 *
 * Do this faster than the naive method of repeated multiplication.
 *
 * For example, pow(2, 10) should return 1024.
 */

export {};

/**
 * Exponentiation by squaring: x^y = (x^(y/2))^2, with an extra factor of x folded in when y is odd. Halving the
 * exponent each recursive call turns O(y) multiplications into O(log y). Python integers are unbounded, so the
 * result is a `bigint` (exact for any size). A negative exponent is not an integer result; use
 * `fastPowDouble` for that case (an `Error` is thrown here).
 *
 * Time Complexity: O(log y) multiplications
 * Space Complexity: O(log y) recursion depth
 */
function fastPow(x: bigint, y: bigint): bigint {
  if (y < 0n) {
    throw new RangeError("negative exponent has no integer result; use fastPowDouble");
  }
  if (y === 0n) {
    return 1n;
  }
  const half = fastPow(x, y / 2n);
  if (y % 2n === 0n) {
    return half * half;
  }
  return half * half * x;
}

/** Thrown when 0 is raised to a negative power (Java ArithmeticException / Python ZeroDivisionError). */
class ArithmeticError extends Error {}

/**
 * Same as `fastPow` for 64-bit arguments, but a negative exponent is handled by computing
 * the positive-exponent result and inverting it (1 / x^|y|), which gives a double, the only sensible meaning for
 * integer x and negative integer y. For a non-negative exponent the exact integer is converted to double, so
 * only values below 2^53 stay exact there (use `fastPow` for exact big results). 0 raised to a
 * negative exponent throws `ArithmeticError` (Python's ZeroDivisionError); a reciprocal too small
 * for a double becomes 0.
 *
 * Time Complexity: O(log |y|) multiplications
 * Space Complexity: O(log |y|) recursion depth
 */
function fastPowDouble(x: bigint, y: bigint): number {
  if (y >= 0n) {
    return Number(fastPow(x, y));
  }
  if (y === -(2n ** 63n)) {
    throw new RangeError("long overflow"); // Math.negateExact(Long.MIN_VALUE)
  }
  const positive = fastPow(x, -y);
  if (positive === 0n) {
    throw new ArithmeticError("0 cannot be raised to a negative power");
  }
  // 1 / positive to 35 significant digits (like BigDecimal DECIMAL128's 34), then correctly rounded to a double.
  const negative = positive < 0n;
  const magnitude = negative ? -positive : positive;
  const digits = magnitude.toString().length;
  const scaled = 10n ** BigInt(digits + 34) / magnitude;
  const value = Number(`${scaled}e-${digits + 34}`);
  return negative ? -value : value;
}

/** Seeded PRNG (stream differs from java.util.Random). */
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

/** Java-style double formatting (integral doubles print with ".0"). */
function fmtDouble(x: number): string {
  return Number.isInteger(x) ? x.toFixed(1) : String(x);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const intCases: bigint[][] = [
    [2n, 10n, 1024n],
    [2n, 0n, 1n],
    [5n, 1n, 5n],
    [3n, 4n, 81n],
    [-2n, 3n, -8n],
    [-2n, 2n, 4n],
    [0n, 5n, 0n],
  ];
  let number = 0;
  for (let i = 0; i < intCases.length; i++) {
    number++;
    if (i === 4) {
      // Python's 5th case is (2, -2) -> 0.25, a float result; keep its position in the numbering.
      const result = fastPowDouble(2n, -2n);
      check(number, result === 0.25, `fastPow(2, -2) | Expected: 0.25, Got: ${fmtDouble(result)}`);
      number++;
    }
    const x = intCases[i][0];
    const y = intCases[i][1];
    const result = fastPow(x, y);
    check(number, result === intCases[i][2], `fastPow(${x}, ${y}) | Expected: ${intCases[i][2]}, Got: ${result}`);
  }

  number++;
  const twoTo1000 = fastPow(2n, 1000n);
  check(number, twoTo1000 === 1n << 1000n && fastPow(-3n, 777n) === (-3n) ** 777n,
    "huge results are exact (2^1000, (-3)^777), as with Python ints");

  number++;
  const zeroOk = fastPow(0n, 0n) === 1n;
  let errors = false;
  try {
    fastPowDouble(0n, -1n);
  } catch (e: unknown) {
    errors = e instanceof ArithmeticError;
  }
  let negativeIntegerRejected = false;
  try {
    fastPow(2n, -1n);
  } catch (e: unknown) {
    negativeIntegerRejected = e instanceof RangeError;
  }
  check(number, zeroOk && errors && negativeIntegerRejected,
    "edge cases: 0^0 is 1, 0^-1 throws ArithmeticException, the integer API rejects negative exponents");

  number++;
  const rng = mulberry32(2468);
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    const x = BigInt(nextInt(rng, 41) - 20);
    const y = BigInt(nextInt(rng, 60));
    if (fastPow(x, y) !== x ** y) {
      bad++;
    }
    if (x !== 0n && y > 0n) {
      const reciprocal = fastPowDouble(x, -y);
      const expected = 1.0 / Number(x ** y);
      if (Math.abs(reciprocal - expected) > Math.abs(expected) * 1e-12) {
        bad++;
      }
    }
  }
  check(number, bad === 0,
    `2000 seeded random bases/exponents match BigInteger.pow and the reciprocal for negative exponents | Mismatches: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
