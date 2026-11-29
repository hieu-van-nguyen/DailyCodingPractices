/*
 * This problem was asked by Yelp.
 *
 * Given a mapping of digits to letters (as in a phone number), and a digit
 * string, return all possible letters the number could represent. You can
 * assume each valid number in the mapping is a single digit.
 *
 * For example if {"2": ["a", "b", "c"], "3": ["d", "e", "f"], ...} then
 * "23" should return ["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"].
 *
 * (Normalized the prompt's mapping to all-string keys -- the original text
 * mixed a string key "2" with an int key 3.)
 */

"use strict";

const { isDeepStrictEqual } = require("node:util");

const DEFAULT_MAPPING = new Map([
  ["2", ["a", "b", "c"]],
  ["3", ["d", "e", "f"]],
  ["4", ["g", "h", "i"]],
  ["5", ["j", "k", "l"]],
  ["6", ["m", "n", "o"]],
  ["7", ["p", "q", "r", "s"]],
  ["8", ["t", "u", "v"]],
  ["9", ["w", "x", "y", "z"]],
]);

/**
 * Backtracking: build up one combination at a time, choosing each possible letter for the current digit
 * before recursing into the rest of the digit string. The order digits/letters are explored in directly
 * produces the combinations in lexicographic order. A `null` (or omitted) mapping means `DEFAULT_MAPPING`;
 * an empty digit string returns an empty list; a digit missing from the mapping has no letters, so the
 * result is empty.
 *
 * Time Complexity: O(4^n), where n is the number of digits (4 is the max letters mapped to any one digit)
 * Space Complexity: O(n) recursion depth, plus O(4^n) for the output
 */
function letterCombinations(digits, mapping = null) {
  const map = mapping === null || mapping === undefined ? DEFAULT_MAPPING : mapping;
  const result = [];
  if (digits.length === 0) {
    return result;
  }
  backtrack(digits, 0, [], map, result);
  return result;
}

function backtrack(digits, index, current, mapping, result) {
  if (index === digits.length) {
    result.push(current.join(""));
    return;
  }
  for (const letter of mapping.get(digits[index]) ?? []) {
    const length = current.length;
    current.push(letter);
    backtrack(digits, index + 1, current, mapping, result);
    current.length = length;
  }
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

// Java-style list formatting: [a, b]
function fmt(list) {
  return `[${list.join(", ")}]`;
}

function runTests() {
  const inputs = ["23", "", "2", "7"];
  const expected = [
    ["ad", "ae", "af", "bd", "be", "bf", "cd", "ce", "cf"],
    [],
    ["a", "b", "c"],
    ["p", "q", "r", "s"],
  ];
  for (let i = 0; i < inputs.length; i++) {
    const result = letterCombinations(inputs[i]);
    check(i + 1, isDeepStrictEqual(result, expected[i]), `digits='${inputs[i]}' | Expected: ${fmt(expected[i])}, Got: ${fmt(result)}`);
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
