/*
 * This problem was asked by Palantir.
 *
 * Given a number represented by a list of digits, find the next greater
 * permutation of a number, in terms of lexicographic ordering. If there is
 * not a greater permutation possible, return the permutation with the
 * lowest value/ordering.
 *
 * For example, the list [1,2,3] should return [1,3,2]. The list [1,3,2]
 * should return [2,1,3]. The list [3,2,1] should return [1,2,3].
 *
 * Can you perform the operation without allocating extra memory
 * (disregarding the input memory)?
 *
 * This problem was asked by IBM.
 *
 * Given an integer, find the next permutation of it in absolute order. For
 * example, given 48975, the next permutation would be 49578.
 *
 * (Same algorithm on the integer's digits: `nextPermutationOfInteger`.)
 */

export {};

/**
 * In place, O(1) extra space:
 * 1. Scan from the right to find the first index i where digits[i] < digits[i + 1] (the first place the
 *    sequence stops being non-increasing from the right). Everything right of i is currently the highest possible
 *    arrangement for those digits, so if no such i exists, the whole array is the highest permutation -- reverse it
 *    entirely to wrap around to the lowest.
 * 2. Otherwise, scan from the right again to find the smallest digit right of i that's still greater than
 *    digits[i], swap them in (this is the smallest valid increase at position i).
 * 3. Reverse everything right of i, turning that suffix (which was non-increasing) into its lowest arrangement
 *    (non-decreasing), giving the smallest possible permutation greater than the input.
 *
 * Mutates `digits` in place and also returns the same array for convenience.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function nextPermutation(digits: number[]): number[] {
  const n = digits.length;
  let i = n - 2;
  while (i >= 0 && digits[i] >= digits[i + 1]) {
    i--;
  }

  if (i >= 0) {
    let j = n - 1;
    while (digits[j] <= digits[i]) {
      j--;
    }
    const tmp = digits[i];
    digits[i] = digits[j];
    digits[j] = tmp;
  }

  for (let lo = i + 1, hi = n - 1; lo < hi; lo++, hi--) {
    const tmp = digits[lo];
    digits[lo] = digits[hi];
    digits[hi] = tmp;
  }
  return digits;
}

const LONG_MAX = 9223372036854775807n;

/**
 * The smallest integer greater than n that uses exactly the same digits, or `null` if n is already the
 * largest arrangement (for example 321, or a single digit). Unlike the array version this does not wrap around:
 * the lowest arrangement can start with 0 and so isn't a sensible integer. Negative input throws
 * an Error. (Python ints are unbounded; Java's `long` is modelled here with `bigint`, and a result that does
 * not fit in a signed 64-bit long throws a RangeError, like Java's ArithmeticException.)
 *
 * Time Complexity: O(d), d = number of digits
 * Space Complexity: O(d)
 */
function nextPermutationOfInteger(n: bigint): bigint | null {
  if (n < 0n) {
    throw new Error("n must be non-negative");
  }
  const text = n.toString();
  const digits: number[] = [];
  for (let k = 0; k < text.length; k++) {
    digits.push(text.charCodeAt(k) - 48);
  }
  let i = digits.length - 2;
  while (i >= 0 && digits[i] >= digits[i + 1]) {
    i--;
  }
  if (i < 0) {
    return null;
  }
  nextPermutation(digits);
  let result = 0n;
  for (const d of digits) {
    result = result * 10n + BigInt(d);
    if (result > LONG_MAX) {
      throw new RangeError("long overflow");
    }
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

function fmt(arr: readonly unknown[]): string {
  return `[${arr.join(", ")}]`;
}

function sameArray(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** Oracle helper: collects every permutation of the characters that is a valid integer (no leading zero). */
function permute(chars: string[], k: number, out: Set<bigint>): void {
  if (k === chars.length) {
    if (chars[0] !== "0" || chars.length === 1) {
      out.add(BigInt(chars.join("")));
    }
    return;
  }
  for (let i = k; i < chars.length; i++) {
    let t = chars[k];
    chars[k] = chars[i];
    chars[i] = t;
    permute(chars, k + 1, out);
    t = chars[k];
    chars[k] = chars[i];
    chars[i] = t;
  }
}

function main(): void {
  const inputs: number[][] = [[1, 2, 3], [1, 3, 2], [3, 2, 1], [1, 1, 5], [1], [2, 3, 1]];
  const expected: number[][] = [[1, 3, 2], [2, 1, 3], [1, 2, 3], [1, 5, 1], [1], [3, 1, 2]];
  for (let i = 0; i < inputs.length; i++) {
    const original = inputs[i];
    const result = nextPermutation(original);
    const mutatedInPlace = result === original;
    check(i + 1, sameArray(result, expected[i]) && mutatedInPlace,
      `Expected: ${fmt(expected[i])}, Got: ${fmt(result)} | In-place: ${mutatedInPlace}`);
  }

  let number = inputs.length;
  const integerInputs: bigint[] = [48975n, 123n, 132n, 321n, 7n, 1000n, 115n, 120n, 99n];
  const integerExpected: (bigint | null)[] = [49578n, 132n, 213n, null, null, null, 151n, 201n, null];
  for (let i = 0; i < integerInputs.length; i++) {
    number++;
    const result = nextPermutationOfInteger(integerInputs[i]);
    check(number, result === integerExpected[i], `integer ${integerInputs[i]} | Expected: ${integerExpected[i]}, Got: ${result}`);
  }

  number++;
  const bad: number[] = [];
  for (let n = 0; n < 2000; n++) {
    const perms = new Set<bigint>();
    permute(n.toString().split(""), 0, perms);
    let oracle: bigint | null = null;
    for (const m of perms) {
      if (m > BigInt(n) && (oracle === null || m < oracle)) {
        oracle = m;
      }
    }
    if (nextPermutationOfInteger(BigInt(n)) !== oracle) {
      bad.push(n);
    }
  }
  check(number, bad.length === 0,
    `every integer 0..1999 matches a brute-force permutation oracle | Bad: ${fmt(bad.slice(0, 5))}`);

  number++;
  let threw = false;
  try {
    nextPermutationOfInteger(-5n);
  } catch (e: unknown) {
    threw = e instanceof Error;
  }
  check(number, threw, "negative input raises an Error");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
