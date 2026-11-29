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

"use strict";

/**
 * Exponentiation by squaring: x^y = (x^(y/2))^2, with an extra factor of x folded in when y is odd. Halving the
 * exponent each recursive call turns O(y) multiplications into O(log y). Python integers are unbounded, so the
 * result is a BigInt (exact for any size); x must be a BigInt and y a safe-integer Number. A negative exponent
 * is not an integer result; use fastPowDouble for that case (RangeError here).
 *
 * Time Complexity: O(log y) multiplications
 * Space Complexity: O(log y) recursion depth
 */
function fastPow(x, y) {
  if (typeof x !== "bigint") {
    throw new TypeError("x must be a BigInt");
  }
  if (!Number.isSafeInteger(y)) {
    throw new RangeError("y must be a safe integer");
  }
  if (y < 0) {
    throw new RangeError("negative exponent has no integer result; use fastPowDouble");
  }
  if (y === 0) {
    return 1n;
  }
  const half = fastPow(x, Math.trunc(y / 2));
  if (y % 2 === 0) {
    return half * half;
  }
  return half * half * x;
}

/**
 * Same as fastPow for Number arguments, but a negative exponent is handled by computing the positive-exponent
 * result and inverting it (1 / x^|y|), which gives a double, the only sensible meaning for integer x and
 * negative integer y. For a non-negative exponent the exact integer is converted to double, so only values
 * below 2^53 stay exact there (use the BigInt overload for exact big results). 0 raised to a negative exponent
 * throws RangeError (Python's ZeroDivisionError; Java: ArithmeticException); a reciprocal too small for a
 * double becomes 0.
 *
 * Time Complexity: O(log |y|) multiplications
 * Space Complexity: O(log |y|) recursion depth
 */
function fastPowDouble(x, y) {
  if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y)) {
    throw new RangeError("x and y must be safe integers");
  }
  const bx = BigInt(x);
  if (y >= 0) {
    return Number(fastPow(bx, y));
  }
  const positive = fastPow(bx, -y);
  if (positive === 0n) {
    throw new RangeError("0 cannot be raised to a negative power");
  }
  return reciprocal(positive);
}

/** 1 / n as a double for a non-zero BigInt n, also when n itself overflows a double. */
function reciprocal(n) {
  const asDouble = Number(n);
  if (Number.isFinite(asDouble)) {
    return 1 / asDouble;
  }
  // n >= 2^1024: use the leading decimal digits and scale by a power of ten (parsing handles subnormals).
  const negative = n < 0n;
  const digits = (negative ? -n : n).toString();
  const keep = 17;
  const lead = Number(digits.slice(0, keep));
  const dropped = digits.length - keep;
  const [mantissa, exponent] = (1 / lead).toExponential(16).split("e");
  const value = Number(`${mantissa}e${Number(exponent) - dropped}`);
  return negative ? -value : value;
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32) standing in for java.util.Random(seed). */
class Random {
  constructor(seed) {
    let a = seed >>> 0;
    this._next = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  nextDouble() {
    return this._next();
  }

  nextInt(bound) {
    return Math.floor(this._next() * bound);
  }

  nextBoolean() {
    return this._next() < 0.5;
  }
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function runTests() {
  const intCases = [
    [2, 10, 1024],
    [2, 0, 1],
    [5, 1, 5],
    [3, 4, 81],
    [-2, 3, -8],
    [-2, 2, 4],
    [0, 5, 0],
  ];
  let number = 0;
  for (let i = 0; i < intCases.length; i++) {
    number++;
    if (i === 4) {
      // Python's 5th case is (2, -2) -> 0.25, a float result; keep its position in the numbering.
      const dbl = fastPowDouble(2, -2);
      check(number, dbl === 0.25, `fastPow(2, -2) | Expected: 0.25, Got: ${dbl}`);
      number++;
    }
    const x = intCases[i][0];
    const y = intCases[i][1];
    const result = fastPow(BigInt(x), y);
    check(number, result === BigInt(intCases[i][2]),
      `fastPow(${x}, ${y}) | Expected: ${intCases[i][2]}, Got: ${result}`);
  }

  number++;
  const twoTo1000 = fastPow(2n, 1000);
  check(number, twoTo1000 === (1n << 1000n) && fastPow(-3n, 777) === (-3n) ** 777n,
    "huge results are exact (2^1000, (-3)^777), as with Python ints");

  number++;
  const zeroOk = fastPow(0n, 0) === 1n;
  const errors = throwsError(() => fastPowDouble(0, -1), RangeError);
  const negativeIntegerRejected = throwsError(() => fastPow(2n, -1), RangeError);
  check(number, zeroOk && errors && negativeIntegerRejected,
    "edge cases: 0^0 is 1, 0^-1 throws RangeError (Java: ArithmeticException), the integer API rejects negative exponents");

  number++;
  const rng = new Random(2468);
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    const x = rng.nextInt(41) - 20;
    const y = rng.nextInt(60);
    if (fastPow(BigInt(x), y) !== BigInt(x) ** BigInt(y)) {
      bad++;
    }
    if (x !== 0 && y > 0) {
      const recip = fastPowDouble(x, -y);
      const expected = 1.0 / Number(BigInt(x) ** BigInt(y));
      if (Math.abs(recip - expected) > Math.abs(expected) * 1e-12) {
        bad++;
      }
    }
  }
  check(number, bad === 0, `2000 seeded random bases/exponents match BigInt ** and the reciprocal for negative exponents | Mismatches: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
