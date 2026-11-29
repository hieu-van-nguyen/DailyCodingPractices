/*
 * This problem was asked by Goldman Sachs.
 *
 * Given a list of numbers L, implement a method sum(i, j) which returns
 * the sum from the sublist L[i:j] (including i, excluding j).
 *
 * For example, given L = [1, 2, 3, 4, 5], sum(1, 3) should return
 * sum([2, 3]), which is 5.
 *
 * You can assume that you can do some pre-processing. sum() should be
 * optimized over the pre-processing step.
 */

export {};

/**
 * Pre-processing builds prefix sums: prefix[k] is the sum of the first k elements (prefix[0] = 0). Then
 * sum(i, j) = prefix[j] - prefix[i], a constant-time lookup no matter how long the range is.
 *
 * Bounds follow Python slice semantics (not exceptions): indices are clamped to [0, L.length] and an
 * empty or reversed range sums to 0. The original array is not kept (the prefix sums are a copy of the
 * information), so later changes to it don't affect results. Java used longs; here sums are plain numbers, exact
 * because every value in use stays far below 2^53.
 *
 * Time Complexity: O(n) pre-processing, O(1) per sum()
 * Space Complexity: O(n)
 */
class RangeSum {
  private readonly prefix: number[];

  constructor(values: number[]) {
    this.prefix = new Array<number>(values.length + 1).fill(0);
    for (let k = 0; k < values.length; k++) {
      this.prefix[k + 1] = this.prefix[k] + values[k];
    }
  }

  /** Sum of L[i:j] (including i, excluding j), with i and j clamped to [0, L.length]; empty/reversed gives 0. */
  sum(i: number, j: number): number {
    const n = this.prefix.length - 1;
    i = Math.max(0, Math.min(i, n));
    j = Math.max(0, Math.min(j, n));
    if (i >= j) {
      return 0;
    }
    return this.prefix[j] - this.prefix[i];
  }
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
  const values = [1, 2, 3, 4, 5];
  const rs = new RangeSum(values);

  const cases: [number, number, number, string][] = [
    [1, 3, 5, "prompt example sum([2, 3])"],
    [0, 5, 15, "full range"],
    [0, 0, 0, "empty range"],
    [2, 2, 0, "empty range in the middle"],
    [4, 5, 5, "last element"],
    [0, 1, 1, "first element"],
    [3, 1, 0, "reversed range"],
    [-2, 2, 3, "negative start clamps to 0, like a slice"],
    [3, 99, 9, "end beyond the list clamps to len(L)"],
  ];
  let number = 0;
  for (const c of cases) {
    number++;
    const [i, j, want, label] = c;
    const result = rs.sum(i, j);
    check(number, result === want, `sum(${i}, ${j}) ${label} | Expected: ${want}, Got: ${result}`);
  }

  number++;
  const empty = new RangeSum([]);
  check(number, empty.sum(0, 0) === 0 && empty.sum(0, 5) === 0, "empty list");

  number++;
  const neg = new RangeSum([5, -3, 2, -8, 4]);
  const ok = neg.sum(0, 5) === 0 && neg.sum(1, 4) === -9 && neg.sum(3, 4) === -8;
  check(number, ok, "negative values");

  number++;
  const source = [1, 2, 3];
  const snapshotRs = new RangeSum(source);
  source[0] = 100;
  check(number, snapshotRs.sum(0, 3) === 6, "later edits to the source list don't change results");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
