/*
 * This problem was asked by Uber.
 *
 * Suppose an array sorted in ascending order is rotated at some pivot
 * unknown to you beforehand. Find the minimum element in O(log N) time. You
 * may assume the array does not contain duplicates.
 *
 * For example, given [5, 7, 10, 3, 4], return 3
 */

"use strict";

/**
 * Binary search for the rotation point. Compare the middle element with the right end: if nums[mid] >
 * nums[hi], the drop (and so the minimum) lies strictly to the right of mid; otherwise the minimum is at mid
 * or to its left, so hi = mid. The range shrinks until lo == hi. Without duplicates the comparison is always
 * decisive. (With duplicates it would not be, and the worst case degrades to O(n).)
 *
 * An array that was not rotated (or rotated by a full turn) returns its first element. An empty array
 * throws RangeError.
 *
 * Accepts either an array, or (size, read) where `read(i)` returns the i-th element of an array of the
 * given size (any random-access source; it lets the tests count how many elements are read).
 *
 * Time Complexity: O(log n)
 * Space Complexity: O(1)
 */
function findMinimum(numsOrSize, maybeRead) {
  let size;
  let read;
  if (Array.isArray(numsOrSize)) {
    const nums = numsOrSize;
    size = nums.length;
    read = (i) => nums[i];
  } else {
    size = numsOrSize;
    read = maybeRead;
  }
  if (size === 0) {
    throw new RangeError("array is empty");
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
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function runTests() {
  const inputs = [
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

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = findMinimum(inputs[i]);
    check(number, result === expecteds[i], `nums=[${inputs[i].join(", ")}] | Expected: `
      + `${expecteds[i]}, Got: ${result}`);
  }

  number++;
  const bad = [];
  for (let n = 1; n < 40; n++) {
    const base = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      base[i] = 10 + 3 * i;
    }
    for (let r = 0; r < n; r++) {
      const rotated = new Array(n).fill(0);
      for (let i = 0; i < n; i++) {
        rotated[i] = base[(i + r) % n];
      }
      if (findMinimum(rotated) !== base[0]) {
        bad.push(`[${rotated.join(", ")}]`);
      }
    }
  }
  check(number, bad.length === 0, "every rotation of sorted arrays of length 1..39 | Bad: "
    + (bad.length === 0 ? "[]" : bad[0]));

  number++;
  // Count element reads through a wrapper to confirm logarithmic behaviour.
  const big = new Array(1000000).fill(0);
  for (let i = 0; i < 500000; i++) {
    big[i] = 500000 + i;
    big[500000 + i] = i;
  }
  const reads = [0];
  const result = findMinimum(big.length, (i) => {
    reads[0]++;
    return big[i];
  });
  check(number, result === 0 && reads[0] < 100, `1,000,000 elements read in O(log n) | Reads: ${reads[0]}`);

  number++;
  const threw = throwsError(() => findMinimum([]), RangeError);
  check(number, threw, "empty array raises RangeError");

  if (failures > 0) process.exitCode = 1;
}

runTests();
