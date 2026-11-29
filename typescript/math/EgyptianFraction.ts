/*
 * This problem was asked by Palantir.
 *
 * The ancient Egyptians used to express fractions as a sum of several terms
 * where each numerator is one. For example, 4 / 13 can be represented as
 * 1 / 4 + 1 / 18 + 1 / 468.
 *
 * Create an algorithm to turn an ordinary fraction a / b, where a < b, into
 * an Egyptian fraction.
 */

export {};

/** Stands in for Java's IllegalArgumentException so tests can distinguish the exception type. */
class IllegalArgumentError extends Error {}

/**
 * Fibonacci-Sylvester greedy method. Repeatedly take the largest unit fraction that still fits:
 * 1/d with d = ceil(b / a). What remains, a/b - 1/d = (a*d - b) / (b*d), has a strictly smaller numerator
 * than a, so the numerators shrink and the process must stop, in at most a steps (the remainder reaches 0).
 * The denominators come out strictly increasing, so all terms are distinct. For 4/13 it yields the prompt's
 * 1/4 + 1/18 + 1/468.
 *
 * Returns the list of denominators [d1, d2, ...] meaning 1/d1 + 1/d2 + .... Requires 0 < a < b
 * (IllegalArgumentError otherwise). The fraction need not be in lowest terms: 2/4 gives [2].
 *
 * The denominators can grow very fast (doubly exponentially in the worst case), so they are returned as
 * bigints, which are exact like Python's unbounded integers.
 *
 * Time Complexity: O(a) steps, each on possibly large integers
 * Space Complexity: O(a) terms
 */
function egyptianFraction(a: bigint | number, b: bigint | number): bigint[] {
  let numerator = BigInt(a);
  let denominator = BigInt(b);
  if (!(0n < numerator && numerator < denominator)) {
    throw new IllegalArgumentError("need integers with 0 < a < b");
  }
  const denominators: bigint[] = [];
  while (numerator !== 0n) {
    const q = denominator / numerator;
    const r = denominator % numerator;
    const d = r === 0n ? q : q + 1n; // ceil(b / a), exactly
    denominators.push(d);
    const newNumerator = numerator * d - denominator;
    denominator = denominator * d;
    numerator = newNumerator;
  }
  return denominators;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Is the sum of 1/d over the denominators exactly a/b? (exact bigint arithmetic) */
function sumsTo(denominators: bigint[], a: number, b: number): boolean {
  let num = 0n;
  let den = 1n;
  for (const d of denominators) {
    num = num * d + den;
    den = den * d;
  }
  return num * BigInt(b) === BigInt(a) * den;
}

function strictlyIncreasing(denominators: bigint[]): boolean {
  for (let i = 0; i < denominators.length; i++) {
    if (denominators[i] < 1n || (i > 0 && denominators[i - 1] >= denominators[i])) {
      return false;
    }
  }
  return true;
}

function list(...values: number[]): bigint[] {
  return values.map((v) => BigInt(v));
}

function listEquals(x: bigint[], y: bigint[]): boolean {
  return x.length === y.length && x.every((v, i) => v === y[i]);
}

/** Java List.toString() style: [1, 2]. */
function fmt(values: bigint[]): string {
  return `[${values.join(", ")}]`;
}

function main(): void {
  let result = egyptianFraction(4, 13);
  check(
    1,
    listEquals(result, list(4, 18, 468)),
    `prompt example 4/13 = 1/4 + 1/18 + 1/468 | Expected: [4, 18, 468], Got: ${fmt(result)}`,
  );

  const testCases: number[][] = [
    [1, 2], [1, 7], // 1/7 is already a unit fraction
    [2, 3], [3, 4], [6, 7],
    [2, 4], // not in lowest terms
    [5, 6], [7, 15],
  ];
  const expecteds: bigint[][] = [
    list(2), list(7), list(2, 6), list(2, 4), list(2, 3, 42), list(2),
    list(2, 3), list(3, 8, 120),
  ];
  let number = 1;
  for (let i = 0; i < testCases.length; i++) {
    number++;
    result = egyptianFraction(testCases[i][0], testCases[i][1]);
    check(
      number,
      listEquals(result, expecteds[i]),
      `${testCases[i][0]}/${testCases[i][1]} | Expected: ${fmt(expecteds[i])}, Got: ${fmt(result)}`,
    );
  }

  number++;
  result = egyptianFraction(5, 121);
  let ok = sumsTo(result, 5, 121) && strictlyIncreasing(result) && result.length > 3;
  check(
    number,
    ok,
    `5/121 needs huge denominators; the exact sum still matches | Largest denominator has ${result[result.length - 1].toString().length} digits`,
  );

  number++;
  const bad: string[] = [];
  for (let b = 2; b < 80; b++) {
    for (let a = 1; a < b; a++) {
      const denominators = egyptianFraction(a, b);
      if (!sumsTo(denominators, a, b) || !strictlyIncreasing(denominators)) {
        bad.push(`${a}/${b}`);
      }
    }
  }
  check(
    number,
    bad.length === 0,
    `every a/b with b < 80: the exact sum equals a/b and the denominators are distinct and increasing | Bad: [${bad.slice(0, 3).join(", ")}]`,
  );

  const invalid: number[][] = [[0, 5], [5, 5], [6, 5], [-1, 3]];
  for (const pair of invalid) {
    number++;
    try {
      egyptianFraction(pair[0], pair[1]);
      check(number, false, `${pair[0]}/${pair[1]} | Expected: IllegalArgumentException`);
    } catch (e: unknown) {
      check(number, e instanceof IllegalArgumentError, `${pair[0]}/${pair[1]} raises IllegalArgumentException`);
    }
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
