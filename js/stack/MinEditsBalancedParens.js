/*
 * This problem was asked by Facebook.
 *
 * Given a string of parentheses, find the balanced string that can be
 * produced from it using the minimum number of insertions and deletions.
 * If there are multiple solutions, return any of them.
 *
 * For example, given "(()", you could return "(())". Given "))()(", you
 * could return "()()()()"
 */

"use strict";

/**
 * Scan left to right counting currently unmatched '('. A ')' with nothing to close is a dead end that must be
 * fixed by either deleting it or inserting a '(' before it; a '(' still open at the end must be fixed by
 * deleting it or inserting a ')'. Either way each unmatched character costs exactly one edit, so the minimum
 * number of edits is (unmatched ')') + (unmatched '('), and no edit sequence can do better because every
 * unmatched character needs at least one.
 *
 * This returns the insertion-only repair, which is what the prompt's examples show ("(()" -> "(())",
 * "))()(" -> "()()()()"): insert '(' before each unmatched ')', append ')' for each unmatched '('. (The
 * deletion-only repair, dropping those characters, uses the same number of edits; see
 * MinParensToRemove.js for that variant.) Any other character throws RangeError.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function balanceParentheses(s) {
  const result = [];
  let openCount = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "(") {
      openCount++;
    } else if (c === ")") {
      if (openCount === 0) {
        result.push("(");
      } else {
        openCount--;
      }
    } else {
      throw new RangeError(`unexpected character '${c}'`);
    }
    result.push(c);
  }
  result.push(")".repeat(openCount));
  return result.join("");
}

/** Minimum insertions plus deletions needed to balance s (without building the string). */
function minEdits(s) {
  let openCount = 0;
  let unmatchedClose = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "(") {
      openCount++;
    } else if (c === ")") {
      if (openCount > 0) {
        openCount--;
      } else {
        unmatchedClose++;
      }
    } else {
      throw new RangeError(`unexpected character '${c}'`);
    }
  }
  return unmatchedClose + openCount;
}

function isBalanced(s) {
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    depth += s[i] === "(" ? 1 : -1;
    if (depth < 0) {
      return false;
    }
  }
  return depth === 0;
}

/**
 * Independent oracle: the insert+delete distance from s to a target t is len(s) + len(t) - 2 * LCS(s, t).
 * Take the minimum over every balanced t up to twice the length of s (more edits than that is never needed).
 */
function minEditsBruteForce(s) {
  let best = Infinity;
  for (let length = 0; length <= 2 * s.length; length += 2) {
    const targets = [];
    if (length === 0) {
      targets.push("");
    } else {
      build("", 0, 0, length / 2, targets);
    }
    for (const t of targets) {
      best = Math.min(best, s.length + t.length - 2 * lcs(s, t));
    }
  }
  return best;
}

function build(prefix, opened, closed, half, out) {
  if (opened === half && closed === half) {
    out.push(prefix);
    return;
  }
  if (opened < half) {
    build(prefix + "(", opened + 1, closed, half, out);
  }
  if (closed < opened) {
    build(prefix + ")", opened, closed + 1, half, out);
  }
}

function lcs(a, b) {
  const table = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      table[i + 1][j + 1] =
        a[i] === b[j] ? table[i][j] + 1 : Math.max(table[i][j + 1], table[i + 1][j]);
    }
  }
  return table[a.length][b.length];
}

function isSubsequence(small, big) {
  let j = 0;
  for (let i = 0; i < big.length && j < small.length; i++) {
    if (big[i] === small[j]) {
      j++;
    }
  }
  return j === small.length;
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }
  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }
  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  let result = balanceParentheses("(()");
  check(1, result === "(())", "prompt example | Expected: (()), Got: " + result);

  result = balanceParentheses("))()(");
  check(2, result === "()()()()", "prompt example | Expected: ()()()(), Got: " + result);

  check(3, balanceParentheses("") === "", "empty string");
  check(4, balanceParentheses("()()") === "()()", "already balanced is unchanged");
  check(
    5,
    balanceParentheses(")(") === "()()",
    "wrong order needs two insertions | Got: " + balanceParentheses(")(")
  );

  const ok = minEdits("(()") === 1 && minEdits("))()(") === 3 && minEdits("((((") === 4 && minEdits("))))") === 4;
  check(6, ok, "edit counts: 1, 3, 4, 4");

  check(
    7,
    throwsError(() => balanceParentheses("(a)"), RangeError),
    "invalid character raises RangeError"
  );

  const rng = new Random(26);
  const bad = [];
  for (let round = 0; round < 300; round++) {
    let s = "";
    const len = rng.nextInt(7);
    for (let i = 0; i < len; i++) {
      s += rng.nextBoolean() ? "(" : ")";
    }
    const t = balanceParentheses(s);
    const edits = t.length - s.length;
    if (!isBalanced(t) || !isSubsequence(s, t) || edits !== minEdits(s) || edits !== minEditsBruteForce(s)) {
      bad.push(s + " -> " + t);
    }
  }
  check(
    8,
    bad.length === 0,
    "300 seeded random strings: balanced, contains the original, edit count equals the " +
      "exhaustive minimum | Bad: [" + bad.slice(0, 2).join(", ") + "]"
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
