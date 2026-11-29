/*
 * This problem was asked by Facebook.
 *
 * Write a function that rotates a list by k elements. For example,
 * [1, 2, 3, 4, 5, 6] rotated by two becomes [3, 4, 5, 6, 1, 2].
 *
 * Try solving this without creating a copy of the list. How many swap or
 * move operations do you need?
 */

"use strict";

/**
 * Three-reversal rotation, entirely in place. To rotate left by k: reverse the first k elements, reverse
 * the remaining n - k, then reverse the whole array. Each reversal is done with pairwise swaps.
 *
 * Answer to "how many swaps": floor(k/2) + floor((n-k)/2) + floor(n/2), which never exceeds n. (The
 * juggling/cycle-leader method needs exactly n element moves, the theoretical minimum since every element
 * must move, but is trickier to get right.)
 *
 * k is reduced modulo n (floor modulo), so k > n wraps around and a negative k rotates right.
 * Returns the number of swaps performed.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function rotateLeftCountSwaps(nums, k) {
  const n = nums.length;
  if (n === 0) {
    return 0;
  }
  const shift = ((k % n) + n) % n; // floorMod
  if (shift === 0) {
    return 0;
  }

  let swaps = 0;
  const ranges = [[0, shift - 1], [shift, n - 1], [0, n - 1]];
  for (const range of ranges) {
    let lo = range[0];
    let hi = range[1];
    while (lo < hi) {
      const tmp = nums[lo];
      nums[lo] = nums[hi];
      nums[hi] = tmp;
      lo++;
      hi--;
      swaps++;
    }
  }
  return swaps;
}

/** Rotates `nums` left by k in place and returns the same array object. */
function rotateLeft(nums, k) {
  rotateLeftCountSwaps(nums, k);
  return nums;
}

// --- Test Suite ---

function arraysEqual(a, b) {
  if (a === null || b === null) return a === b;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function toStr(a) {
  return a === null ? "null" : `[${a.join(", ")}]`;
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const inputs = [
    [1, 2, 3, 4, 5, 6],
    [1, 2, 3, 4, 5, 6],
    [1, 2, 3, 4, 5, 6], // full turn
    [1, 2, 3, 4, 5, 6], // k > n wraps
    [],
    [7],
    [1, 2, 3], // negative k rotates right
  ];
  const ks = [2, 0, 6, 8, 3, 5, -1];
  const expecteds = [
    [3, 4, 5, 6, 1, 2],
    [1, 2, 3, 4, 5, 6],
    [1, 2, 3, 4, 5, 6],
    [3, 4, 5, 6, 1, 2],
    [],
    [7],
    [3, 1, 2],
  ];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const nums = inputs[i];
    const result = rotateLeft(nums, ks[i]);
    const ok = arraysEqual(result, expecteds[i]) && result === nums;
    check(number, ok, `rotate_left(k=${ks[i]}) | Expected: ${toStr(expecteds[i])}, Got: ${toStr(result)}, same array object: ${result === nums}`);
  }

  // Swap counts: n=6,k=2 -> 1 + 2 + 3 = 6;  n=7,k=3 -> 1 + 2 + 3 = 6.
  const swapInputs = [[1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6, 7]];
  const swapKs = [2, 3];
  const expectedSwaps = [6, 6];
  for (let i = 0; i < swapInputs.length; i++) {
    number++;
    const n = swapInputs[i].length;
    const swaps = rotateLeftCountSwaps(swapInputs[i], swapKs[i]);
    check(number, swaps === expectedSwaps[i], `swaps for n=${n}, k=${swapKs[i]} | Expected: ${expectedSwaps[i]}, Got: ${swaps}`);
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
