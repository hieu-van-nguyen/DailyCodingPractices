/*
 * This problem was asked by Uber.
 *
 * Suppose an array sorted in ascending order is rotated at some pivot
 * unknown to you beforehand. Find the minimum element in O(log N) time. You
 * may assume the array does not contain duplicates.
 *
 * For example, given [5, 7, 10, 3, 4], return 3
 */

export {};

/**
 * Binary search for the rotation point. Compare the middle element with the right end: if nums[mid] >
 * nums[hi], the drop (and so the minimum) lies strictly to the right of mid; otherwise the minimum is at mid
 * or to its left, so hi = mid. The range shrinks until lo == hi. Without duplicates the comparison is always
 * decisive. (With duplicates it would not be, and the worst case degrades to O(n).)
 *
 * An array that was not rotated (or rotated by a full turn) returns its first element. An empty array
 * throws an Error.
 *
 * Time Complexity: O(log n)
 * Space Complexity: O(1)
 */
function findMinimum(nums: number[]): number {
  return findMinimumFrom(nums.length, (i) => nums[i]);
}

/**
 * Same search over any random-access source: `read(i)` returns the i-th element of an
 * array of the given size. It lets the tests count how many elements are read.
 */
function findMinimumFrom(size: number, read: (index: number) => number): number {
  if (size === 0) {
    throw new Error("array is empty");
  }
  let lo = 0;
  let hi = size - 1;
  while (lo < hi) {
    const mid = lo + Math.trunc((hi - lo) / 2);
    if (read(mid) > read(hi)) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return read(lo);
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
function fmt(values: number[]): string {
  return `[${values.join(", ")}]`;
}

function main(): void {
  const inputs: number[][] = [
    [5, 7, 10, 3, 4],
    [1, 2, 3, 4, 5], // not rotated
    [2, 1],
    [9],
    [3, 4, 5, 1, 2],
    [4, 5, 6, 7, 0, 1, 2],
    [2, 3, 4, 5, 1], // pivot at the very end
    [5, 1, 2, 3, 4], // pivot right after the first element
    [-3, -2, -9, -8, -5],
  ];
  const expecteds = [3, 1, 1, 9, 1, 0, 1, 1, -9];

  let num = 0;
  for (let i = 0; i < inputs.length; i++) {
    num++;
    const found = findMinimum(inputs[i]);
    check(num, found === expecteds[i], `nums=${fmt(inputs[i])} | Expected: ${expecteds[i]}, Got: ${found}`);
  }

  num++;
  const bad: string[] = [];
  for (let n = 1; n < 40; n++) {
    const base: number[] = [];
    for (let i = 0; i < n; i++) {
      base.push(10 + 3 * i);
    }
    for (let r = 0; r < n; r++) {
      const rotated: number[] = [];
      for (let i = 0; i < n; i++) {
        rotated.push(base[(i + r) % n]);
      }
      if (findMinimum(rotated) !== base[0]) {
        bad.push(fmt(rotated));
      }
    }
  }
  check(num, bad.length === 0, `every rotation of sorted arrays of length 1..39 | Bad: ${bad.length === 0 ? "[]" : bad[0]}`);

  num++;
  // Count element reads through a wrapper to confirm logarithmic behaviour.
  const big: number[] = new Array<number>(1_000_000);
  for (let i = 0; i < 500_000; i++) {
    big[i] = 500_000 + i;
    big[500_000 + i] = i;
  }
  let reads = 0;
  const bigResult = findMinimumFrom(big.length, (i) => {
    reads++;
    return big[i];
  });
  check(num, bigResult === 0 && reads < 100, `1,000,000 elements read in O(log n) | Reads: ${reads}`);

  num++;
  let threw = false;
  try {
    findMinimum([]);
  } catch (e: unknown) {
    threw = e instanceof Error;
  }
  check(num, threw, "empty array raises an Error (IllegalArgumentException in Java)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
