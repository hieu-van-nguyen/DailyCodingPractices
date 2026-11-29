/*
 * This problem was asked by Snapchat.
 *
 * Given a list of possibly overlapping intervals, return a new list of
 * intervals where all overlapping intervals have been merged.
 *
 * The input list is not necessarily ordered in any way.
 *
 * For example, given [(1, 3), (5, 8), (4, 10), (20, 25)], you should
 * return [(1, 3), (4, 10), (20, 25)].
 */

"use strict";

/**
 * Sort by start so any intervals that overlap become adjacent in the list. Walk through once, extending the
 * current merged interval's end whenever the next interval starts at or before it; otherwise the current
 * merged interval is final and a new one begins. Each interval is a [start, end] pair; the input (and the
 * pairs in it) is not modified.
 *
 * Time Complexity: O(n log n), dominated by the sort
 * Space Complexity: O(n) for the output
 */
function mergeIntervals(intervals) {
  if (intervals.length === 0) {
    return [];
  }

  const sorted = intervals.slice();
  sorted.sort((a, b) => a[0] - b[0]);
  const merged = [[sorted[0][0], sorted[0][1]]];

  for (let i = 1; i < sorted.length; i++) {
    const start = sorted[i][0];
    const end = sorted[i][1];
    const last = merged[merged.length - 1];
    if (start <= last[1]) {
      last[1] = Math.max(last[1], end);
    } else {
      merged.push([start, end]);
    }
  }

  return merged;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function deepEqual(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((x, i) => deepEqual(x, b[i]));
  }
  return a === b;
}

function show(value) {
  return Array.isArray(value) ? `[${value.map(show).join(", ")}]` : String(value);
}

function runTests() {
  const inputs = [
    [[1, 3], [5, 8], [4, 10], [20, 25]],
    [],
    [[1, 5]],
    [[1, 4], [4, 5]],                    // touching endpoints merge
    [[1, 10], [2, 3], [4, 5]],           // fully nested intervals
    [[5, 6], [1, 2]],                    // unordered input, no overlap
  ];
  const expecteds = [
    [[1, 3], [4, 10], [20, 25]],
    [],
    [[1, 5]],
    [[1, 5]],
    [[1, 10]],
    [[1, 2], [5, 6]],
  ];
  for (let i = 0; i < inputs.length; i++) {
    const result = mergeIntervals(inputs[i]);
    check(i + 1, deepEqual(result, expecteds[i]), `intervals=${show(inputs[i])}`
      + ` | Expected: ${show(expecteds[i])}, Got: ${show(result)}`);
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
