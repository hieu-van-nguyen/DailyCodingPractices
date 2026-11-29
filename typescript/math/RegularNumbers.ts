/*
 * This problem was asked by Google.
 *
 * A regular number in mathematics is defined as one which evenly divides some
 * power of 60. Equivalently, we can say that a regular number is one whose
 * only prime divisors are 2, 3, and 5.
 *
 * These numbers have had many applications, from helping ancient Babylonians
 * keep time to tuning instruments according to the diatonic scale.
 *
 * Given an integer N, write a program that returns, in order, the first N
 * regular numbers
 */

export {};

// Values are plain numbers: every value generated here (several thousand regular numbers) stays far below
// 2^53, and an explicit safe-integer check throws a RangeError if one would ever overflow.
function multiplyExact(a: number, b: number): number {
  const product = a * b;
  if (!Number.isSafeInteger(product)) {
    throw new RangeError("overflow");
  }
  return product;
}

/**
 * Builds the numbers in order with three pointers instead of testing every integer. Every regular number
 * after 1 is a smaller regular number times 2, 3 or 5, so keep, for each factor, a pointer to the smallest
 * regular number whose multiple by that factor has not been used yet. The next regular number is the
 * smallest of the three candidates; every pointer that produced it advances (so a value like 6 = 2 * 3 =
 * 3 * 2 is appended only once).
 *
 * 1 counts (it divides 60^0 and has no prime divisors). N <= 0 gives an empty list. Values are numbers
 * (fine for several hundred thousand numbers); a RangeError is thrown if one would overflow.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function firstRegularNumbers(n: number): number[] {
  const regular: number[] = [];
  if (n <= 0) {
    return regular;
  }
  regular.push(1);
  let i2 = 0;
  let i3 = 0;
  let i5 = 0;
  while (regular.length < n) {
    const next2 = multiplyExact(regular[i2]!, 2);
    const next3 = multiplyExact(regular[i3]!, 3);
    const next5 = multiplyExact(regular[i5]!, 5);
    const smallest = Math.min(next2, Math.min(next3, next5));
    regular.push(smallest);
    if (smallest === next2) {
      i2++;
    }
    if (smallest === next3) {
      i3++;
    }
    if (smallest === next5) {
      i5++;
    }
  }
  return regular;
}

/** Independent oracle: test each integer in turn by stripping factors of 2, 3 and 5. */
function firstRegularNumbersByTrial(n: number): number[] {
  const found: number[] = [];
  let candidate = 1;
  while (found.length < n) {
    let rest = candidate;
    for (const prime of [2, 3, 5]) {
      while (rest % prime === 0) {
        rest /= prime;
      }
    }
    if (rest === 1) {
      found.push(candidate);
    }
    candidate++;
  }
  return found;
}

/** Second independent check, straight from the prompt's first definition. */
function dividesAPowerOf60(number: number, maxPower: number = 64): boolean {
  const divisor = BigInt(number);
  let power = 1n;
  for (let i = 0; i < maxPower; i++) {
    if (power % divisor === 0n) {
      return true;
    }
    power *= 60n;
  }
  return false;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function arraysEqual(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

/** Java List.toString style: [a, b, c]. */
function fmt(items: readonly number[]): string {
  return `[${items.join(", ")}]`;
}

function main(): void {
  const expected = [
    1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 25, 27, 30, 32, 36, 40, 45, 48, 50, 54, 60,
  ];
  let result = firstRegularNumbers(26);
  check(1, arraysEqual(result, expected), `the first 26 regular numbers, up to 60 | Got: ${fmt(result)}`);

  check(2, firstRegularNumbers(0).length === 0 && firstRegularNumbers(-5).length === 0, "N <= 0 gives an empty list");
  check(3, arraysEqual(firstRegularNumbers(1), [1]), "N = 1");

  result = firstRegularNumbers(10);
  check(
    4,
    arraysEqual(result, [1, 2, 3, 4, 5, 6, 8, 9, 10, 12]),
    `the first 10 (7 and 11 are skipped) | Got: ${fmt(result)}`,
  );

  result = firstRegularNumbers(1000);
  check(5, arraysEqual(result, firstRegularNumbersByTrial(1000)), "the first 1000 match trial division");

  let ok = new Set(result).size === result.length;
  for (let i = 0; i + 1 < result.length; i++) {
    ok = ok && result[i]! < result[i + 1]!;
  }
  check(6, ok, "strictly increasing, no duplicates");

  ok = true;
  for (const number of firstRegularNumbers(200)) {
    ok = ok && dividesAPowerOf60(number);
  }
  check(7, ok, "each of the first 200 divides some power of 60 (the prompt's own definition)");

  const below100: number[] = [];
  for (const number of firstRegularNumbers(40)) {
    if (number <= 100) {
      below100.push(number);
    }
  }
  below100.sort((a, b) => a - b);
  const expectedBelow100: number[] = [];
  for (let number = 1; number <= 100; number++) {
    if (dividesAPowerOf60(number)) {
      expectedBelow100.push(number);
    }
  }
  check(
    8,
    arraysEqual(below100, expectedBelow100),
    `the numbers up to 100 that divide a power of 60 are exactly the regular ones, none missed | Got: ${fmt(below100)}`,
  );

  result = firstRegularNumbers(5000);
  const sortedDistinct = arraysEqual([...new Set(result)].sort((a, b) => a - b), result);
  check(
    9,
    result.length === 5000 && arraysEqual(result.slice(0, 50), firstRegularNumbersByTrial(50)) && sortedDistinct,
    "5000 numbers are generated in order",
  );

  const bad: number[] = [];
  for (let n = 0; n < 80; n++) {
    if (!arraysEqual(firstRegularNumbers(n), firstRegularNumbersByTrial(n))) {
      bad.push(n);
    }
  }
  check(10, bad.length === 0, `every N from 0 to 79 matches trial division | Bad: ${fmt(bad.slice(0, Math.min(3, bad.length)))}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
