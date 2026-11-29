/*
 * This problem was asked by Flipkart.
 *
 * Snakes and Ladders is a game played on a 10 x 10 board, the goal of which
 * is get from square 1 to square 100. On each turn players will roll a
 * six-sided die and move forward a number of spaces equal to the result. If
 * they land on a square that represents a snake or ladder, they will be
 * transported ahead or behind, respectively, to a new square.
 *
 * Find the smallest number of turns it takes to play snakes and ladders.
 *
 * For convenience, here are the squares representing snakes and ladders,
 * and their outcomes:
 *
 * snakes = {16: 6, 48: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78}
 * ladders = {1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100}
 *
 * Notes on the prompt: "ahead or behind, respectively" is the wrong way
 * round for its own tables (ladders go ahead, snakes go behind); the two
 * tables are simply merged here. Two rules are not stated and are options:
 *   - ladderAtStart: a player begins ON square 1, which has a ladder.
 *     By default that ladder does not apply (a ladder is taken by landing on
 *     its square after a roll), giving 7 turns. With ladderAtStart=true
 *     the player is lifted to 38 before the first roll, giving 6.
 *   - exactFinish: with true (default) a roll that would pass square 100 is
 *     not allowed; with false it simply finishes the game. On this board
 *     both rules give the same answer.
 */

"use strict";

const SNAKES = new Map([[16, 6], [48, 26], [49, 11], [56, 53], [62, 19],
  [64, 60], [87, 24], [93, 73], [95, 75], [98, 78]]);
const LADDERS = new Map([[1, 38], [4, 14], [9, 31], [21, 42], [28, 84],
  [36, 44], [51, 67], [71, 91], [80, 100]]);

/**
 * The minimum number of turns and one list of die values that achieves it. Both are null when the end is
 * unreachable.
 */
class Result {
  constructor(turns, rolls) {
    this.turns = turns;
    this.rolls = rolls;
  }
}

function getOrDefault(map, key, fallback) {
  return map.has(key) ? map.get(key) : fallback;
}

function merge(snakes, ladders) {
  const jumps = new Map(snakes);
  for (const [k, v] of ladders) {
    jumps.set(k, v); // like Python's {**snakes, **ladders}: a ladder wins on a clash
  }
  return jumps;
}

/**
 * Breadth-first search over squares: every roll of 1..6 from a square is one edge, so the first time the
 * final square is reached is by the fewest turns. A square hit by a roll is replaced by its snake or ladder
 * destination (jumps are not chained: a destination is final, which cannot matter here because no
 * destination is itself a jump).
 *
 * Returns the minimum number of turns and one list of die values that achieves it, or a Result of
 * (null, null) if the end is unreachable (for example, a snake guarding every approach).
 *
 * Overloads (like the Java ones): minTurns() = prompt board, ladder not applied at the start, exact finish;
 * minTurns(ladderAtStart, exactFinish) = prompt board with those rules;
 * minTurns(snakes, ladders, size, ladderAtStart, exactFinish) = any board.
 *
 * Time Complexity: O(size * 6)
 * Space Complexity: O(size)
 */
function minTurns(...args) {
  if (args.length <= 2) {
    const [ladderAtStart = false, exactFinish = true] = args;
    return minTurnsOnBoard(SNAKES, LADDERS, 100, ladderAtStart, exactFinish);
  }
  return minTurnsOnBoard(...args);
}

function minTurnsOnBoard(snakes, ladders, size, ladderAtStart, exactFinish) {
  const jumps = merge(snakes, ladders);
  const start = ladderAtStart ? getOrDefault(jumps, 1, 1) : 1;

  // cameFrom: square -> [previous square, roll]; the start maps to null.
  const cameFrom = new Map();
  cameFrom.set(start, null);
  const queue = [start];
  let head = 0;
  while (head < queue.length) {
    const square = queue[head++];
    if (square === size) {
      const rolls = [];
      let current = square;
      while (cameFrom.get(current) !== null) {
        const step = cameFrom.get(current);
        current = step[0];
        rolls.push(step[1]);
      }
      rolls.reverse();
      return new Result(rolls.length, rolls);
    }
    for (let roll = 1; roll <= 6; roll++) {
      let target = square + roll;
      if (target > size) {
        if (exactFinish) {
          continue;
        }
        target = size;
      }
      target = getOrDefault(jumps, target, target);
      if (!cameFrom.has(target)) {
        cameFrom.set(target, [square, roll]);
        queue.push(target);
      }
    }
  }
  return new Result(null, null);
}

/** Independent check: play a list of rolls from the start and return the square reached. */
function replay(rolls, snakes = SNAKES, ladders = LADDERS, size = 100, ladderAtStart = false, exactFinish = true) {
  const jumps = merge(snakes, ladders);
  let square = ladderAtStart ? getOrDefault(jumps, 1, 1) : 1;
  for (const roll of rolls) {
    let target = square + roll;
    if (target > size) {
      if (exactFinish) {
        throw new RangeError("overshoot");
      }
      target = size;
    }
    square = getOrDefault(jumps, target, target);
  }
  return square;
}

/**
 * Independent oracle: Bellman-Ford style. Keep a best-known turn count for every square and repeatedly
 * relax all moves until nothing improves. Returns null if the end is never reached.
 */
function minTurnsByRelaxation(snakes, ladders, size, ladderAtStart, exactFinish) {
  const jumps = merge(snakes, ladders);
  const start = ladderAtStart ? getOrDefault(jumps, 1, 1) : 1;
  const best = new Map();
  best.set(start, 0);
  let changed = true;
  while (changed) {
    changed = false;
    const snapshot = Array.from(best.entries());
    for (const [square, turns] of snapshot) {
      for (let roll = 1; roll <= 6; roll++) {
        let target = square + roll;
        if (target > size) {
          if (exactFinish) {
            continue;
          }
          target = size;
        }
        target = getOrDefault(jumps, target, target);
        if (getOrDefault(best, target, Infinity) > turns + 1) {
          best.set(target, turns + 1);
          changed = true;
        }
      }
    }
  }
  return best.has(size) ? best.get(size) : null;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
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

function listEquals(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function fmt(list) {
  return list === null ? "null" : "[" + list.join(", ") + "]";
}

function runTests() {
  const none = new Map();

  const base = minTurns();
  check(1, base.turns !== null && base.turns === 7,
    `prompt board, player starts on square 1 without taking its ladder | Expected: 7, Got: ${base.turns}`);

  check(2, base.turns !== null && base.turns === base.rolls.length && replay(base.rolls) === 100,
    `the returned rolls, replayed by independent code, finish on square 100 | Rolls: ${fmt(base.rolls)}`);

  const lifted = minTurns(true, true);
  check(3, lifted.turns !== null && lifted.turns === 6
      && replay(lifted.rolls, SNAKES, LADDERS, 100, true, true) === 100,
    `with the ladder on square 1 applied at the start | Expected: 6, Got: ${lifted.turns}`);

  const free = minTurns(false, false);
  check(4, free.turns !== null && free.turns === 7,
    `letting an overshoot finish the game does not change the answer | Got: ${free.turns}`);

  const oracle = [];
  const solver = [];
  for (const ladderAtStart of [false, true]) {
    for (const exact of [true, false]) {
      oracle.push(minTurnsByRelaxation(SNAKES, LADDERS, 100, ladderAtStart, exact));
      solver.push(minTurns(ladderAtStart, exact).turns);
    }
  }
  check(5, listEquals(oracle, solver) && listEquals(solver, [7, 7, 6, 6]),
    `BFS equals the relaxation oracle under all four rule combinations | Got: ${fmt(solver)} vs ${fmt(oracle)}`);

  const empty = minTurns(none, none, 100, false, true);
  check(6, empty.turns !== null && empty.turns === 17 && replay(empty.rolls, none, none, 100, false, true) === 100,
    `empty board from square 1: ceil(99 / 6) = 17 turns | Got: ${empty.turns}`);

  // Every approach to square 10 is a snake back to 1: unreachable.
  const blocked = new Map();
  for (let s = 5; s <= 10; s++) {
    blocked.set(s, 1);
  }
  const wall = minTurns(blocked, none, 10, false, true);
  check(7, wall.turns === null && wall.rolls === null,
    `a wall of snakes makes the end unreachable | Got: ${wall.turns}`);

  const tiny = minTurns(none, new Map([[2, 10]]), 10, false, true);
  check(8, tiny.turns !== null && tiny.turns === 1 && listEquals(tiny.rolls, [1]),
    `a ladder shortens a tiny board: roll 1 lands on square 2, which lifts to the end | Got: ${tiny.turns}, ${fmt(tiny.rolls)}`);

  const rng = new Random(48);
  let bad = 0;
  for (let round = 0; round < 200; round++) {
    const size = 7 + rng.nextInt(24);
    const jumps = new Map();
    const count = rng.nextInt(7);
    for (let k = 0; k < count; k++) {
      const a = 2 + rng.nextInt(size - 2);
      let b = 2 + rng.nextInt(size - 3);
      if (b >= a) {
        b++; // two distinct squares from 2..size-1, like Python's rng.sample
      }
      jumps.set(a, b);
    }
    const startLift = rng.nextBoolean();
    const exact = rng.nextBoolean();
    const r = minTurns(jumps, none, size, startLift, exact);
    const expected = minTurnsByRelaxation(jumps, none, size, startLift, exact);
    const valid = r.turns === null || replay(r.rolls, jumps, none, size, startLift, exact) === size;
    if (r.turns !== expected || !valid) {
      bad++;
    }
  }
  check(9, bad === 0, `200 seeded random boards: same minimum as the relaxation oracle and a valid roll list | Bad: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
