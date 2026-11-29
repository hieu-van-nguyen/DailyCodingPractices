/*
 * This problem was asked by Netflix.
 *
 * Given an array of integers, determine whether it contains a Pythagorean
 * triplet.
 *
 * Recall that a Pythogorean triplet (a, b, c) is defined by the equation a2+
 * b2= c2
 */

"use strict";

/**
 * Pythagorean triplets are made of POSITIVE integers, so zeros and negative numbers are ignored (otherwise
 * 0, 5, 5 or -3, 4, 5 would "qualify" through a degenerate or sign-flipped reading). Three elements at three
 * different positions are needed; equal values at different positions are fine.
 *
 * Square the positive values and sort them. For each candidate c^2 from the largest down, look for two
 * smaller squares adding up to it with the classic two-pointer sweep (move the low pointer up when the sum is
 * too small, the high pointer down when it is too large). Squares are exact integers (held in BigInts, as Java
 * held them in longs: a positive int squared is below 2^62, beyond Number's 2^53 exact range), so there is no
 * rounding.
 *
 * Returns a triplet [a, b, c] of the original values with a <= b < c, or null if there is none.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n)
 */
function findPythagoreanTriplet(numbers) {
  const values = numbers.filter((v) => v > 0).sort((a, b) => a - b);
  for (let c = values.length - 1; c > 1; c--) {
    const target = square(values[c]);
    let low = 0;
    let high = c - 1;
    while (low < high) {
      const total = square(values[low]) + square(values[high]);
      if (total === target) {
        return [Math.min(values[low], values[high]), Math.max(values[low], values[high]), values[c]];
      }
      if (total < target) {
        low++;
      } else {
        high--;
      }
    }
  }
  return null;
}

/** The yes/no answer the prompt asks for. */
function hasPythagoreanTriplet(numbers) {
  return findPythagoreanTriplet(numbers) !== null;
}

/** Independent oracle: test every choice of three positions. */
function hasPythagoreanTripletBruteForce(numbers) {
  const n = numbers.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        const trio = [numbers[i], numbers[j], numbers[k]];
        if (trio[0] > 0 && trio[1] > 0 && trio[2] > 0) {
          trio.sort((a, b) => a - b);
          if (square(trio[0]) + square(trio[1]) === square(trio[2])) {
            return true;
          }
        }
      }
    }
  }
  return false;
}

function square(value) {
  return BigInt(value) * BigInt(value);
}

// --- Test Suite ---

// Seeded PRNG (mulberry32); Java's Random stream cannot be reproduced exactly.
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

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function arraysEqual(a, b) {
  return a !== null && b !== null && a.length === b.length && a.every((v, i) => v === b[i]);
}

function toStr(a) {
  return `[${a.join(", ")}]`;
}

function show(triplet) {
  return triplet === null ? "None" : toStr(triplet);
}

function count(array, value) {
  let count = 0;
  for (const v of array) {
    if (v === value) {
      count++;
    }
  }
  return count;
}

function runTests() {
  let result = findPythagoreanTriplet([3, 1, 4, 6, 5]);
  check(1, arraysEqual(result, [3, 4, 5]), `3, 4, 5 hidden in the array | Expected: [3, 4, 5], Got: ${show(result)}`);

  result = findPythagoreanTriplet([10, 4, 6, 12, 5]);
  check(2, result === null, `no triplet | Expected: None, Got: ${show(result)}`);

  result = findPythagoreanTriplet([13, 5, 12, 100]);
  check(3, arraysEqual(result, [5, 12, 13]), `5, 12, 13 | Got: ${show(result)}`);

  check(4, findPythagoreanTriplet([]) === null && findPythagoreanTriplet([3, 4]) === null, "fewer than three numbers");
  check(
    5,
    !hasPythagoreanTriplet([-3, -4, -5]) && !hasPythagoreanTriplet([-3, 4, 5]),
    "negative numbers are ignored (triplets are positive)"
  );
  check(
    6,
    !hasPythagoreanTriplet([0, 5, 5]) && !hasPythagoreanTriplet([0, 0, 0]),
    "zeros do not make degenerate triplets"
  );
  check(
    7,
    !hasPythagoreanTriplet([5, 5, 7]) && !hasPythagoreanTriplet([1, 1, 1]),
    "no triple from repeated values alone"
  );

  result = findPythagoreanTriplet([6, 8, 10, 6, 8, 10]);
  check(8, arraysEqual(result, [6, 8, 10]), `duplicated values are fine | Got: ${show(result)}`);

  result = findPythagoreanTriplet([20, 99, 101, 1000]);
  check(9, arraysEqual(result, [20, 99, 101]), `larger values (20, 99, 101) | Got: ${show(result)}`);

  const rng = new Random(105);
  const bad = [];
  let withTriplet = 0;
  let without = 0;
  for (let round = 0; round < 5000; round++) {
    const numbers = new Array(rng.nextInt(11));
    for (let i = 0; i < numbers.length; i++) {
      numbers[i] = rng.nextInt(19) - 2;
    }
    const found = findPythagoreanTriplet(numbers);
    const expected = hasPythagoreanTripletBruteForce(numbers);
    if (expected) {
      withTriplet++;
    } else {
      without++;
    }
    let valid = found === null;
    if (!valid) {
      valid = square(found[0]) + square(found[1]) === square(found[2]) && Math.min(...found) > 0;
      for (const v of found) {
        valid = valid && count(numbers, v) >= count(found, v);
      }
    }
    if ((found !== null) !== expected || !valid) {
      bad.push(`${toStr(numbers)} -> ${show(found)}`);
    }
  }
  const ok = bad.length === 0 && withTriplet > 100 && without > 100;
  check(
    10,
    ok,
    `5000 seeded random arrays match the three-loop oracle, and any triple returned really is one taken from the input (${withTriplet} with, ${without} without) | Bad: ${toStr(bad.slice(0, Math.min(2, bad.length)))}`
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
