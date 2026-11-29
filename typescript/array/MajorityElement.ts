/*
 * This problem was asked by MongoDB.
 *
 * Given a list of elements, find the majority element, which appears more
 * than half the time (> floor(len(lst) / 2.0)).
 *
 * You can assume that such element exists.
 *
 * For example, given [1, 2, 1, 1, 3, 4, 0], return 1.
 *
 * Erratum: the prompt's own example has no majority element under its own
 * definition -- 1 appears 3 times in 7 elements, and 3 is not > floor(7 /
 * 2) = 3. It is the most frequent element (a plurality), which is why the
 * expected answer is 1. Two functions are provided: `most_frequent`
 * reproduces the prompt's example (and equals the majority element
 * whenever one exists), and `majority_element` is the O(1)-space
 * Boyer-Moore solution for inputs that really do have a majority.
 * (In this TypeScript port the two functions are mostFrequent and majorityElement.)
 */

export {};

/**
 * The element with the highest count. When a true majority exists this is that element; on the prompt's
 * example (no strict majority) it still returns the intended answer, 1. Ties go to the element that appears
 * first in the list. Returns `null` for an empty list.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(k), where k is the number of distinct elements
 */
function mostFrequent<T>(lst: readonly T[]): T | null {
  if (lst.length === 0) {
    return null;
  }
  const counts = new Map<T, number>();
  let top = 0;
  for (const item of lst) {
    const next = (counts.get(item) ?? 0) + 1;
    counts.set(item, next);
    top = Math.max(top, next);
  }
  for (const item of lst) {
    if (counts.get(item) === top) {
      return item;
    }
  }
  return null; // unreachable: some element always has the top count
}

/**
 * Boyer-Moore voting. Keep a candidate and a counter: a matching element increments the counter, a different
 * one decrements it, and when the counter hits zero the next element becomes the candidate. Every decrement
 * cancels one occurrence of the candidate against one occurrence of something else; since a strict majority
 * outnumbers all other elements combined, it is the one left standing.
 *
 * Only valid when a strict majority really exists, as the prompt promises; no verification pass is made,
 * so on input without one the result is just whatever candidate survives. (That is exactly why it cannot be
 * used on the prompt's example -- see the erratum above.) Returns `null` for an empty list.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function majorityElement<T>(lst: readonly T[]): T | null {
  let candidate: T | null = null;
  let count = 0;
  for (const item of lst) {
    if (count === 0) {
      candidate = item;
    }
    count += item === candidate ? 1 : -1;
  }
  return candidate;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java-style list text: [1, 2, 3]. */
function fmt(values: readonly unknown[]): string {
  return `[${values.map((v) => String(v)).join(", ")}]`;
}

function checkMajority<T>(number: number, lst: T[], expected: T): void {
  const snapshot = lst.slice();
  const boyerMoore = majorityElement(lst);
  const frequent = mostFrequent(lst);
  const unchanged = lst.length === snapshot.length && lst.every((v, i) => v === snapshot[i]);
  const ok = boyerMoore === expected && frequent === expected && unchanged;
  check(number, ok, `lst=${fmt(lst)} | Expected: ${expected}, Boyer-Moore: ${boyerMoore}, mostFrequent: ${frequent}`);
}

function main(): void {
  const promptExample = [1, 2, 1, 1, 3, 4, 0];
  const result = mostFrequent(promptExample);
  check(1, result === 1, `mostFrequent on the prompt's example | Expected: 1, Got: ${result}`);

  // Inputs that genuinely have a strict majority: both functions must agree.
  let testNumber = 1;
  checkMajority(++testNumber, [5], 5);
  checkMajority(++testNumber, [2, 2], 2);
  checkMajority(++testNumber, [3, 3, 4], 3);
  checkMajority(++testNumber, [4, 3, 3], 3); // majority at the end
  checkMajority(++testNumber, [1, 2, 2, 1, 1], 1); // candidate flips before settling
  checkMajority(++testNumber, ["a", "b", "a", "c", "a"], "a"); // non-numeric elements
  checkMajority(++testNumber, [7, 7, 7, 7], 7);
  checkMajority(++testNumber, [1, 2, 3, 3, 3, 3, 2, 1, 3], 3);
  checkMajority(++testNumber, [0, 0, 1, 1, 0], 0); // zero as the majority

  testNumber++;
  check(testNumber, mostFrequent<number>([]) === null, "mostFrequent on an empty list | Expected: null");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
