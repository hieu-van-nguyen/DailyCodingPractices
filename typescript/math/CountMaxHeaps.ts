/*
 * This problem was asked by Microsoft.
 *
 * Write a program to determine how many distinct ways there are to create a
 * max heap from a list of N given integers.
 *
 * For example, if N = 3, and our integers are [1, 2, 3], there are two ways,
 * shown below.
 *
 *   3      3
 *  / \    / \
 * 1   2  2   1
 */

export {};

/**
 * A heap is a COMPLETE binary tree (all levels full except possibly the last, which fills from the left) in
 * which every parent exceeds its children. Its shape is therefore fixed by n, and the number of ways to fill it
 * with n distinct values depends only on n:
 * - the largest value must be the root;
 * - the other n - 1 values are split between the left subtree (which has L nodes, determined by the shape)
 *   and the right subtree (R = n - 1 - L nodes): choose WHICH L values go left in C(n - 1, L) ways;
 * - each side is then a heap of its own: H(L) and H(R) ways.
 *
 * So H(n) = C(n - 1, L) * H(L) * H(R), with H(0) = H(1) = 1. L comes from the heap height h = floor(log2 n):
 * the last level holds n - (2^h - 1) nodes, of which at most 2^(h-1) are in the left subtree.
 *
 * The N integers must be distinct for "distinct ways" to mean distinct trees; with repeated values the count
 * would differ, so use countMaxHeapsFor(values), which rejects duplicates. N = 0 has one (empty) heap.
 * Results are exact big integers (bigint).
 *
 * Time Complexity: O(n) (two sub-heaps per level are computed once each, with memoisation over the
 * O(log n) distinct sizes)
 * Space Complexity: O(log n)
 *
 * Throws Error if n is negative.
 */
function countMaxHeaps(n: number): bigint {
  if (n < 0) {
    throw new Error("n must not be negative");
  }
  const memo = new Map<number, bigint>();
  memo.set(0, 1n);
  memo.set(1, 1n);
  return heaps(n, memo);
}

function leftSize(size: number): number {
  const height = 31 - Math.clz32(size);        // size.bit_length() - 1
  const lastLevel = size - ((1 << height) - 1);
  return (1 << (height - 1)) - 1 + Math.min(lastLevel, 1 << (height - 1));
}

function heaps(size: number, memo: Map<number, bigint>): bigint {
  const cached = memo.get(size);
  if (cached !== undefined) {
    return cached;
  }
  const left = leftSize(size);
  const right = size - 1 - left;
  const result = comb(size - 1, left) * heaps(left, memo) * heaps(right, memo);
  memo.set(size, result);
  return result;
}

/** Exact binomial coefficient C(n, k) for 0 <= k <= n. */
function comb(n: number, k: number): bigint {
  const kk = Math.min(k, n - k);
  let result = 1n;
  for (let i = 1; i <= kk; i++) {
    result = (result * BigInt(n - kk + i)) / BigInt(i);
  }
  return result;
}

/**
 * The prompt's form: the number of distinct max heaps built from the given integers (which must be distinct).
 *
 * Throws Error if the values contain a duplicate.
 */
function countMaxHeapsFor<T>(values: T[]): bigint {
  if (new Set(values).size !== values.length) {
    throw new Error("the integers must be distinct");
  }
  return countMaxHeaps(values.length);
}

/**
 * Independent oracle: try every arrangement of the values in the array layout of a complete binary tree
 * (children of index i at 2i+1 and 2i+2) and count those satisfying the max-heap property. Distinct
 * arrangements are distinct trees (positions are counted, so the values are expected to be distinct).
 * The count stays tiny (at most n!), so a plain number is exact.
 */
function countMaxHeapsByPermutations(values: number[]): number {
  return permute([...values], 0);
}

function permute(arrangement: number[], index: number): number {
  if (index === arrangement.length) {
    for (let i = 1; i < arrangement.length; i++) {
      if (arrangement[Math.trunc((i - 1) / 2)] <= arrangement[i]) {
        return 0;
      }
    }
    return 1;
  }
  let total = 0;
  for (let i = index; i < arrangement.length; i++) {
    swap(arrangement, index, i);
    total += permute(arrangement, index + 1);
    swap(arrangement, index, i);
  }
  return total;
}

function swap(array: number[], i: number, j: number): void {
  const tmp = array[i];
  array[i] = array[j];
  array[j] = tmp;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function raises(fn: () => unknown): boolean {
  try {
    fn();
    return false;
  } catch (e: unknown) {
    return e instanceof Error;
  }
}

function main(): void {
  check(1, countMaxHeapsFor([1, 2, 3]) === 2n, "prompt example [1, 2, 3]: two heaps");

  const sequence: bigint[] = [];
  for (let n = 0; n <= 12; n++) {
    sequence.push(countMaxHeaps(n));
  }
  const expected = [1n, 1n, 1n, 2n, 3n, 8n, 20n, 80n, 210n, 896n, 3360n, 19200n, 79200n];    // N = 0..8 confirmed by the enumeration below
  let same = sequence.length === expected.length;
  for (let i = 0; same && i < expected.length; i++) {
    same = sequence[i] === expected[i];
  }
  check(2, same, `the sequence 1, 1, 1, 2, 3, 8, 20, 80, 210, 896, ... | Got: [${sequence.join(", ")}]`);

  const bad: number[] = [];
  for (let n = 0; n <= 8; n++) {
    const values: number[] = [];
    for (let i = 0; i < n; i++) {
      values.push(i);
    }
    if (countMaxHeaps(n) !== BigInt(countMaxHeapsByPermutations(values))) {
      bad.push(n);
    }
  }
  check(3, bad.length === 0, `N = 0..8 equals counting every valid arrangement of the array | Bad: [${bad.join(", ")}]`);

  check(4, countMaxHeapsFor([7, -3, 100, 5]) === 3n,
    "the count depends only on how many (distinct) values there are");

  const errors: string[] = [];
  if (!raises(() => countMaxHeapsFor([1, 2, 2]))) {
    errors.push("accepted");
  }
  if (!raises(() => countMaxHeaps(-1))) {
    errors.push("accepted");
  }
  check(5, errors.length === 0, "duplicate values and negative N raise IllegalArgumentException");

  const value = countMaxHeaps(1000);
  check(6, value > 10n ** 1000n,
    `N = 1000 is an exact ${value.toString().length}-digit integer`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
