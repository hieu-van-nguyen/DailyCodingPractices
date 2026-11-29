/*
 * This problem was asked by Flipkart.
 *
 * Starting from 0 on a number line, you would like to make a series of jumps that lead to the integer N.
 *
 * On the ith jump, you may move exactly i places to the left or right.
 *
 * Find a path with the fewest number of jumps required to get from 0 to N.
 */

"use strict";

/**
 * Returns the signed jumps, e.g. [+1, +2, -3, +4] (jump i has size i and a direction), of a shortest path
 * from 0 to n.
 *
 * 1. Reaching the distance |n| in k jumps, all to the right, covers 1 + 2 + ... + k = k(k+1)/2. Flipping
 *    the direction of jump j changes the total by 2j, so with k jumps the reachable totals are exactly the
 *    values k(k+1)/2 - 2 * (a subset sum of 1..k), which means: at least |n|, and with the same parity as |n|.
 * 2. So take the smallest k with k(k+1)/2 >= |n| and (k(k+1)/2 - |n|) even. This needs at most two more
 *    jumps than the first k that reaches |n|, and no smaller k can work (fewer jumps cannot reach |n| at all,
 *    and a k with the wrong parity cannot hit it exactly).
 * 3. The excess d = (k(k+1)/2 - |n|) / 2 must be formed as a subset of 1..k to flip: go from k down, taking
 *    j whenever j <= what is still needed. For consecutive integers this greedy always lands exactly on d
 *    (every value from 0 to the full sum is a subset sum).
 *
 * A negative n is the mirror image (all directions reversed); n = 0 needs no jumps. A non-safe-integer n
 * (including the Java long minimum -2^63) is rejected with RangeError (the Java version rejects Long.MIN_VALUE
 * because its absolute value does not fit in a long; in JS every Number beyond 2^53 is unreliable). The returned
 * path has about sqrt(2|n|) entries, so |n| must be small enough for that array to fit in memory.
 *
 * Time Complexity: O(sqrt(|n|))
 * Space Complexity: O(sqrt(|n|)) for the path
 */
function minJumpPath(n) {
  if (!Number.isSafeInteger(n)) {
    throw new RangeError("n must be an integer with a representable absolute value");
  }
  const target = Math.abs(n);
  let k = 0;
  let total = 0;
  while (total < target || (total - target) % 2 !== 0) {
    k++;
    total += k;
  }
  let flip = (total - target) / 2;
  const jumps = new Array(k).fill(0); // jumps[i] is jump number i + 1
  for (let size = k; size >= 1; size--) {
    if (size <= flip) {
      flip -= size;
      jumps[size - 1] = -size;
    } else {
      jumps[size - 1] = size;
    }
  }
  if (n < 0) {
    for (let i = 0; i < k; i++) {
      jumps[i] = -jumps[i];
    }
  }
  return jumps;
}

/** Independent oracle: breadth-first over the set of reachable positions after 1, 2, 3, ... jumps. */
function minJumpCountByBfs(n) {
  let positions = new Set([0]);
  let jumps = 0;
  while (!positions.has(n)) {
    jumps++;
    const next = new Set();
    for (const p of positions) {
      next.add(p + jumps);
      next.add(p - jumps);
    }
    positions = next;
  }
  return jumps;
}

function isValidPath(path, n) {
  let sum = 0;
  for (let i = 0; i < path.length; i++) {
    if (Math.abs(path[i]) !== i + 1) return false;
    sum += path[i];
  }
  return sum === n;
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

function runTests() {
  const testCases = [[0, 0], [1, 1], [2, 3], [3, 2], [4, 3], [5, 5], [6, 3], [7, 5], [8, 4], [9, 5], [10, 4],
    [-3, 2], [-7, 5]];
  let number = 0;
  for (const testCase of testCases) {
    number++;
    const n = testCase[0];
    const path = minJumpPath(n);
    const valid = isValidPath(path, n);
    check(number, path.length === testCase[1] && path.length === minJumpCountByBfs(Math.abs(n)) && valid,
      `N=${n} | Expected ${testCase[1]} jumps, Got: [${path.join(", ")}]`);
  }

  number++;
  const bad = [];
  for (let n = -120; n <= 120; n++) {
    const path = minJumpPath(n);
    if (!isValidPath(path, n) || path.length !== minJumpCountByBfs(Math.abs(n))) bad.push(n);
  }
  check(number, bad.length === 0, "every N from -120 to 120: a valid path (jump i has size i, total is N) with the "
    + `fewest jumps found by breadth-first search | Bad: [${bad.slice(0, 5).join(", ")}]`);

  number++;
  const big = 1000000000000 + 7;
  const bigPath = minJumpPath(big);
  check(number, isValidPath(bigPath, big) && bigPath.length < 1500000,
    `N = 10^12 + 7 in O(sqrt N) steps: ${bigPath.length} jumps, valid`);

  // Python checks that non-integers (2.5, "3", None, True) raise ValueError; the Java version checks the one
  // unrepresentable long value (Long.MIN_VALUE). Here the Java minimum (as a Number) and a non-integer are checked.
  number++;
  const raised = throwsError(() => minJumpPath(Number(-(2n ** 63n))), RangeError)
    && throwsError(() => minJumpPath(2.5), RangeError);
  check(number, raised, "Long.MIN_VALUE (absolute value not representable) and non-integers raise RangeError");

  if (failures > 0) process.exitCode = 1;
}

runTests();
