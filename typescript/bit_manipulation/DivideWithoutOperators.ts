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

export {};

class ArithmeticError extends Error {}
class IllegalArgumentError extends Error {}

const LONG_MAX = 2n ** 63n - 1n;

/** Number of bits in the binary representation of a non-negative bigint (0 for zero). */
function bitLength(n: bigint): number {
  return n === 0n ? 0 : n.toString(2).length;
}

/**
 * Quotient of two positive integers, without the division, multiplication or modulus operators (and without
 * any bigint division operator). Positive integers only, per the prompt: divisor == 0 throws
 * ArithmeticError (matching Java's own division rather than silently returning a sentinel), a
 * negative divisor throws IllegalArgumentError, and a dividend that is zero or negative gives 0.
 *
 * Repeated-subtraction-by-doubling: instead of subtracting the divisor one at a time
 * (O(dividend / divisor)), double the divisor (via a left shift) each round to find the largest multiple that
 * still fits in what is left, subtract that chunk, add the corresponding power of two to the quotient, and
 * repeat on the remainder. Arbitrary sizes are supported through bigint.
 *
 * Time Complexity: O(log(dividend) ^ 2) -- O(log dividend) outer rounds, each scanning up to
 * O(log dividend) shifts
 * Space Complexity: O(1)
 */
function divide(dividend: bigint, divisor: bigint): bigint {
  if (divisor === 0n) {
    throw new ArithmeticError("division by zero");
  }
  if (divisor < 0n) {
    throw new IllegalArgumentError("divisor must be positive");
  }
  if (dividend <= 0n) {
    return 0n;
  }

  let quotient = 0n;
  let remaining = dividend;

  while (remaining >= divisor) {
    let chunk = divisor;
    let multiple = 1n;
    while ((chunk << 1n) <= remaining) {
      chunk = chunk << 1n;
      multiple = multiple << 1n;
    }
    remaining -= chunk;
    quotient += multiple;
  }

  return quotient;
}

/**
 * Same algorithm on 64-bit longs (bigint wrapped with BigInt.asIntN(64, ...); same validation as the
 * unbounded overload). The doubling step stays in range because the chunk is only doubled while the doubled
 * value is still at most the remaining dividend, which is at most Long.MAX_VALUE; the overflow check is written
 * as a subtraction-free comparison on the unsigned shifted value.
 *
 * Time Complexity: O(log(dividend) ^ 2)
 * Space Complexity: O(1)
 */
function divideLong(dividend: bigint, divisor: bigint): bigint {
  if (divisor === 0n) {
    throw new ArithmeticError("division by zero");
  }
  if (divisor < 0n) {
    throw new IllegalArgumentError("divisor must be positive");
  }
  if (dividend <= 0n) {
    return 0n;
  }

  let quotient = 0n;
  let remaining = dividend;

  while (remaining >= divisor) {
    let chunk = divisor;
    let multiple = 1n;
    // chunk <= remaining <= Long.MAX_VALUE, so chunk << 1 fits in 64 unsigned bits: compare unsigned.
    for (;;) {
      const doubled = BigInt.asIntN(64, chunk << 1n);
      if (!(BigInt.asUintN(64, doubled) <= BigInt.asUintN(64, remaining) && doubled > 0n)) {
        break;
      }
      chunk = doubled;
      multiple = BigInt.asIntN(64, multiple << 1n);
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
 * divisor == 0 throws ArithmeticError; a negative dividend or divisor throws
 * IllegalArgumentError. (Python's extra type checks for float and bool arguments have no TypeScript
 * counterpart: the parameter types already rule them out.)
 *
 * Time Complexity: O(log dividend)
 * Space Complexity: O(1)
 */
function divideWithRemainder(dividend: bigint, divisor: bigint): [bigint, bigint] {
  if (dividend < 0n || divisor < 0n) {
    throw new IllegalArgumentError("dividend and divisor must be non-negative integers");
  }
  if (divisor === 0n) {
    throw new ArithmeticError("division by zero");
  }
  let quotient = 0n;
  let remainder = 0n;
  for (let bit = bitLength(dividend) - 1; bit >= 0; bit--) {
    remainder = remainder << 1n;
    if (((dividend >> BigInt(bit)) & 1n) !== 0n) {
      remainder = remainder | 1n;
    }
    if (remainder >= divisor) {
      remainder = remainder - divisor;
      quotient = quotient | (1n << BigInt(bit));
    }
  }
  return [quotient, remainder];
}

/**
 * Same algorithm on 64-bit longs (bigint), returning [quotient, remainder]. The running remainder is always
 * below the divisor before the shift, so it stays below 2^64 and is compared unsigned.
 *
 * Time Complexity: O(log dividend)
 * Space Complexity: O(1)
 */
function divideWithRemainderLong(dividend: bigint, divisor: bigint): [bigint, bigint] {
  if (dividend < 0n || divisor < 0n) {
    throw new IllegalArgumentError("dividend and divisor must be non-negative integers");
  }
  if (divisor === 0n) {
    throw new ArithmeticError("division by zero");
  }
  let quotient = 0n;
  let remainder = 0n;
  for (let bit = bitLength(dividend) - 1; bit >= 0; bit--) {
    remainder = BigInt.asIntN(64, (remainder << 1n) | ((dividend >> BigInt(bit)) & 1n));
    if (BigInt.asUintN(64, remainder) >= BigInt.asUintN(64, divisor)) {
      remainder -= divisor;
      quotient |= 1n << BigInt(bit);
    }
  }
  return [quotient, remainder];
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function big(value: string): bigint {
  return BigInt(value);
}

function pair(a: bigint, b: bigint): [bigint, bigint] {
  return [a, b];
}

function pairEquals(x: [bigint, bigint], y: [bigint, bigint]): boolean {
  return x[0] === y[0] && x[1] === y[1];
}

function divideAndRemainder(a: bigint, b: bigint): [bigint, bigint] {
  return [a / b, a % b];
}

/** Seeded PRNG (the stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

/** Uniformly random non-negative bigint below 2^numBits (like new BigInteger(numBits, rng)). */
function randomBigInt(numBits: number, rng: () => number): bigint {
  let result = 0n;
  let remaining = numBits;
  while (remaining > 0) {
    const take = Math.min(remaining, 16);
    result = (result << BigInt(take)) | BigInt(nextInt(rng, 2 ** take));
    remaining -= take;
  }
  return result;
}

function main(): void {
  const testCases: bigint[][] = [
    [10n, 2n, 5n],
    [7n, 2n, 3n],
    [1n, 1n, 1n],
    [0n, 5n, 0n],
    [3n, 10n, 0n],      // dividend < divisor -> 0
    [100n, 3n, 33n],
    [1000000n, 7n, 142857n],
  ];

  let number = 0;
  for (const testCase of testCases) {
    number++;
    const result = divideLong(testCase[0], testCase[1]);
    check(number, result === testCase[2] && divide(testCase[0], testCase[1]) === testCase[2],
      `divide(${testCase[0]}, ${testCase[1]}) | Expected: ${testCase[2]}, Got: ${result}`);
  }

  // Division by zero raises, matching Java's own division semantics.
  number++;
  let threw = false;
  try {
    divideLong(5n, 0n);
  } catch (e: unknown) {
    threw = e instanceof ArithmeticError;
  }
  try {
    divide(5n, 0n);
    threw = false;
  } catch (e: unknown) {
    // expected for both overloads
    threw = threw && e instanceof ArithmeticError;
  }
  check(number, threw, "divide(5, 0) raises ArithmeticException");

  // --- second prompt: quotient AND remainder in O(log n) ---
  number++;
  const second = divideWithRemainderLong(10n, 3n);
  check(number, pairEquals(second, [3n, 1n]), `second prompt: divide(10, 3) -> (3, 1) | Got: [${second.join(", ")}]`);

  number++;
  const twoTo64 = 2n ** 64n;
  const thirty = big("1000000000000000000000000000007");
  const fifteen = 10n ** 15n;
  const cases: [bigint, bigint, [bigint, bigint]][] = [
    [0n, 5n, pair(0n, 0n)],
    [3n, 10n, pair(0n, 3n)],
    [7n, 7n, pair(1n, 0n)],
    [1n, 1n, pair(1n, 0n)],
    [100n, 1n, pair(100n, 0n)],
    [twoTo64, 3n, divideAndRemainder(twoTo64, 3n)],
    [thirty, fifteen, divideAndRemainder(thirty, fifteen)],
  ];
  let ok = true;
  for (const c of cases) {
    ok = ok && pairEquals(divideWithRemainder(c[0], c[1]), c[2]);
  }
  const longCase = divideWithRemainderLong(LONG_MAX, 1_000_003n);
  ok = ok && longCase[0] === LONG_MAX / 1_000_003n && longCase[1] === LONG_MAX % 1_000_003n;
  check(number, ok, "zero, dividend below divisor, equal values, huge integers");

  number++;
  let errors = 0;
  try {
    divideWithRemainderLong(5n, 0n);
  } catch (e: unknown) {
    if (e instanceof ArithmeticError) {
      errors++;
    }
  }
  try {
    divideWithRemainderLong(-5n, 2n);
  } catch (e: unknown) {
    if (e instanceof IllegalArgumentError) {
      errors++;
    }
  }
  try {
    divideWithRemainderLong(5n, -2n);
  } catch (e: unknown) {
    if (e instanceof IllegalArgumentError) {
      errors++;
    }
  }
  try {
    divideWithRemainder(-5n, 2n);
  } catch (e: unknown) {
    if (e instanceof IllegalArgumentError) {
      errors++;
    }
  }
  try {
    divideWithRemainder(5n, 0n);
  } catch (e: unknown) {
    if (e instanceof ArithmeticError) {
      errors++;
    }
  }
  check(number, errors === 5, "zero divisor raises ArithmeticException; negative arguments raise IllegalArgumentException");

  number++;
  const rng = mulberry32(380);
  const bad: string[] = [];
  for (let round = 0; round < 5000; round++) {
    const a = randomBigInt(1 + nextInt(rng, 133), rng);
    const b = randomBigInt(1 + nextInt(rng, 66), rng) + 1n;
    const expected = divideAndRemainder(a, b);
    if (!pairEquals(divideWithRemainder(a, b), expected) || divide(a, b) !== expected[0]) {
      bad.push(`${a}/${b}`);
    }
  }
  check(number, bad.length === 0,
    `5000 seeded random pairs up to 40 digits agree with divideAndRemainder and with divide() | Bad: [${bad.slice(0, 1).join(", ")}]`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
