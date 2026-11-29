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

export {};

const SNAKES: Map<number, number> = new Map([
  [16, 6], [48, 26], [49, 11], [56, 53], [62, 19],
  [64, 60], [87, 24], [93, 73], [95, 75], [98, 78],
]);
const LADDERS: Map<number, number> = new Map([
  [1, 38], [4, 14], [9, 31], [21, 42], [28, 84],
  [36, 44], [51, 67], [71, 91], [80, 100],
]);

/**
 * The minimum number of turns and one list of die values that achieves it. Both are null when the end is
 * unreachable.
 */
interface Result {
  turns: number | null;
  rolls: number[] | null;
}

function merge(snakes: Map<number, number>, ladders: Map<number, number>): Map<number, number> {
  const jumps = new Map<number, number>(snakes);
  for (const [k, v] of ladders) {
    jumps.set(k, v);   // like Python's {**snakes, **ladders}: a ladder wins on a clash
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
 * Time Complexity: O(size * 6)
 * Space Complexity: O(size)
 */
function minTurns(
  snakes: Map<number, number> = SNAKES,
  ladders: Map<number, number> = LADDERS,
  size: number = 100,
  ladderAtStart: boolean = false,
  exactFinish: boolean = true,
): Result {
  const jumps = merge(snakes, ladders);
  const start = ladderAtStart ? (jumps.get(1) ?? 1) : 1;

  // cameFrom: square -> [previous square, roll]; the start maps to null.
  const cameFrom = new Map<number, [number, number] | null>();
  cameFrom.set(start, null);
  const queue: number[] = [start];
  let head = 0;
  while (head < queue.length) {
    const square = queue[head++];
    if (square === size) {
      const rolls: number[] = [];
      let current = square;
      let step = cameFrom.get(current) ?? null;
      while (step !== null) {
        current = step[0];
        rolls.push(step[1]);
        step = cameFrom.get(current) ?? null;
      }
      rolls.reverse();
      return { turns: rolls.length, rolls };
    }
    for (let roll = 1; roll <= 6; roll++) {
      let target = square + roll;
      if (target > size) {
        if (exactFinish) {
          continue;
        }
        target = size;
      }
      target = jumps.get(target) ?? target;
      if (!cameFrom.has(target)) {
        cameFrom.set(target, [square, roll]);
        queue.push(target);
      }
    }
  }
  return { turns: null, rolls: null };
}

/** Independent check: play a list of rolls from the start and return the square reached. */
function replay(
  rolls: number[],
  snakes: Map<number, number> = SNAKES,
  ladders: Map<number, number> = LADDERS,
  size: number = 100,
  ladderAtStart: boolean = false,
  exactFinish: boolean = true,
): number {
  const jumps = merge(snakes, ladders);
  let square = ladderAtStart ? (jumps.get(1) ?? 1) : 1;
  for (const roll of rolls) {
    let target = square + roll;
    if (target > size) {
      if (exactFinish) {
        throw new Error("overshoot");
      }
      target = size;
    }
    square = jumps.get(target) ?? target;
  }
  return square;
}

/**
 * Independent oracle: Bellman-Ford style. Keep a best-known turn count for every square and repeatedly
 * relax all moves until nothing improves. Returns null if the end is never reached.
 */
function minTurnsByRelaxation(
  snakes: Map<number, number>,
  ladders: Map<number, number>,
  size: number,
  ladderAtStart: boolean,
  exactFinish: boolean,
): number | null {
  const jumps = merge(snakes, ladders);
  const start = ladderAtStart ? (jumps.get(1) ?? 1) : 1;
  const best = new Map<number, number>();
  best.set(start, 0);
  let changed = true;
  while (changed) {
    changed = false;
    const snapshot = [...best.entries()];
    for (const [square, turns] of snapshot) {
      for (let roll = 1; roll <= 6; roll++) {
        let target = square + roll;
        if (target > size) {
          if (exactFinish) {
            continue;
          }
          target = size;
        }
        target = jumps.get(target) ?? target;
        if ((best.get(target) ?? Number.MAX_SAFE_INTEGER) > turns + 1) {
          best.set(target, turns + 1);
          changed = true;
        }
      }
    }
  }
  return best.get(size) ?? null;
}

// --- Test Suite ---

/** Seeded PRNG (Java's Random stream is not reproduced). */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

/** Java List.toString style. */
function fmt(list: ReadonlyArray<number | null> | null): string {
  return list === null ? "null" : "[" + list.map((x) => String(x)).join(", ") + "]";
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const none = new Map<number, number>();

  const base = minTurns();
  check(1, base.turns !== null && base.turns === 7,
    `prompt board, player starts on square 1 without taking its ladder | Expected: 7, Got: ${base.turns}`);

  check(2, base.turns !== null && base.rolls !== null && base.turns === base.rolls.length && replay(base.rolls) === 100,
    `the returned rolls, replayed by independent code, finish on square 100 | Rolls: ${fmt(base.rolls)}`);

  const lifted = minTurns(SNAKES, LADDERS, 100, true, true);
  check(3, lifted.turns !== null && lifted.rolls !== null && lifted.turns === 6
      && replay(lifted.rolls, SNAKES, LADDERS, 100, true, true) === 100,
    `with the ladder on square 1 applied at the start | Expected: 6, Got: ${lifted.turns}`);

  const free = minTurns(SNAKES, LADDERS, 100, false, false);
  check(4, free.turns !== null && free.turns === 7,
    `letting an overshoot finish the game does not change the answer | Got: ${free.turns}`);

  const oracle: Array<number | null> = [];
  const solver: Array<number | null> = [];
  for (const ladderAtStart of [false, true]) {
    for (const exact of [true, false]) {
      oracle.push(minTurnsByRelaxation(SNAKES, LADDERS, 100, ladderAtStart, exact));
      solver.push(minTurns(SNAKES, LADDERS, 100, ladderAtStart, exact).turns);
    }
  }
  check(5, JSON.stringify(oracle) === JSON.stringify(solver) && JSON.stringify(solver) === JSON.stringify([7, 7, 6, 6]),
    `BFS equals the relaxation oracle under all four rule combinations | Got: ${fmt(solver)} vs ${fmt(oracle)}`);

  const empty = minTurns(none, none, 100, false, true);
  check(6, empty.turns !== null && empty.rolls !== null && empty.turns === 17
      && replay(empty.rolls, none, none, 100, false, true) === 100,
    `empty board from square 1: ceil(99 / 6) = 17 turns | Got: ${empty.turns}`);

  // Every approach to square 10 is a snake back to 1: unreachable.
  const blocked = new Map<number, number>();
  for (let s = 5; s <= 10; s++) {
    blocked.set(s, 1);
  }
  const wall = minTurns(blocked, none, 10, false, true);
  check(7, wall.turns === null && wall.rolls === null,
    `a wall of snakes makes the end unreachable | Got: ${wall.turns}`);

  const tiny = minTurns(none, new Map([[2, 10]]), 10, false, true);
  check(8, tiny.turns !== null && tiny.rolls !== null && tiny.turns === 1 && JSON.stringify(tiny.rolls) === "[1]",
    `a ladder shortens a tiny board: roll 1 lands on square 2, which lifts to the end | Got: ${tiny.turns}, ${fmt(tiny.rolls)}`);

  const rng = mulberry32(48);
  let bad = 0;
  for (let round = 0; round < 200; round++) {
    const size = 7 + nextInt(rng, 24);
    const jumps = new Map<number, number>();
    const count = nextInt(rng, 7);
    for (let k = 0; k < count; k++) {
      const a = 2 + nextInt(rng, size - 2);
      let b = 2 + nextInt(rng, size - 3);
      if (b >= a) {
        b++;   // two distinct squares from 2..size-1, like Python's rng.sample
      }
      jumps.set(a, b);
    }
    const startLift = rng() < 0.5;
    const exact = rng() < 0.5;
    const r = minTurns(jumps, none, size, startLift, exact);
    const expected = minTurnsByRelaxation(jumps, none, size, startLift, exact);
    const valid = r.turns === null || r.rolls === null
      || replay(r.rolls, jumps, none, size, startLift, exact) === size;
    if (r.turns !== expected || !valid) {
      bad++;
    }
  }
  check(9, bad === 0, `200 seeded random boards: same minimum as the relaxation oracle and a valid roll list | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
