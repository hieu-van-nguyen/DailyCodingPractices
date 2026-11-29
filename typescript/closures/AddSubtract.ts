/*
 * This problem was asked by Squarespace.
 *
 * Write a function, addSubtract, which alternately adds and subtracts curried arguments. Here are some sample operations:
 *
 * addSubtract(7) -> 7
 *
 * addSubtract(1)(2)(3) -> 1 + 2 - 3 -> 0
 *
 * addSubtract(-5)(10)(3)(9) -> -5 + 10 - 3 + 9 -> 11
 *
 * (The curried calls are written addSubtract(1n).call(2n).call(3n), and the
 * running total is read with value().)
 */

export {};

// Java long -> bigint, because the tests rely on 64-bit overflow detection (Long.MAX_VALUE / Long.MIN_VALUE).
const LONG_MIN = -(2n ** 63n);
const LONG_MAX = 2n ** 63n - 1n;

/** Math.negateExact for a 64-bit long: throws RangeError on overflow. */
function negateExact(x: bigint): bigint {
  if (x === LONG_MIN) {
    throw new RangeError("long overflow");
  }
  return -x;
}

/** Math.addExact for a 64-bit long: throws RangeError on overflow. */
function addExact(x: bigint, y: bigint): bigint {
  const sum = x + y;
  if (sum < LONG_MIN || sum > LONG_MAX) {
    throw new RangeError("long overflow");
  }
  return sum;
}

/**
 * The running total together with the sign of the next operation. Python used a callable int subclass; a
 * number cannot be made callable here either, so this small immutable class plays that role: value() is the
 * total and call(number) returns a NEW Running with the number added or subtracted, so curried calls
 * look like `addSubtract(1n).call(2n).call(3n)`. Because each call returns a fresh object and nothing is
 * mutated, a partial result can be reused: `f = addSubtract(1n); f.call(2n)` and `f.call(5n)` do not
 * affect each other.
 *
 * Arithmetic overflow throws RangeError (the Java ArithmeticException) instead of silently wrapping around.
 */
class Running {
  private readonly total: bigint;
  private readonly nextSign: number;

  constructor(total: bigint, nextSign: number) {
    this.total = total;
    this.nextSign = nextSign;
  }

  /** The running total after the arguments seen so far. */
  value(): bigint {
    return this.total;
  }

  /** Adds or subtracts the number (alternating, starting with an addition) and returns the new state. */
  call(number: bigint): Running {
    const delta = this.nextSign > 0 ? number : negateExact(number);
    return new Running(addExact(this.total, delta), -this.nextSign);
  }

  equals(o: unknown): boolean {
    return o instanceof Running && o.total === this.total && o.nextSign === this.nextSign;
  }

  toString(): string {
    return this.total.toString();
  }
}

/**
 * The first argument starts the total, then the following arguments are alternately added and subtracted,
 * beginning with an addition: the second is added, the third subtracted, the fourth added, and so on (this
 * is how the prompt's examples work out: 1 + 2 - 3 = 0, -5 + 10 - 3 + 9 = 11). A single argument just gives
 * itself. Read the total with `value()`; continue the chain with `call(next)`.
 *
 * Time Complexity: O(1) per call (O(k) for k arguments)
 * Space Complexity: O(1) per call
 */
function addSubtract(first: bigint): Running {
  return new Running(first, 1);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

// Seeded PRNG (the stream differs from Java's Random).
function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function main(): void {
  let result = addSubtract(7n);
  check(1, result.value() === 7n, `addSubtract(7) -> 7 | Got: ${result}`);

  result = addSubtract(1n).call(2n).call(3n);
  check(2, result.value() === 0n, `addSubtract(1).call(2).call(3) -> 1 + 2 - 3 -> 0 | Got: ${result}`);

  result = addSubtract(-5n).call(10n).call(3n).call(9n);
  check(3, result.value() === 11n, `addSubtract(-5).call(10).call(3).call(9) -> 11 | Got: ${result}`);

  const base = addSubtract(1n);
  const two = base.call(2n);
  const five = base.call(5n);
  check(
    4,
    base.value() === 1n && two.value() === 3n && five.value() === 6n && two.call(10n).value() === -7n,
    `partial results are not mutated by later calls (1 + 2 = 3, 1 + 5 = 6, 1 + 2 - 10 = -7) | Got: ${base}, ${two}, ${five}, ${two.call(10n)}`,
  );

  const rng = mulberry32(166);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const numbers: bigint[] = [];
    const count = nextInt(rng, 12) + 1;
    for (let i = 0; i < count; i++) {
      numbers.push(BigInt(nextInt(rng, 101) - 50));
    }
    let expected = numbers[0];
    for (let i = 1; i < numbers.length; i++) {
      expected += i % 2 === 1 ? numbers[i] : -numbers[i];
    }
    let chain = addSubtract(numbers[0]);
    for (let i = 1; i < numbers.length; i++) {
      chain = chain.call(numbers[i]);
    }
    if (chain.value() !== expected) {
      bad++;
    }
  }
  check(5, bad === 0, `500 seeded random chains (first, then + - + - ...) match a direct sum | Bad: ${bad}`);

  let chain = addSubtract(0n);
  let expectedSum = 0n;
  for (let i = 1; i <= 2000; i++) {
    chain = chain.call(BigInt(i));
    expectedSum += i % 2 === 1 ? BigInt(i) : -BigInt(i); // 0, then +1 -2 +3 -4 ...
  }
  check(
    6,
    chain.value() === expectedSum,
    `a chain of 2000 calls (no recursion involved) | Expected: ${expectedSum}, Got: ${chain}`,
  );

  check(
    7,
    addSubtract(1n).call(2n).call(3n).toString() === "0" &&
      addSubtract(4n).call(1n).value() + 1n === 6n &&
      addSubtract(1n).call(2n).equals(addSubtract(1n).call(2n)),
    "the result prints as a plain number, supports arithmetic on value(), and compares by state",
  );

  // Python rejected floats, strings, None and bools with TypeError because its callable int subclass would
  // silently truncate them. Static types already rule those out here (bigint arguments), so the nearest
  // meaningful check is that overflow is detected rather than silently wrapping.
  let rejected = 0;
  try {
    addSubtract(LONG_MAX).call(1n);
  } catch (e: unknown) {
    if (e instanceof RangeError) {
      rejected++;
    }
  }
  try {
    addSubtract(0n).call(LONG_MIN).call(1n).call(LONG_MIN);
  } catch (e: unknown) {
    if (e instanceof RangeError) {
      rejected++;
    }
  }
  try {
    addSubtract(0n).call(1n).call(LONG_MIN);
  } catch (e: unknown) {
    if (e instanceof RangeError) {
      rejected++;
    }
  }
  check(8, rejected === 3, "overflow throws ArithmeticException instead of silently wrapping around");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
