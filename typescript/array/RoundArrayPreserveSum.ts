/*
 * This problem was asked by Airbnb.
 *
 * You are given an array X of floating-point numbers x1, x2, ... xn. These can
 * be rounded up or down to create a corresponding array Y of integers y1, y2,
 * ... yn.
 *
 * Write an algorithm that finds an appropriate Y array with the following
 * properties:
 *
 * The rounded sums of both arrays should be equal.
 * The absolute pairwise difference between elements is minimized. In other
 * words, |x1- y1| + |x2- y2| + ... + |xn- yn| should be as small as possible.
 * For example, suppose your input is [1.3, 2.3, 4.4]. In this case you cannot
 * do better than [1, 2, 5], which has an absolute difference of |1.3 - 1| +
 * |2.3 - 2| + |4.4 - 5| = 1
 */

export {};

/** Deterministic seeded PRNG in [0, 1) (the stream differs from java.util.Random). */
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

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

/** Java-style Arrays.toString. */
function fmt(values: readonly unknown[]): string {
  return `[${values.join(", ")}]`;
}

function sameLongs(a: readonly bigint[], b: readonly bigint[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function bigAbs(x: bigint): bigint {
  return x < 0n ? -x : x;
}

function bigGcd(a: bigint, b: bigint): bigint {
  let x = bigAbs(a);
  let y = bigAbs(b);
  while (y !== 0n) {
    [x, y] = [y, x % y];
  }
  return x;
}

/** Java's BigInteger.mod: always non-negative for a positive modulus. */
function bigMod(a: bigint, m: bigint): bigint {
  return ((a % m) + m) % m;
}

/** Java's longValueExact: throws if the value does not fit in a signed 64-bit long. */
function longValueExact(x: bigint): bigint {
  if (BigInt.asIntN(64, x) !== x) {
    throw new RangeError("BigInteger out of long range");
  }
  return x;
}

/**
 * Exact rational number (bigint numerator / positive denominator, always in lowest terms). It plays the
 * role of Python's `fractions.Fraction`: all arithmetic in this file is exact, so binary floating
 * point never causes rounding surprises. A double is converted exactly via `Fraction.ofDouble`
 * (its exact binary expansion, equal to Java's `new BigDecimal(double)`), and test fixtures such as 1/3
 * can be built directly with `Fraction.of`.
 */
class Fraction {
  static readonly ZERO: Fraction = new Fraction(0n, 1n);
  static readonly HALF: Fraction = new Fraction(1n, 2n);

  private readonly num: bigint;
  private readonly den: bigint;

  private constructor(numerator: bigint, denominator: bigint) {
    let n = numerator;
    let d = denominator;
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    const g = bigGcd(n, d);
    if (g !== 0n && g !== 1n) {
      n = n / g;
      d = d / g;
    }
    this.num = n;
    this.den = d;
  }

  /** Builds numerator / denominator; a zero denominator throws. */
  static of(numerator: bigint, denominator: bigint): Fraction {
    if (denominator === 0n) {
      throw new RangeError("zero denominator");
    }
    return new Fraction(numerator, denominator);
  }

  /** Exact value of a double; NaN and infinities throw. */
  static ofDouble(value: number): Fraction {
    if (!Number.isFinite(value)) {
      throw new Error("values must be finite numbers");
    }
    const view = new DataView(new ArrayBuffer(8));
    view.setFloat64(0, value);
    const bits = view.getBigUint64(0);
    const negative = (bits >> 63n) === 1n;
    const biasedExponent = Number((bits >> 52n) & 0x7ffn);
    const fraction = bits & ((1n << 52n) - 1n);
    const mantissa = biasedExponent === 0 ? fraction : fraction | (1n << 52n);
    const exponent = (biasedExponent === 0 ? 1 : biasedExponent) - 1075;
    const signed = negative ? -mantissa : mantissa;
    if (exponent >= 0) {
      return new Fraction(signed << BigInt(exponent), 1n);
    }
    return new Fraction(signed, 1n << BigInt(-exponent));
  }

  plus(other: Fraction): Fraction {
    return new Fraction(this.num * other.den + other.num * this.den, this.den * other.den);
  }

  minus(other: Fraction): Fraction {
    return new Fraction(this.num * other.den - other.num * this.den, this.den * other.den);
  }

  abs(): Fraction {
    return new Fraction(bigAbs(this.num), this.den);
  }

  isInteger(): boolean {
    return this.den === 1n;
  }

  /** Largest integer not greater than this value. */
  floor(): bigint {
    return (this.num - bigMod(this.num, this.den)) / this.den;
  }

  /** Smallest integer not less than this value. */
  ceil(): bigint {
    return -new Fraction(-this.num, this.den).floor();
  }

  compareTo(other: Fraction): number {
    const left = this.num * other.den;
    const right = other.num * this.den;
    return left < right ? -1 : left > right ? 1 : 0;
  }

  equals(other: unknown): boolean {
    return other instanceof Fraction && this.num === other.num && this.den === other.den;
  }

  doubleValue(): number {
    const scale = 10n ** 30n;
    const whole = this.num / this.den; // truncates toward zero
    const rest = this.num % this.den; // same sign as num
    return Number(whole) + Number((rest * scale) / this.den) / Number(scale);
  }

  toString(): string {
    return this.isInteger() ? this.num.toString() : `${this.num}/${this.den}`;
  }
}

/**
 * Each x is rounded either down to floor(x) or up to ceil(x). The target is sum(Y) = round(sum(X)), halves
 * rounding up (the usual rounding; Java's Math.rint would send halves to the even neighbour).
 * 1. Start with every element rounded DOWN: sum(floors) is at most the target.
 * 2. The shortfall d = target - sum(floors) says how many elements must go UP instead (d is at most the
 *    number of non-integers, because the fractional parts add to less than that count).
 * 3. Rounding x up instead of down changes the error from frac to 1 - frac, a change of (1 - 2 * frac),
 *    which is smallest for the LARGEST fractional parts. So round up the d elements with the biggest
 *    fractional parts. Exchanging any chosen element for an unchosen one with a smaller fraction never lowers
 *    the total error, so this is optimal.
 * All arithmetic is done with exact Fractions built from the exact value of each double, so there are
 * no rounding surprises from binary floating point. Ties between equal fractions are broken by position
 * (earlier first).
 *
 * Returns the array Y of longs (bigint, as Java's long is 64-bit). The input must be finite numbers
 * (Error otherwise) small enough that their floors fit in a long (RangeError otherwise).
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function roundPreservingSum(values: readonly number[]): bigint[] {
  return roundPreservingSumExact(toFractions(values));
}

/** Same algorithm for values that are already exact fractions (e.g. 1/3, which no double can hold). */
function roundPreservingSumExact(exact: readonly Fraction[]): bigint[] {
  const n = exact.length;
  const floors: bigint[] = new Array<bigint>(n);
  const fractionalParts: Fraction[] = new Array<Fraction>(n);
  let sum = Fraction.ZERO;
  let floorSum = 0n;
  for (let i = 0; i < n; i++) {
    const x = exact[i] as Fraction;
    const floor = x.floor();
    const floorLong = longValueExact(floor);
    floors[i] = floorLong;
    fractionalParts[i] = x.minus(Fraction.of(floorLong, 1n));
    sum = sum.plus(x);
    floorSum += floor;
  }
  const target = sum.plus(Fraction.HALF).floor();
  const shortfall = target - floorSum;
  if (BigInt.asIntN(32, shortfall) !== shortfall) {
    throw new RangeError("BigInteger out of int range");
  }
  const extra = Math.min(n, Number(shortfall));

  const order: number[] = [];
  for (let i = 0; i < n; i++) {
    order.push(i);
  }
  order.sort((a, b) => {
    const byFraction = (fractionalParts[b] as Fraction).compareTo(fractionalParts[a] as Fraction); // largest fractional part first
    return byFraction !== 0 ? byFraction : a - b; // then earlier position first
  });

  const result = floors.slice();
  for (let j = 0; j < extra; j++) {
    const i = order[j] as number;
    if (!(exact[i] as Fraction).isInteger()) {
      result[i] = (result[i] as bigint) + 1n;
    }
  }
  return result;
}

/** Sum of |x - y| over all positions, computed exactly. */
function totalErrorExact(values: readonly Fraction[], rounded: readonly bigint[]): Fraction {
  let total = Fraction.ZERO;
  for (let i = 0; i < values.length; i++) {
    total = total.plus((values[i] as Fraction).minus(Fraction.of(rounded[i] as bigint, 1n)).abs());
  }
  return total;
}

function totalError(values: readonly number[], rounded: readonly bigint[]): Fraction {
  return totalErrorExact(toFractions(values), rounded);
}

/**
 * Independent oracle: try every floor/ceil choice for every element, keep the choices whose sum equals the
 * rounded sum, and return the smallest total error.
 */
function bestByBruteForceExact(values: readonly Fraction[]): Fraction | null {
  let sum = Fraction.ZERO;
  for (const v of values) {
    sum = sum.plus(v);
  }
  const target = sum.plus(Fraction.HALF).floor();
  return bestFrom(values, 0, 0n, Fraction.ZERO, target);
}

function bestByBruteForce(values: readonly number[]): Fraction | null {
  return bestByBruteForceExact(toFractions(values));
}

function bestFrom(values: readonly Fraction[], index: number, sumSoFar: bigint, errorSoFar: Fraction,
  target: bigint): Fraction | null {
  if (index === values.length) {
    return sumSoFar === target ? errorSoFar : null;
  }
  const x = values[index] as Fraction;
  const down = x.floor();
  const up = x.ceil();
  let best = bestFrom(values, index + 1, sumSoFar + down,
    errorSoFar.plus(x.minus(fromInteger(down)).abs()), target);
  const other = bestFrom(values, index + 1, sumSoFar + up,
    errorSoFar.plus(x.minus(fromInteger(up)).abs()), target);
  if (best === null || (other !== null && other.compareTo(best) < 0)) {
    best = other;
  }
  return best;
}

function fromInteger(value: bigint): Fraction {
  return Fraction.of(longValueExact(value), 1n);
}

function toFractions(values: readonly number[]): Fraction[] {
  return values.map((v) => Fraction.ofDouble(v));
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
  const prompt = [1.3, 2.3, 4.4];
  const promptResult = roundPreservingSum(prompt);
  const promptError = totalError(prompt, promptResult).doubleValue();
  check(1, sameLongs(promptResult, [1n, 2n, 5n]) && Math.abs(promptError - 1.2) < 1e-9,
    `prompt example: [1, 2, 5], total error 1.2 (the prompt says 1) | Got: ${fmt(promptResult)}, error ${promptError.toFixed(4)}`);

  const inputs: number[][] = [
    [],
    [2.0, 3.0],
    [0.5, 0.5], // sum 1: one of the two halves goes up (earlier first)
    [1.4, 1.4], // sum 2.8 rounds to 3, so one element goes up
    [-1.5, -1.5],
    [0.2, 0.2, 0.2],
    [0.6, 0.6, 0.6],
    [2.5],
  ];
  const expecteds: bigint[][] = [
    [], [2n, 3n], [1n, 0n], [2n, 1n], [-1n, -2n], [1n, 0n, 0n], [1n, 1n, 0n], [3n],
  ];
  let number = 1;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const input = inputs[i] as number[];
    const expected = expecteds[i] as bigint[];
    const result = roundPreservingSum(input);
    // Java prints doubles like 2.0; format integral doubles Java-style.
    const shown = input.map((v) => (Number.isInteger(v) ? v.toFixed(1) : String(v)));
    check(number, sameLongs(result, expected), `${fmt(shown)} | Expected: ${fmt(expected)}, Got: ${fmt(result)}`);
  }

  // The Python test draws exact fractions such as 7/3; no double holds those, so the Fraction versions are used.
  number++;
  const rng = mulberry32(159);
  const denominators = [1, 2, 3, 4, 10];
  let bad = 0;
  let nontrivial = 0;
  for (let round = 0; round < 1500; round++) {
    const values: Fraction[] = [];
    const len = nextInt(rng, 9);
    for (let i = 0; i < len; i++) {
      const numerator = nextInt(rng, 121) - 60;
      const denominator = denominators[nextInt(rng, denominators.length)] as number;
      values.push(Fraction.of(BigInt(numerator), BigInt(denominator)));
    }
    const result = roundPreservingSumExact(values);
    let sum = Fraction.ZERO;
    for (const v of values) {
      sum = sum.plus(v);
    }
    const target = sum.plus(Fraction.HALF).floor();
    let resultSum = 0n;
    let differsFromFloors = false;
    let withinFloorOrCeil = true;
    for (let i = 0; i < values.length; i++) {
      const y = result[i] as bigint;
      const v = values[i] as Fraction;
      resultSum += y;
      differsFromFloors = differsFromFloors || y !== v.floor();
      withinFloorOrCeil = withinFloorOrCeil && (y === v.floor() || y === v.ceil());
    }
    if (differsFromFloors) {
      nontrivial++;
    }
    const expectedError = values.length > 0 ? bestByBruteForceExact(values) : Fraction.ZERO;
    if (resultSum !== target || !totalErrorExact(values, result).equals(expectedError) || !withinFloorOrCeil) {
      bad++;
    }
  }
  const ok = bad === 0 && nontrivial > 300;
  check(number, ok, `1500 seeded random arrays (exact fractions): the sum matches the rounded sum, every element goes `
    + `to its floor or ceiling, and the total error equals the exhaustive minimum (${nontrivial}`
    + ` needed round-ups) | Bad: ${bad}`);

  number++;
  const big: number[] = new Array<number>(50_000);
  for (let i = 0; i < big.length; i++) {
    big[i] = (0.37 * i) % 1 + i % 7;
  }
  const rounded = roundPreservingSum(big);
  let exactSum = Fraction.ZERO;
  for (const v of big) {
    exactSum = exactSum.plus(Fraction.ofDouble(v));
  }
  let roundedSum = 0n;
  for (const y of rounded) {
    roundedSum += y;
  }
  check(number, roundedSum === exactSum.plus(Fraction.HALF).floor(),
    "50000 floats: the rounded sum is preserved");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
