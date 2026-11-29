/*
 * This problem was asked by Google.
 *
 * The power set of a set is the set of all its subsets. Write a function
 * that, given a set, generates its power set.
 *
 * For example, given the set {1, 2, 3}, it should return
 * {{}, {1}, {2}, {3}, {1, 2}, {1, 3}, {2, 3}, {1, 2, 3}}.
 *
 * You may also use a list or array to represent a set.
 */

"use strict";

/**
 * Iterative doubling: starting from just the empty subset, each new element doubles the collection of
 * subsets built so far by adding a copy of every existing subset with that element appended. The input
 * (any iterable) is read in iteration order and is not modified; each subset keeps that order.
 *
 * Time Complexity: O(n * 2^n) (2^n subsets, each up to size n)
 * Space Complexity: O(n * 2^n) for the output
 */
function powerSet(elements) {
  const subsets = [[]];
  for (const elem of elements) {
    const size = subsets.length;
    for (let i = 0; i < size; i++) {
      const extended = [...subsets[i]];
      extended.push(elem);
      subsets.push(extended);
    }
  }
  return subsets;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

// Canonical string for a set of numbers (order-insensitive), and for a set of such sets.
function subsetKey(subset) {
  return [...new Set(subset)].sort((a, b) => a - b).join(",");
}

function setOfSetsKeys(subsets) {
  return new Set(subsets.map(subsetKey));
}

function sameSet(a, b) {
  if (a.size !== b.size) return false;
  for (const x of a) if (!b.has(x)) return false;
  return true;
}

function runTests() {
  const inputs = [[1, 2, 3], [], [1]];
  const expected = [
    [[], [1], [2], [3], [1, 2], [1, 3], [2, 3], [1, 2, 3]],
    [[]],
    [[], [1]],
  ];
  for (let i = 0; i < inputs.length; i++) {
    const elements = inputs[i];
    const result = powerSet(elements);
    const got = setOfSetsKeys(result);
    const countOk = result.length === 1 << elements.length;
    check(
      i + 1,
      sameSet(got, setOfSetsKeys(expected[i])) && countOk,
      `Input: [${elements.join(", ")}] | Expected ${1 << elements.length} subsets, Got ${result.length}`,
    );
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
