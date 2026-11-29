/*
 * This problem was asked by Microsoft.
 *
 * You are given an string representing the initial conditions of some
 * dominoes. Each element can take one of three values:
 *
 * L, meaning the domino has just been pushed to the left,
 * R, meaning the domino has just been pushed to the right, or
 * ., meaning the domino is standing still.
 * Determine the orientation of each tile when the dominoes stop falling.
 * Note that if a domino receives a force from the left and right side
 * simultaneously, it will remain upright.
 *
 * For example, given the string .L.R....L, you should return LL.RRRLLL.
 *
 * Given the string ..R...L.L, you should return ..RR.LLLL
 */

"use strict";

/**
 * Force-array method, two sweeps, no simulation of time steps.
 * - Left to right: an 'R' sets a force equal to the board length, which then fades by one per tile; an 'L'
 *   blocks it (force 0). A tile's rightward force is how strongly (how recently) the nearest 'R' on its left
 *   pushes it, if nothing blocks it in between.
 * - Right to left: the same with 'L' and a leftward (negative) force.
 *
 * Adding both: a positive total means the nearest push came from the left and is closer than any from the
 * right, so the tile falls right; a negative total falls left; zero means equal distances (or no push) and the
 * tile stays upright. A starting 'R' or 'L' keeps its own direction, since the other sweep resets to 0 there.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function finalDominoes(dominoes) {
  const n = dominoes.length;
  const forces = new Array(n).fill(0);

  let force = 0;
  for (let i = 0; i < n; i++) {
    const tile = dominoes[i];
    if (tile === "R") {
      force = n;
    } else if (tile === "L") {
      force = 0;
    } else {
      force = Math.max(force - 1, 0);
    }
    forces[i] += force;
  }

  force = 0;
  for (let i = n - 1; i >= 0; i--) {
    const tile = dominoes[i];
    if (tile === "L") {
      force = n;
    } else if (tile === "R") {
      force = 0;
    } else {
      force = Math.max(force - 1, 0);
    }
    forces[i] -= force;
  }

  const sb = new Array(n);
  for (let i = 0; i < n; i++) {
    const f = forces[i];
    sb[i] = f > 0 ? "R" : f < 0 ? "L" : ".";
  }
  return sb.join("");
}

/** Independent oracle: advance time one step at a time until nothing changes. */
function finalDominoesBySimulation(dominoes) {
  let current = dominoes;
  while (true) {
    const next = current.split("");
    for (let i = 0; i < current.length; i++) {
      if (current[i] !== ".") {
        continue;
      }
      const fromLeft = i > 0 && current[i - 1] === "R";
      const fromRight = i + 1 < current.length && current[i + 1] === "L";
      if (fromLeft !== fromRight) { // exactly one side pushes; both cancel out
        next[i] = fromLeft ? "R" : "L";
      }
    }
    const nextString = next.join("");
    if (nextString === current) {
      return current;
    }
    current = nextString;
  }
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

// Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced.
class SeededRandom {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextUint32() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextDouble() {
    return this.nextUint32() / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

function runTests() {
  const testCases = [
    [".L.R....L", "LL.RRRLLL"],
    ["..R...L.L", "..RR.LLLL"],
    ["", ""],
    ["...", "..."],
    ["R...", "RRRR"],
    ["...L", "LLLL"],
    ["R.L", "R.L"], // equal force from both sides: stays upright
    ["R..L", "RRLL"],
    ["RL", "RL"],
    ["L.R", "L.R"],
    ["R.R.L", "RRR.L"],
    [".R.L.", ".R.L."],
    ["L...R", "L...R"],
    ["R.....L", "RRR.LLL"],
  ];

  let number = 0;
  for (const testCase of testCases) {
    number++;
    const result = finalDominoes(testCase[0]);
    check(number, result === testCase[1], `'${testCase[0]}' | Expected: '${testCase[1]}', Got: '${result}'`);
  }

  number++;
  const rng = new SeededRandom(96);
  const choices = ".LR..";
  const bad = [];
  let upright = 0;
  for (let round = 0; round < 2000; round++) {
    let sb = "";
    const length = rng.nextInt(15);
    for (let i = 0; i < length; i++) {
      sb += choices[rng.nextInt(choices.length)];
    }
    const dominoes = sb;
    const result = finalDominoes(dominoes);
    if (result.indexOf(".") >= 0) {
      upright++;
    }
    if (result !== finalDominoesBySimulation(dominoes)) {
      bad.push(dominoes);
    }
  }
  let ok = bad.length === 0 && upright > 100;
  check(number, ok, `2000 seeded random strings match the step-by-step simulation (${upright} keep a tile upright) | Bad: [${bad.slice(0, 2).join(", ")}]`);

  number++;
  const big = "R" + ".".repeat(49999) + "L" + ".".repeat(50000) + "R" + ".".repeat(49999);
  const result = finalDominoes(big);
  ok = result.length === big.length && result[0] === "R" && result[50000] === "L"
    && result[25000] === "." && result.substring(1, 25000) === "R".repeat(24999)
    && result.substring(25001, 50000) === "L".repeat(24999)
    && result.substring(50001, 100001) === ".".repeat(50000) && result.endsWith("R".repeat(50000));
  check(number, ok, "a 150000-tile row is handled in linear time (middle tile of the first gap stays upright)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
