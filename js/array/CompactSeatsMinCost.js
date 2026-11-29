/*
 * This problem was asked by Walmart Labs.
 *
 * There are M people sitting in a row of N seats, where M < N. Your task is
 * to redistribute people such that there are no gaps between any of them,
 * while keeping overall movement to a minimum.
 *
 * For example, suppose you are faced with an input of [0, 1, 1, 0, 1, 0, 0, 0,
 * 1], where 0 represents an empty seat and 1 represents a person. In this
 * case, one solution would be to place the person on the right in the fourth
 * seat. We can consider the cost of a solution to be the sum of the absolute
 * distance each person must move, so that the cost here would be five.
 *
 * Given an input such as the one above, return the lowest possible cost of
 * moving people to remove all gaps.
 */

"use strict";

/**
 * Returns the lowest total distance people must move so that nobody has a gap between them.
 *
 * The people end up in one block of M adjacent seats starting at some seat s. Moving people past each
 * other never helps (swapping two people who cross can only shorten the total distance), so the i-th
 * person from the left (at seat p_i) goes to seat s + i, costing |p_i - (s + i)| = |(p_i - i) - s|. Let
 * q_i = p_i - i. The total cost is sum |q_i - s|, which is smallest when s is the MEDIAN of the q_i (the
 * classic "meeting point" result). The median of the q_i always lies between the smallest and largest q,
 * which keeps the block inside the row.
 *
 * `seats` holds 0s and 1s (RangeError otherwise). With nobody seated the cost is 0.
 *
 * Time Complexity: O(N)
 * Space Complexity: O(M)
 */
function minMoveCost(seats) {
  const shifted = shiftedPositions(seats);
  if (shifted.length === 0) {
    return 0;
  }
  const median = shifted[Math.trunc(shifted.length / 2)]; // the q_i are already sorted
  let cost = 0;
  for (const q of shifted) {
    cost += Math.abs(q - median);
  }
  return cost;
}

/**
 * One optimal result: the row with everybody moved into a gap-free block at the best starting seat.
 */
function compactedArrangement(seats) {
  const shifted = shiftedPositions(seats);
  if (shifted.length === 0) {
    return seats.slice();
  }
  const start = shifted[Math.trunc(shifted.length / 2)];
  const arrangement = new Array(seats.length).fill(0);
  for (let index = 0; index < shifted.length; index++) {
    arrangement[start + index] = 1;
  }
  return arrangement;
}

/** The values q_i = p_i - i for the i-th person (in seat order) at seat p_i; validates the row. */
function shiftedPositions(seats) {
  let people = 0;
  for (const seat of seats) {
    if (seat !== 0 && seat !== 1) {
      throw new RangeError("seats must be 0 or 1");
    }
    people += seat;
  }
  const shifted = new Array(people).fill(0);
  let index = 0;
  for (let position = 0; position < seats.length; position++) {
    if (seats[position] === 1) {
      shifted[index] = position - index;
      index++;
    }
  }
  return shifted;
}

/**
 * Independent oracle for small rows: try EVERY block position and EVERY way of sending the people to the
 * block's seats (all permutations, so no assumption about people not crossing), and take the cheapest.
 */
function minMoveCostByAssignment(seats) {
  let m = 0;
  for (const seat of seats) {
    m += seat;
  }
  const n = seats.length;
  if (m === 0) {
    return 0;
  }
  const people = [];
  for (let i = 0; i < n; i++) {
    if (seats[i] === 1) {
      people.push(i);
    }
  }
  let best = Infinity;
  for (let start = 0; start <= n - m; start++) {
    best = Math.min(best, cheapestAssignment(people, start, 0, new Array(m).fill(false)));
  }
  return best;
}

/** Cheapest way to send people[index..] to the still-unused slots of the block that starts at `start`. */
function cheapestAssignment(people, start, index, used) {
  if (index === people.length) {
    return 0;
  }
  let best = Infinity;
  for (let slot = 0; slot < people.length; slot++) {
    if (!used[slot]) {
      used[slot] = true;
      const rest = cheapestAssignment(people, start, index + 1, used);
      used[slot] = false;
      best = Math.min(best, Math.abs(people[index] - (start + slot)) + rest);
    }
  }
  return best;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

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
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function fmt(array) {
  return "[" + array.join(", ") + "]";
}

function occupied(row) {
  const spots = [];
  for (let i = 0; i < row.length; i++) {
    if (row[i] === 1) spots.push(i);
  }
  return spots;
}

function gapFree(spots) {
  return spots.length === 0 || spots[spots.length - 1] - spots[0] === spots.length - 1;
}

function totalMovement(people, spots) {
  let moved = 0;
  for (let i = 0; i < Math.min(people.length, spots.length); i++) {
    moved += Math.abs(people[i] - spots[i]);
  }
  return moved;
}

function runTests() {
  const seats = [0, 1, 1, 0, 1, 0, 0, 0, 1];
  const result = minMoveCost(seats);
  check(1, result === 5, `prompt example | Expected: 5, Got: ${result}`);

  const arrangement = compactedArrangement(seats);
  const positions = occupied(arrangement);
  const moved = totalMovement(occupied(seats), positions);
  check(
    2,
    gapFree(positions) && positions.length === 4 && moved === 5,
    `the arrangement returned is gap-free, has everyone, and costs 5 | Got: ${fmt(arrangement)}`,
  );

  const rows = [
    [], [0, 0, 0], [1, 0, 0], [1, 1, 1, 0], // already together
    [0, 1, 1, 0], [1, 0, 1], [1, 0, 0, 1], [1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 0, 1], [1, 0, 0, 1, 0, 0, 1],
  ];
  const expectedCosts = [0, 0, 0, 0, 0, 1, 2, 4, 4, 4];
  let testNumber = 2;
  for (let i = 0; i < rows.length; i++) {
    testNumber++;
    const got = minMoveCost(rows[i]);
    const oracle = minMoveCostByAssignment(rows[i]);
    check(
      testNumber,
      got === expectedCosts[i] && expectedCosts[i] === oracle,
      `seats=${fmt(rows[i])} | Expected: ${expectedCosts[i]}, Got: ${got}, exhaustive: ${oracle}`,
    );
  }

  testNumber++;
  const rng = new Random(124);
  let bad = 0;
  let firstBad = "[]";
  for (let round = 0; round < 800; round++) {
    const row = new Array(rng.nextInt(10)).fill(0);
    for (let i = 0; i < row.length; i++) {
      row[i] = rng.nextInt(2);
    }
    const cost = minMoveCost(row);
    const people = occupied(row);
    const spots = occupied(compactedArrangement(row));
    if (
      cost !== minMoveCostByAssignment(row) ||
      spots.length !== people.length ||
      !gapFree(spots) ||
      totalMovement(people, spots) !== cost
    ) {
      if (bad === 0) {
        firstBad = fmt(row);
      }
      bad++;
    }
  }
  check(
    testNumber,
    bad === 0,
    `800 seeded random rows match trying every block and every assignment, and the arrangement achieves that cost | Bad: ${bad === 0 ? "[]" : firstBad}`,
  );

  testNumber++;
  check(
    testNumber,
    throwsError(() => minMoveCost([1, 2, 0]), RangeError),
    "values other than 0 and 1 raise RangeError",
  );

  testNumber++;
  const big = new Array(100000).fill(0);
  for (let i = 0; i < big.length; i += 2) {
    big[i] = 1;
  }
  let expectedBig = 0; // the q_i are 0, 1, 2, ..., 49999 here
  for (let q = 0; q < 50000; q++) {
    expectedBig += Math.abs(q - 25000);
  }
  const bigCost = minMoveCost(big);
  check(testNumber, bigCost === expectedBig, `100000 seats are handled in linear time (cost ${bigCost})`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
