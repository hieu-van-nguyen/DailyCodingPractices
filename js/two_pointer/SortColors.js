/*
 * This problem was asked by Google.
 *
 * Given an array of strictly the characters 'R', 'G', and 'B', segregate
 * the values of the array so that all the Rs come first, the Gs come
 * second, and the Bs come last. You can only swap elements of the array.
 *
 * Do this in linear time and in-place.
 *
 * For example, given the array ['G', 'B', 'R', 'R', 'B', 'R', 'G'], it
 * should become ['R', 'R', 'R', 'G', 'G', 'B', 'B'].
 */

"use strict";

/**
 * Dutch National Flag three-way partition. Three pointers: everything before `low` is confirmed 'R',
 * everything from `low` to `mid - 1` is confirmed 'G', everything after `high` is confirmed
 * 'B'; `mid` scans the unknown middle region. A single left-to-right pass classifies and swaps each
 * element into its final zone. The array (of 1-char strings) is rearranged in place and also returned.
 *
 * Time Complexity: O(n), single pass
 * Space Complexity: O(1), in-place
 */
function sortColors(arr) {
  let low = 0;
  let mid = 0;
  let high = arr.length - 1;

  while (mid <= high) {
    if (arr[mid] === "R") {
      swap(arr, low, mid);
      low++;
      mid++;
    } else if (arr[mid] === "G") {
      mid++;
    } else {
      // 'B'
      swap(arr, mid, high);
      high--;
    }
  }

  return arr;
}

function swap(arr, i, j) {
  const tmp = arr[i];
  arr[i] = arr[j];
  arr[j] = tmp;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function toStr(a) {
  return `[${a.join(", ")}]`;
}

function runTests() {
  const testCases = [
    ["GBRRBRG".split(""), "RRRGGBB".split("")],
    ["".split(""), "".split("")],
    ["R".split(""), "R".split("")],
    ["BGR".split(""), "RGB".split("")],
    ["RRR".split(""), "RRR".split("")],
    ["BBGGRR".split(""), "RRGGBB".split("")],
  ];

  for (let i = 0; i < testCases.length; i++) {
    const arr = testCases[i][0];
    const expected = testCases[i][1];
    const result = sortColors(arr.slice());
    check(i + 1, arraysEqual(result, expected), `Input: ${toStr(arr)} | Expected: ${toStr(expected)}, Got: ${toStr(result)}`);
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
