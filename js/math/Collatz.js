/*
 * This problem was asked by Apple.
 *
 * A Collatz sequence in mathematics can be defined as follows. Starting
 * with any positive integer:
 *
 * if n is even, the next number in the sequence is n / 2
 * if n is odd, the next number in the sequence is 3n + 1
 * It is conjectured that every such sequence eventually reaches the number
 * 1. Test this conjecture.
 *
 * Bonus: What input n <= 1000000 gives the longest sequence?
 */

"use strict";

/**
 * Next term. Values are Numbers; a RangeError is thrown if a term would leave the exactly representable
 * integer range (2^53 - 1), the counterpart of the Java version's long overflow check.
 */
function next(n) {
  if (n % 2 === 0) {
    return n / 2;
  }
  const result = 3 * n + 1;
  if (!Number.isSafeInteger(result)) {
    throw new RangeError("Collatz term overflows");
  }
  return result;
}

/**
 * The full sequence from n down to 1 (n and 1 included). Throws RangeError if a term would overflow the
 * safe integer range.
 *
 * Time Complexity: O(length of the sequence)
 * Space Complexity: O(length of the sequence)
 *
 * @param {number} n starting value
 * @returns {number[]} the sequence
 * @throws {RangeError} if n is below 1 (or not an integer)
 */
function collatzSequence(n) {
  if (!Number.isSafeInteger(n) || n < 1) {
    throw new RangeError("n must be a positive integer");
  }
  const sequence = [n];
  while (n !== 1) {
    n = next(n);
    sequence.push(n);
  }
  return sequence;
}

/**
 * Number of terms (n and 1 included, so steps + 1) of the Collatz sequence of every n in 1..limit, as an
 * array indexed by n (index 0 is unused and left at 0).
 *
 * Memoisation: a sequence started at n needs no further work once it drops below n, because the length
 * for that smaller value is already stored. Only the part above n is walked, then the stored length is added;
 * the walk is recorded and unwound so every visited value below the limit is cached too.
 *
 * Time Complexity: O(limit * small constant)
 * Space Complexity: O(limit)
 *
 * @param {number} limit largest start value
 * @returns {Int32Array} lengths indexed by n
 */
function collatzLengths(limit) {
  if (!Number.isSafeInteger(limit) || limit < 0) {
    throw new RangeError("limit must not be negative");
  }
  const lengths = new Int32Array(limit + 1);
  if (limit >= 1) {
    lengths[1] = 1;
  }
  const path = [];
  for (let start = 2; start <= limit; start++) {
    let size = 0;
    let n = start;
    while (n > limit || lengths[n] === 0) {
      path[size++] = n;
      n = next(n);
    }
    const known = lengths[n];
    for (let offset = 1; offset <= size; offset++) {
      const value = path[size - offset];
      if (value <= limit) {
        lengths[value] = known + offset;
      }
    }
  }
  return lengths;
}

/**
 * The start and term count with the most terms among 1..limit; the smallest start wins a tie.
 *
 * @param {number} limit largest start value (at least 1)
 * @returns {{start: number, terms: number}}
 */
function longestCollatzStart(limit) {
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new RangeError("limit must be at least 1");
  }
  const lengths = collatzLengths(limit);
  let best = 1;
  for (let n = 2; n <= limit; n++) {
    if (lengths[n] > lengths[best]) {
      best = n;
    }
  }
  return { start: best, terms: lengths[best] };
}

/**
 * Checks that every n in 1..limit reaches 1. A sequence that reached 1 ended, so a finished memoised table
 * is the proof; a hypothetical infinite loop would simply never return. Returns true when done. This can
 * only ever confirm the conjecture for a finite range, never prove it.
 *
 * @param {number} limit largest start value
 * @returns {boolean}
 */
function testConjecture(limit) {
  const lengths = collatzLengths(limit);
  for (let n = 1; n <= limit; n++) {
    if (lengths[n] <= 0) {
      return false;
    }
  }
  return true;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** True when fn() throws an instance of ErrorClass (any other outcome is false). */
function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function toStr(a) {
  return `[${a.join(", ")}]`;
}

function arraysEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function runTests() {
  const result = collatzSequence(6);
  check(1, arraysEqual(result, [6, 3, 10, 5, 16, 8, 4, 2, 1]), `sequence of 6 | Got: ${toStr(result)}`);
  check(2, arraysEqual(collatzSequence(1), [1]), "sequence of 1 is just [1]");

  const length27 = collatzSequence(27).length;
  check(3, length27 === 112, `27 takes 111 steps, 112 terms | Expected: 112, Got: ${length27}`);

  const lengths = collatzLengths(100000);
  const bad = [];
  for (let n = 1; n <= 100000; n += 7) {
    if (lengths[n] !== collatzSequence(n).length) {
      bad.push(n);
    }
  }
  check(4, bad.length === 0, "memoised lengths match direct walks for every 7th n up to 100000 | Bad: "
    + toStr(bad.slice(0, 3)));

  check(5, testConjecture(100000), "every n up to 100000 reaches 1");

  const small = longestCollatzStart(30);
  let expectedStart = 1;
  let expectedTerms = 1;
  for (let n = 1; n <= 30; n++) {
    const terms = collatzSequence(n).length;
    if (terms > expectedTerms) {
      expectedStart = n;
      expectedTerms = terms;
    }
  }
  check(6, small.start === expectedStart && small.terms === expectedTerms && small.start === 27 && small.terms === 112,
    `longest start up to 30 is 27 | Got: Longest[start=${small.start}, terms=${small.terms}]`);

  const big = longestCollatzStart(1000000);
  const direct = collatzSequence(big.start).length;
  check(7, big.terms === direct, `bonus, n <= 1,000,000: start ${big.start} has ${big.terms}`
    + ` terms (${big.terms - 1} steps), confirmed by a direct walk | Got: ${direct}`);

  // No other start in a sample beats it; the memo table covers all of them in test 7.
  const all = collatzLengths(1000000);
  let max = 0;
  let allReach = true;
  for (let n = 1; n <= 1000000; n++) {
    max = Math.max(max, all[n]);
    allReach = allReach && all[n] > 0;
  }
  check(8, max === big.terms && allReach, "no start up to 1,000,000 is longer and all reach 1");

  check(9, throwsError(() => collatzSequence(0), RangeError), "zero raises RangeError (it would loop forever)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
