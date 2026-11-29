/*
 * This problem was asked by Mailchimp.
 *
 * You are given an array representing the heights of neighboring buildings on
 * a city street, from east to west. The city assessor would like you to write
 * an algorithm that returns how many of these buildings have a view of the
 * setting sun, in order to properly value the street.
 *
 * For example, given the array [3, 7, 8, 3, 6, 1], you should return 3, since
 * the top floors of the buildings with heights 8, 6, and 1 all have an
 * unobstructed view to the west.
 *
 * Can you do this using just one forward pass through the array?
 */

"use strict";

/**
 * The array runs east to west, so the sun sets beyond the END of the array and a building sees it only if it
 * is strictly taller than every building after it (a building of equal height blocks the view of its top
 * floor).
 *
 * One forward pass with a monotonic stack of the buildings that still have a view so far. A new building
 * blocks every earlier building that is not taller than it, so pop those, then push the new one. The
 * buildings left on the stack at the end are exactly those nothing later blocks, so the answer is the
 * stack's size. The stack is strictly decreasing from bottom to top. (The stack is kept in an array
 * with a size counter.)
 *
 * Time Complexity: O(n); each building is pushed and popped at most once
 * Space Complexity: O(n)
 */
function countSunsetViews(heights) {
  const stack = new Array(heights.length).fill(0);
  let size = 0;
  for (const height of heights) {
    while (size > 0 && stack[size - 1] <= height) {
      size--;
    }
    stack[size++] = height;
  }
  return size;
}

/** Independent oracle: for each building, look at everything to its west. */
function countSunsetViewsByScanning(heights) {
  let count = 0;
  for (let i = 0; i < heights.length; i++) {
    let sees = true;
    for (let j = i + 1; j < heights.length; j++) {
      if (heights[j] >= heights[i]) {
        sees = false;
        break;
      }
    }
    if (sees) {
      count++;
    }
  }
  return count;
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

const arrStr = (a) => `[${a.join(", ")}]`;

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const heightsCases = [
    [3, 7, 8, 3, 6, 1],
    [],
    [5],
    [1, 2, 3, 4], // only the westernmost building sees the sun
    [4, 3, 2, 1], // a staircase down towards the west: everyone sees it
    [5, 5, 5], // equal heights block each other
    [2, 2, 3],
    [3, 2, 2],
    [1, 3, 2, 4, 1],
    [9, 1, 9],
  ];
  const expecteds = [3, 0, 1, 1, 4, 1, 1, 2, 2, 1];
  let number = 0;
  for (let i = 0; i < heightsCases.length; i++) {
    number++;
    const result = countSunsetViews(heightsCases[i]);
    check(
      number,
      result === expecteds[i],
      `heights=${arrStr(heightsCases[i])} | Expected: ${expecteds[i]}, Got: ${result}`
    );
  }

  number++;
  const rng = new Random(107);
  let bad = 0;
  for (let round = 0; round < 1000; round++) {
    const heights = new Array(rng.nextInt(13)).fill(0);
    for (let i = 0; i < heights.length; i++) {
      heights[i] = 1 + rng.nextInt(8);
    }
    if (countSunsetViews(heights) !== countSunsetViewsByScanning(heights)) {
      bad++;
    }
  }
  check(number, bad === 0, "1000 seeded random streets match the look-at-everything-west oracle | Bad: " + bad);

  number++;
  const n = 200000;
  const falling = new Array(n).fill(0);
  const rising = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    falling[i] = n - i;
    rising[i] = i;
  }
  check(
    number,
    countSunsetViews(falling) === n && countSunsetViews(rising) === 1,
    n + " buildings, strictly falling and strictly rising"
  );

  // Extra Java-only check beyond the Python tests.
  number++;
  check(
    number,
    countSunsetViews([-2147483648, 2147483647, -2147483648]) === 2,
    "extreme heights (Integer.MIN_VALUE / MAX_VALUE) compare correctly"
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
