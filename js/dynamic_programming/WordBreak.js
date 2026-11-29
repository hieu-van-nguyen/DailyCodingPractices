/*
 * This problem was asked by Microsoft.
 *
 * Given a dictionary of words and a string made up of those words (no
 * spaces), return the original sentence in a list. If there is more than
 * one possible reconstruction, return any of them. If there is no possible
 * reconstruction, then return null.
 *
 * For example, given the set of words 'quick', 'brown', 'the', 'fox', and
 * the string "thequickbrownfox", you should return
 * ['the', 'quick', 'brown', 'fox'].
 *
 * Given the set of words 'bed', 'bath', 'bedbath', 'and', 'beyond', and the
 * string "bedbathandbeyond", return either
 * ['bed', 'bath', 'and', 'beyond'] or ['bedbath', 'and', 'beyond'].
 */

"use strict";

/**
 * Top-down search with memoization keyed on the starting index. At each index, try every prefix of the
 * remaining suffix that is a dictionary word; if the rest of the string can also be broken up, we have a
 * reconstruction. Failed indices are memoized as null so we never re-explore a dead suffix.
 *
 * Returns the list of words, an empty list for the empty string, or null when no reconstruction exists.
 *
 * Time Complexity: O(n^2) states (start index) times O(n) work per state to slice/check prefixes -> O(n^3)
 * worst case.
 * Space Complexity: O(n) for the memo and recursion stack.
 */
function wordBreak(s, words) {
  return helper(s, words, 0, new Map());
}

function helper(s, words, start, memo) {
  if (start === s.length) {
    return [];
  }
  if (memo.has(start)) {
    return memo.get(start);
  }

  let result = null;
  for (let end = start + 1; end <= s.length; end++) {
    const word = s.substring(start, end);
    if (words.has(word)) {
      const rest = helper(s, words, end, memo);
      if (rest !== null) {
        result = [word, ...rest];
        break;
      }
    }
  }

  memo.set(start, result);
  return result;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function arraysEqual(a, b) {
  return a !== null && b !== null && a.length === b.length && a.every((v, i) => v === b[i]);
}

function fmt(list) {
  return list === null ? "null" : `[${list.join(", ")}]`;
}

function runTests() {
  const words1 = new Set(["quick", "brown", "the", "fox"]);
  const words2 = new Set(["bed", "bath", "bedbath", "and", "beyond"]);
  const words3 = new Set(["a", "aa"]);

  let result = wordBreak("thequickbrownfox", words1);
  check(1, arraysEqual(["the", "quick", "brown", "fox"], result),
    `Input: "thequickbrownfox" | Expected: [the, quick, brown, fox], Got: ${fmt(result)}`);

  // Two valid answers, so either is accepted.
  result = wordBreak("bedbathandbeyond", words2);
  const ok = arraysEqual(["bed", "bath", "and", "beyond"], result) || arraysEqual(["bedbath", "and", "beyond"], result);
  check(2, ok, `Input: "bedbathandbeyond" | Got: ${fmt(result)}`);

  result = wordBreak("aaab", words3);
  check(3, result === null, `Input: "aaab" (no valid reconstruction) | Expected: null, Got: ${fmt(result)}`);

  result = wordBreak("", words1);
  check(4, result !== null && result.length === 0,
    `Input: "" (empty string reconstructs to no words) | Expected: [], Got: ${fmt(result)}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
