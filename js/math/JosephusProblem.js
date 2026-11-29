/*
 * This problem was asked by Bloomberg.
 *
 * There are N prisoners standing in a circle, waiting to be executed. The
 * executions are carried out starting with the kth person, and removing
 * every successive kth person going clockwise until there is no one left.
 *
 * Given N and k, write an algorithm to determine where a prisoner should
 * stand in order to be the last survivor.
 *
 * For example, if N = 5 and k = 2, the order of executions would be
 * [2, 4, 1, 5, 3], so you should return 3.
 *
 * Bonus: Find an O(log N) solution if k = 2
 */

"use strict";

/**
 * The Josephus recurrence. With one prisoner the survivor is position 0 (counting from 0). After the first
 * execution of a circle of m, the count restarts k places further round with m - 1 people, so the survivor
 * of m, in the numbering of the larger circle, is (survivor of m - 1 + k) mod m. Build up from m = 1 to n,
 * then add 1 for the prompt's 1-based positions. (k is reduced mod m first so the sum cannot overflow.)
 *
 * Throws RangeError if n or k is below 1.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function lastSurvivor(n, k) {
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(k) || n < 1 || k < 1) {
    throw new RangeError("n and k must be at least 1");
  }

  let survivor = 0;
  for (let people = 2; people <= n; people++) {
    survivor = (survivor + (k % people)) % people;
  }
  return survivor + 1;
}

/**
 * Bonus: for k = 2 the answer has a closed form. Write n = 2^m + L with 2^m the highest power of two not
 * above n and 0 <= L < 2^m; the survivor is 2L + 1. Equivalently, rotate the binary digits of n left by one
 * place, moving the leading 1 to the end. (After the first L executions only 2^m people remain, and in such
 * a circle the person who started the counting always survives; that person is at position 2L + 1.)
 *
 * Accepts a Number or a BigInt (needed beyond 2^53, like Java's long) and returns the same type.
 * Throws RangeError if n is below 1 (or a Number result would not be a safe integer).
 *
 * Time Complexity: O(log n)
 * Space Complexity: O(1)
 */
function lastSurvivorK2(n) {
  const isBig = typeof n === "bigint";
  if (!isBig && !Number.isSafeInteger(n)) {
    throw new RangeError("n must be a safe integer or a BigInt");
  }
  const value = BigInt(n);
  if (value < 1n) {
    throw new RangeError("n must be at least 1");
  }
  const highestPower = 1n << BigInt(value.toString(2).length - 1);
  const result = 2n * (value - highestPower) + 1n;
  if (isBig) {
    return result;
  }
  const asNumber = Number(result);
  if (!Number.isSafeInteger(asNumber)) {
    throw new RangeError("result is not a safe integer; pass a BigInt");
  }
  return asNumber;
}

/** Independent oracle: literally simulate the circle and record who is executed, in order. */
function executionOrder(n, k) {
  const people = [];
  for (let i = 1; i <= n; i++) {
    people.push(i);
  }
  const order = [];
  let index = 0;
  while (people.length > 0) {
    index = (index + k - 1) % people.length;
    order.push(people.splice(index, 1)[0]);
  }
  return order;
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

function arraysEqual(x, y) {
  return x.length === y.length && x.every((v, i) => v === y[i]);
}

function runTests() {
  const order = executionOrder(5, 2);
  check(1, arraysEqual(order, [2, 4, 1, 5, 3]),
    `simulated order for N=5, k=2 matches the prompt | Got: [${order.join(", ")}]`);

  const result = lastSurvivor(5, 2);
  check(2, result === 3, `prompt example | Expected: 3, Got: ${result}`);

  const testCases = [[1, 1, 1], [1, 7, 1], [2, 2, 1], [3, 2, 3], [7, 3, 4], [10, 2, 5], [41, 3, 31], [6, 1, 6]];
  let number = 2;
  for (const testCase of testCases) {
    number++;
    const got = lastSurvivor(testCase[0], testCase[1]);
    check(number, got === testCase[2], `N=${testCase[0]}, k=${testCase[1]} | Expected: ${testCase[2]}, Got: ${got}`);
  }

  number++;
  const bad = [];
  for (let n = 1; n < 40; n++) {
    for (let k = 1; k < 12; k++) {
      const simulated = executionOrder(n, k);
      if (lastSurvivor(n, k) !== simulated[simulated.length - 1]) {
        bad.push(`(${n}, ${k})`);
      }
    }
  }
  check(number, bad.length === 0, `every N in 1..39, k in 1..11 matches the last name in the simulation | Bad: [${bad.slice(0, 3).join(", ")}]`);

  number++;
  const badK2 = [];
  for (let n = 1; n < 2000; n++) {
    if (lastSurvivorK2(n) !== lastSurvivor(n, 2)) {
      badK2.push(n);
    }
  }
  check(number, badK2.length === 0, `O(log N) formula for k=2 equals the linear recurrence for N in 1..1999 | Bad: [${badK2.slice(0, 3).join(", ")}]`);

  number++;
  const big = 1000000000000000000n; // exceeds 2^53, so BigInt
  const bigResult = lastSurvivorK2(big);
  const highest = 1n << BigInt(big.toString(2).length - 1);
  check(number, bigResult === 2n * (big - highest) + 1n && 1n <= bigResult && bigResult <= big,
    `N = 10^18 is instant with the closed form | Got: ${bigResult}`);

  const invalid = [[0, 2], [5, 0]];
  for (const args2 of invalid) {
    number++;
    check(number, throwsError(() => lastSurvivor(args2[0], args2[1]), RangeError),
      `N=${args2[0]}, k=${args2[1]} raises IllegalArgumentException (RangeError)`);
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
