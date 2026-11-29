/*
 * This problem was asked by Google.
 *
 * The game of Nim is played as follows. Starting with three heaps, each
 * containing a variable number of items, two players take turns removing one
 * or more items from a single pile. The player who eventually is forced to
 * take the last stone loses. For example, if the initial heap sizes are 3, 4,
 * and 5, a game could be played as shown below:
 *
 *   A  |  B  |  C
 * -----------------
 *   3  |  4  |  5
 *   3  |  1  |  3
 *   3  |  1  |  3
 *   0  |  1  |  3
 *   0  |  1  |  0
 *   0  |  0  |  0
 *
 * In other words, to start, the first player takes three items from pile B.
 * The second player responds by removing two stones from pile C. The game
 * continues in this way until player one takes last stone and loses.
 *
 * Given a list of non-zero starting values [a, b, c], and assuming optimal
 * play, determine whether the first player has a forced win.
 */

"use strict";

/**
 * This is the MISERE form of Nim (taking the last stone loses), whose solution is the classic Bouton /
 * Sprague-Grundy result with one exception:
 * - if some heap has two or more stones, play exactly as in normal Nim: the player to move wins iff the
 *   XOR of the heap sizes is non-zero (move to a position with XOR 0 and, at the end, leave an odd number of
 *   single-stone heaps);
 * - if every heap has at most one stone, the players are forced to alternate taking single stones, so the
 *   player to move wins iff the number of one-stone heaps is EVEN (the opponent is then the one left with the
 *   last stone).
 *
 * An all-empty position counts as a win for the player to move, because the previous player just took the
 * last stone and lost. Works for any number of heaps, not only three; empty heaps are allowed. A negative
 * (or non-integer) heap size throws RangeError.
 *
 * Time Complexity: O(number of heaps)
 * Space Complexity: O(1)
 */
function firstPlayerWins(heaps) {
  for (const h of heaps) {
    if (!Number.isInteger(h) || h < 0) {
      throw new RangeError("heap sizes must be non-negative integers");
    }
  }
  let allAtMostOne = true;
  let sum = 0;
  for (const h of heaps) {
    if (h > 1) allAtMostOne = false;
    sum += h;
  }
  if (allAtMostOne) {
    return sum % 2 === 0;
  }
  let xor = 0;
  for (const h of heaps) {
    xor ^= h;
  }
  return xor !== 0;
}

/** Independent oracle: exhaustive minimax over every position (memoised, order of heaps ignored). */
function firstPlayerWinsBySearch(heaps) {
  return wins(sortedKey(heaps), new Map());
}

function sortedKey(heaps) {
  return heaps.slice().sort((a, b) => a - b);
}

function wins(state, memo) {
  const memoKey = state.join(",");
  const cached = memo.get(memoKey);
  if (cached !== undefined) {
    return cached;
  }
  let result;
  let total = 0;
  for (const h of state) total += h;
  if (total === 0) {
    result = true; // the opponent just took the last stone
  } else {
    result = false;
    outer:
    for (let i = 0; i < state.length; i++) {
      const size = state[i];
      for (let take = 1; take <= size; take++) {
        const after = state.slice();
        after[i] = size - take;
        if (!wins(sortedKey(after), memo)) {
          result = true;
          break outer;
        }
      }
    }
  }
  memo.set(memoKey, result);
  return result;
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

/** Calls `visit` for every heap vector of the given length with entries in [0, maxSize]. */
function forEachPosition(length, maxSize, visit) {
  const heaps = new Array(length).fill(0);
  while (true) {
    visit(heaps.slice());
    let i = length - 1;
    while (i >= 0 && heaps[i] === maxSize) {
      heaps[i] = 0;
      i--;
    }
    if (i < 0) return;
    heaps[i]++;
  }
}

function arr(heaps) {
  return "[" + heaps.join(", ") + "]";
}

function runTests() {
  const first = firstPlayerWins([3, 4, 5]);
  check(1, first, `the prompt's heaps: XOR is 2, so the first player can win | Expected: true, Got: ${first}`);

  const testCases = [
    [[1], false],               // forced to take the only (last) stone
    [[2], true],                // take one, leaving the opponent the last stone
    [[1, 1], true],             // take one; the opponent must take the last
    [[1, 1, 1], false],
    [[2, 2], false],            // XOR 0
    [[1, 2], true],
    [[1, 1, 2], true],          // XOR is 2 (non-zero): win by taking the whole big heap, leaving 1, 1
    [[3, 3], false],
    [[1, 2, 3], false],
    [[4, 5, 6], true],
    [[7], true],
    [[2, 1, 1], true],
  ];
  let number = 1;
  for (const [heaps, expected] of testCases) {
    number++;
    const result = firstPlayerWins(heaps);
    const oracle = firstPlayerWinsBySearch(heaps);
    check(number, result === expected && oracle === expected, `heaps=${arr(heaps)}`
      + ` | Expected: ${expected}, Got: ${result}, search says: ${oracle}`);
  }

  number++;
  const bad = [];
  for (let count = 1; count < 5; count++) {
    forEachPosition(count, 4, (heaps) => {
      if (firstPlayerWins(heaps) !== firstPlayerWinsBySearch(heaps)) bad.push(arr(heaps));
    });
  }
  check(number, bad.length === 0, "every position of 1-4 heaps of size 0-4 (the formula equals full minimax) | Bad: ["
    + bad.slice(0, 3).join(", ") + "]");

  number++;
  const bad7 = [];
  forEachPosition(7, 2, (heaps) => {
    if (firstPlayerWins(heaps) !== firstPlayerWinsBySearch(heaps)) bad7.push(arr(heaps));
  });
  check(number, bad7.length === 0, "every position of 7 heaps of size 0-2, where the single-stone rule matters most"
    + ` | Bad: [${bad7.slice(0, 3).join(", ")}]`);

  number++;
  const badOrder = [];
  for (const h of [[3, 4, 5], [1, 2, 3], [5, 5, 1], [0, 0, 6]]) {
    const reversed = h.slice().reverse();
    if (firstPlayerWins(h) !== firstPlayerWins(reversed)) badOrder.push(arr(h));
  }
  check(number, badOrder.length === 0, `the order of the heaps does not matter | Bad: [${badOrder.join(", ")}]`);

  // Python checks that negative, fractional and non-numeric sizes raise ValueError; the Java version only checks
  // negative sizes (int[] rules out the rest). Here negative sizes (incl. Integer.MIN_VALUE) are checked.
  number++;
  const errors = [];
  for (const heaps of [[-1, 2], [2, -1], [-2147483648]]) {
    if (!throwsError(() => firstPlayerWins(heaps), RangeError)) errors.push(arr(heaps));
  }
  check(number, errors.length === 0, `negative sizes raise RangeError | Accepted: [${errors.join(", ")}]`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
