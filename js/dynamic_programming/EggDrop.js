/*
 * This problem was asked by Goldman Sachs.
 *
 * You are given N identical eggs and access to a building with k floors.
 * Your task is to find the lowest floor that will cause an egg to break, if
 * dropped from that floor. Once an egg breaks, it cannot be dropped again.
 * If an egg breaks when dropped from the xth floor, you can assume it will
 * also break when dropped from any floor greater than x.
 *
 * Write an algorithm that finds the minimum number of trial drops it will
 * take, in the worst case, to identify this floor.
 *
 * For example, if N = 1 and k = 5, we will need to try dropping the egg at
 * every floor, beginning with the first, until we reach the fifth floor, so
 * our solution will be 5.
 */

"use strict";

/**
 * Turn the question around: with m drops and e eggs, how many floors can be resolved? Let f(m, e) be that
 * number. Drop an egg from some floor: if it breaks, the floors below are still to be settled with m - 1
 * drops and e - 1 eggs; if it survives, the floors above with m - 1 drops and e eggs; and the floor dropped
 * from is settled by this very drop:
 *
 *     f(m, e) = f(m - 1, e - 1) + f(m - 1, e) + 1
 *
 * The answer is the smallest m with f(m, eggs) >= floors. The count grows quickly, so m stays small: at most
 * `floors`, and about log2(floors) for plenty of eggs. Only one row of f is kept, updated for
 * increasing m. (Having more eggs than floors never helps, so the row length is capped at `floors`;
 * this only avoids allocating a huge array for absurd egg counts.)
 *
 * Returns 0 for 0 floors. Throws RangeError if eggs < 1 or floors < 0.
 *
 * Time Complexity: O(eggs * m) where m is the answer (m <= floors)
 * Space Complexity: O(eggs)
 */
function minTrials(eggs, floors) {
  if (eggs < 1 || floors < 0) {
    throw new RangeError("need at least one egg and a non-negative number of floors");
  }

  const usable = Math.max(1, Math.min(eggs, floors));
  const covered = new Array(usable + 1).fill(0); // covered[e] = floors resolvable with the current m drops and e eggs
  let drops = 0;
  while (covered[usable] < floors) {
    drops++;
    for (let e = usable; e > 0; e--) {
      covered[e] = covered[e - 1] + covered[e] + 1;
    }
  }
  return drops;
}

/**
 * Independent oracle: the textbook O(eggs * floors^2) DP, choosing the floor to drop from and taking the
 * worse of (egg breaks, egg survives).
 */
function minTrialsClassic(eggs, floors) {
  const table = Array.from({ length: eggs + 1 }, () => new Array(floors + 1).fill(0));
  for (let f = 1; f <= floors; f++) {
    table[1][f] = f;
  }
  for (let e = 2; e <= eggs; e++) {
    for (let f = 1; f <= floors; f++) {
      let best = Number.MAX_SAFE_INTEGER;
      for (let x = 1; x <= f; x++) {
        best = Math.min(best, Math.max(table[e - 1][x - 1], table[e][f - x]));
      }
      table[e][f] = 1 + best;
    }
  }
  return eggs >= 1 ? table[eggs][floors] : 0;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Returns true if fn throws an instance of ErrorClass. */
function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function runTests() {
  const cases = [
    [1, 5, 5], // prompt example: linear search
    [1, 1, 1],
    [1, 100, 100],
    [2, 36, 8], // 1 + 2 + ... + 8 = 36
    [2, 100, 14], // the well-known answer
    [3, 14, 4],
    [2, 1, 1],
    [5, 0, 0],
    [10, 100, 7], // enough eggs for plain binary search: ceil(log2(101)) = 7
    [100, 1000, 10], // still binary search: ceil(log2(1001)) = 10
  ];

  let number = 0;
  for (const c of cases) {
    number++;
    const result = minTrials(c[0], c[1]);
    check(number, result === c[2], `eggs=${c[0]}, floors=${c[1]} | Expected: ${c[2]}, Got: ${result}`);
  }

  number++;
  let bad = "";
  for (let e = 1; e <= 5; e++) {
    for (let f = 0; f <= 30; f++) {
      if (minTrials(e, f) !== minTrialsClassic(e, f)) {
        bad += `(${e}, ${f}) `;
      }
    }
  }
  check(number, bad.length === 0, `eggs 1..5, floors 0..30 match the O(N k^2) textbook DP | Bad: ${bad}`);

  number++;
  const result = minTrials(2, 1000000000);
  const ok = (result * (result + 1)) / 2 >= 1000000000 && 1000000000 > ((result - 1) * result) / 2;
  check(number, ok, `two eggs, a billion floors: smallest m with m(m+1)/2 >= k | Got: ${result}`);

  const invalid = [
    [0, 5],
    [2, -1],
  ];
  for (const c of invalid) {
    number++;
    const raised = throwsError(() => minTrials(c[0], c[1]), RangeError);
    check(
      number,
      raised,
      raised
        ? `eggs=${c[0]}, floors=${c[1]} raises RangeError`
        : `eggs=${c[0]}, floors=${c[1]} | Expected: RangeError`
    );
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
