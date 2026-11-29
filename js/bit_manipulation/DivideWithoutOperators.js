/*
 * This problem was asked by ContextLogic.
 *
 * Implement division of two positive integers without using the division,
 * multiplication, or modulus operators. Return the quotient as an integer,
 * ignoring the remainder.
 *
 * This problem was asked by Nextdoor.
 *
 * Implement integer division without using the division operator.
 *
 * Your function should return a tuple of (dividend, remainder) and it should take two numbers, the product and divisor.
 *
 * For example, calling divide(10, 3) should return (3, 1) since the divisor is 3 and the remainder is 1.
 *
 * Bonus: Can you do it in O(log n) time?
 *
 * (The second prompt's "(dividend, remainder)" and "the product" mean (quotient, remainder) and the dividend.
 * divideWithRemainder below solves the second prompt and returns the pair as a two-element array.)
 */

"use strict";

/** Division by zero (Java: ArithmeticException). A RangeError subclass so tests can tell it from bad arguments. */
class DivisionByZeroError extends RangeError {}

function requireSafeIntegers(dividend, divisor) {
  if (typeof dividend !== typeof divisor) {
    throw new TypeError("dividend and divisor must both be Numbers or both be BigInts");
  }
  if (typeof dividend === "number" && !(Number.isSafeInteger(dividend) && Number.isSafeInteger(divisor))) {
    throw new RangeError("Number arguments must be safe integers; use BigInt for larger values");
  }
}

/**
 * Quotient of two positive integers, without the division, multiplication or modulus operators. Accepts two
 * Numbers (safe integers; the Java long overload) or two BigInts (the Java BigInteger overload, arbitrary
 * size). Positive integers only, per the prompt: divisor == 0 throws a DivisionByZeroError (matching Java's
 * own division rather than silently returning a sentinel), a negative divisor throws a RangeError, and a
 * dividend that is zero or negative gives 0.
 *
 * Repeated-subtraction-by-doubling: instead of subtracting the divisor one at a time
 * (O(dividend / divisor)), double the divisor (a left shift for BigInt, adding the value to itself for
 * Number, since Number shifts are only 32 bits wide) each round to find the largest multiple that
 * still fits in what is left, subtract that chunk, add the corresponding power of two to the quotient, and
 * repeat on the remainder. The doubling step stays in range because the chunk is only doubled while the
 * doubled value is still at most the remaining dividend.
 *
 * Time Complexity: O(log(dividend) ^ 2) -- O(log dividend) outer rounds, each scanning up to
 * O(log dividend) shifts
 * Space Complexity: O(1)
 */
function divide(dividend, divisor) {
  requireSafeIntegers(dividend, divisor);
  if (typeof dividend === "bigint") {
    if (divisor === 0n) {
      throw new DivisionByZeroError("division by zero");
    }
    if (divisor < 0n) {
      throw new RangeError("divisor must be positive");
    }
    if (dividend <= 0n) {
      return 0n;
    }

    let quotient = 0n;
    let remaining = dividend;

    while (remaining >= divisor) {
      let chunk = divisor;
      let multiple = 1n;
      while (chunk << 1n <= remaining) {
        chunk <<= 1n;
        multiple <<= 1n;
      }
      remaining -= chunk;
      quotient += multiple;
    }

    return quotient;
  }

  if (divisor === 0) {
    throw new DivisionByZeroError("division by zero");
  }
  if (divisor < 0) {
    throw new RangeError("divisor must be positive");
  }
  if (dividend <= 0) {
    return 0;
  }

  let quotient = 0;
  let remaining = dividend;

  while (remaining >= divisor) {
    let chunk = divisor;
    let multiple = 1;
    while (chunk + chunk <= remaining) {
      chunk += chunk;
      multiple += multiple;
    }
    remaining -= chunk;
    quotient += multiple;
  }

  return quotient;
}

/**
 * Returns [quotient, remainder] for non-negative integers without using /, * or %, in O(log n) steps: binary
 * long division. Walk the bits of the dividend from the most significant down; shift the running remainder
 * left, bring in the next bit, and whenever it is at least the divisor subtract it and set that bit of the
 * quotient. That is exactly school long division in base 2, one step per bit. Only shifts, comparisons,
 * additions and subtractions are used.
 *
 * Accepts two Numbers (safe integers; the Java long overload, returns Numbers) or two BigInts (the Java
 * BigInteger overload, returns BigInts). divisor == 0 throws a DivisionByZeroError; a negative dividend or
 * divisor throws a RangeError. (Python's extra type checks for float and bool arguments are covered by the
 * safe-integer and matching-type checks.) Number bits are read from the binary text of the dividend, because
 * Number bitwise operators are only 32 bits wide; the running remainder is doubled by adding it to itself.
 *
 * Time Complexity: O(log dividend)
 * Space Complexity: O(1)
 */
function divideWithRemainder(dividend, divisor) {
  requireSafeIntegers(dividend, divisor);
  if (typeof dividend === "bigint") {
    if (dividend < 0n || divisor < 0n) {
      throw new RangeError("dividend and divisor must be non-negative integers");
    }
    if (divisor === 0n) {
      throw new DivisionByZeroError("division by zero");
    }
    let quotient = 0n;
    let remainder = 0n;
    const bits = dividend.toString(2);
    for (let bit = bits.length - 1; bit >= 0; bit--) {
      remainder <<= 1n;
      if ((dividend >> BigInt(bit)) & 1n) {
        remainder |= 1n;
      }
      if (remainder >= divisor) {
        remainder -= divisor;
        quotient |= 1n << BigInt(bit);
      }
    }
    return [quotient, remainder];
  }

  if (dividend < 0 || divisor < 0) {
    throw new RangeError("dividend and divisor must be non-negative integers");
  }
  if (divisor === 0) {
    throw new DivisionByZeroError("division by zero");
  }
  let quotient = 0;
  let remainder = 0;
  for (const bit of dividend.toString(2)) {
    remainder += remainder;
    quotient += quotient;
    if (bit === "1") {
      remainder += 1;
    }
    if (remainder >= divisor) {
      remainder -= divisor;
      quotient += 1;
    }
  }
  return [quotient, remainder];
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class SeededRandom {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

/** Uniform random BigInt in [0, 2^numBits - 1] (Java: new BigInteger(numBits, rng)). */
function randomBigInt(numBits, rng) {
  let value = 0n;
  let remaining = numBits;
  while (remaining > 0) {
    const take = Math.min(remaining, 16);
    value = (value << BigInt(take)) | BigInt(rng.nextInt(1 << take));
    remaining -= take;
  }
  return value;
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** True when fn throws an instance of ErrorClass. */
function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

/** BigInt equivalent of Java's divideAndRemainder (test oracle only). */
function divideAndRemainder(a, b) {
  return [a / b, a % b];
}

function runTests() {
  const testCases = [
    [10, 2, 5],
    [7, 2, 3],
    [1, 1, 1],
    [0, 5, 0],
    [3, 10, 0], // dividend < divisor -> 0
    [100, 3, 33],
    [1000000, 7, 142857],
  ];

  let number = 0;
  for (const testCase of testCases) {
    number++;
    const result = divide(testCase[0], testCase[1]);
    check(
      number,
      result === testCase[2] && divide(BigInt(testCase[0]), BigInt(testCase[1])) === BigInt(testCase[2]),
      `divide(${testCase[0]}, ${testCase[1]}) | Expected: ${testCase[2]}, Got: ${result}`
    );
  }

  // Division by zero raises, matching Java's own division semantics.
  number++;
  const threw =
    throwsError(() => divide(5, 0), DivisionByZeroError) && throwsError(() => divide(5n, 0n), DivisionByZeroError);
  check(number, threw, "divide(5, 0) raises DivisionByZeroError (Java: ArithmeticException)");

  // --- second prompt: quotient AND remainder in O(log n) ---
  number++;
  const second = divideWithRemainder(10, 3);
  check(number, arraysEqual(second, [3, 1]), `second prompt: divide(10, 3) -> (3, 1) | Got: [${second.join(", ")}]`);

  number++;
  const twoTo64 = 2n ** 64n;
  const thirty = 1000000000000000000000000000007n;
  const fifteen = 10n ** 15n;
  const cases = [
    [0n, 5n, [0n, 0n]],
    [3n, 10n, [0n, 3n]],
    [7n, 7n, [1n, 0n]],
    [1n, 1n, [1n, 0n]],
    [100n, 1n, [100n, 0n]],
    [twoTo64, 3n, divideAndRemainder(twoTo64, 3n)],
    [thirty, fifteen, divideAndRemainder(thirty, fifteen)],
  ];
  let ok = true;
  for (const c of cases) {
    ok = arraysEqual(divideWithRemainder(c[0], c[1]), c[2]) && ok;
  }
  // Java's Long.MAX_VALUE case: 2^63 - 1 does not fit in a safe-integer Number, so BigInt is used.
  const longMax = 2n ** 63n - 1n;
  const longCase = divideWithRemainder(longMax, 1000003n);
  ok = longCase[0] === longMax / 1000003n && longCase[1] === longMax % 1000003n && ok;
  // Number overload on the largest safe integer.
  const safeCase = divideWithRemainder(Number.MAX_SAFE_INTEGER, 1000003);
  ok =
    safeCase[0] === Math.floor(Number.MAX_SAFE_INTEGER / 1000003) &&
    safeCase[1] === Number.MAX_SAFE_INTEGER % 1000003 &&
    ok;
  check(number, ok, "zero, dividend below divisor, equal values, huge integers");

  number++;
  let errors = 0;
  if (throwsError(() => divideWithRemainder(5, 0), DivisionByZeroError)) errors++;
  if (throwsError(() => divideWithRemainder(-5, 2), RangeError) && !throwsError(() => divideWithRemainder(-5, 2), DivisionByZeroError)) errors++;
  if (throwsError(() => divideWithRemainder(5, -2), RangeError) && !throwsError(() => divideWithRemainder(5, -2), DivisionByZeroError)) errors++;
  if (throwsError(() => divideWithRemainder(-5n, 2n), RangeError) && !throwsError(() => divideWithRemainder(-5n, 2n), DivisionByZeroError)) errors++;
  if (throwsError(() => divideWithRemainder(5n, 0n), DivisionByZeroError)) errors++;
  check(
    number,
    errors === 5,
    "zero divisor raises DivisionByZeroError; negative arguments raise RangeError (Java: ArithmeticException / IllegalArgumentException)"
  );

  number++;
  const rng = new SeededRandom(380);
  const bad = [];
  for (let round = 0; round < 5000; round++) {
    const a = randomBigInt(1 + rng.nextInt(133), rng);
    const b = randomBigInt(1 + rng.nextInt(66), rng) + 1n;
    const expected = divideAndRemainder(a, b);
    if (!arraysEqual(divideWithRemainder(a, b), expected) || divide(a, b) !== expected[0]) {
      bad.push(`${a}/${b}`);
    }
  }
  check(
    number,
    bad.length === 0,
    "5000 seeded random pairs up to 40 digits agree with divideAndRemainder and with divide() | Bad: [" +
      bad.slice(0, 1).join(", ") +
      "]"
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
