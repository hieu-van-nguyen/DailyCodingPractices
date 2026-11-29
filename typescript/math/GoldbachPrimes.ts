/*
 * This problem was asked by Alibaba.
 *
 * Given an even number (greater than 2), return two prime numbers whose sum
 * will be equal to the given number.
 *
 * A solution will always exist. See Goldbach's conjecture.
 *
 * Example:
 *
 * Input: 4
 * Output: 2 + 2 = 4
 *
 * If there are more than one solution possible, return the
 * lexicographically smaller solution.
 *
 * If [a, b] is one solution with a <= b, and [c, d] is another solution
 * with c <= d, then
 *
 * [a, b] < [c, d]
 *
 * If a < c OR a==c AND b < d.
 */

export {};

/** Stands in for Java's IllegalArgumentException so tests can distinguish the exception type. */
class IllegalArgumentError extends Error {}

/**
 * Trial-division primality test (odd divisors up to the square root).
 * (Java long -> number: trial division is only feasible for values far below 2^53, so number is exact.)
 *
 * Time Complexity: O(sqrt(n))
 * Space Complexity: O(1)
 */
function isPrime(n: number): boolean {
  if (n < 2) {
    return false;
  }
  if (n % 2 === 0) {
    return n === 2;
  }
  for (let divisor = 3; divisor * divisor <= n; divisor += 2) {
    if (n % divisor === 0) {
      return false;
    }
  }
  return true;
}

/**
 * Iterate the smaller addend `a` upward from 2; the first a for which both a and n - a are prime is,
 * by construction, the lexicographically smallest pair (smallest a wins, and b = n - a is then forced).
 *
 * Returns [a, n - a], or null if no pair exists (unreachable if Goldbach's conjecture holds for n).
 * Throws IllegalArgumentError if n is not an even number greater than 2.
 *
 * Time Complexity: O(n * sqrt(n)) worst case (trial-division primality)
 * Space Complexity: O(1)
 */
function goldbachPair(n: number): number[] | null {
  if (n <= 2 || n % 2 !== 0) {
    throw new IllegalArgumentError("n must be an even number greater than 2");
  }

  for (let a = 2; a <= Math.trunc(n / 2); a++) {
    if (isPrime(a) && isPrime(n - a)) {
      return [a, n - a];
    }
  }

  return null; // unreachable if Goldbach's conjecture holds for n
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java Arrays.toString style: [1, 2] (or "null"). */
function fmt(values: number[] | null): string {
  return values === null ? "null" : `[${values.join(", ")}]`;
}

function main(): void {
  const testCases: number[][] = [
    [4, 2, 2],
    [6, 3, 3],
    [10, 3, 7], // lexicographically smaller than (5, 5)
    [28, 5, 23],
    [98, 19, 79],
    [100, 3, 97],
  ];

  let number = 0;
  for (const testCase of testCases) {
    number++;
    const expected = [testCase[1], testCase[2]];
    const result = goldbachPair(testCase[0]);
    check(
      number,
      result !== null && result.length === expected.length && result.every((v, i) => v === expected[i]),
      `goldbachPair(${testCase[0]}) | Expected: ${fmt(expected)}, Got: ${fmt(result)}`,
    );
  }

  for (const bad of [2, 7]) {
    number++;
    let raised = false;
    try {
      goldbachPair(bad);
    } catch (e: unknown) {
      raised = e instanceof IllegalArgumentError;
    }
    check(number, raised, `goldbachPair(${bad}) raises IllegalArgumentException`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
