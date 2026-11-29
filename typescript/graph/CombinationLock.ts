/*
 * This problem was asked by Citrix.
 *
 * You are given a circular lock with three wheels, each of which display the
 * numbers 0 through 9 in order. Each of these wheels rotate clockwise and
 * counterclockwise.
 *
 * In addition, the lock has a certain number of "dead ends", meaning that if
 * you turn the wheels to one of these combinations, the lock becomes stuck in
 * that state and cannot be opened.
 *
 * Let us consider a "move" to be a rotation of a single wheel by one digit,
 * in either direction. Given a lock initially set to 000, a target
 * combination, and a list of dead ends, write a function that returns the
 * minimum number of moves required to reach the target state, or None if this
 * is impossible.
 *
 * (In TypeScript, "None" is represented by returning null from minMoves.)
 */

export {};

function checkCode(code: string | null): void {
  let ok = code !== null && code.length === 3;
  for (let i = 0; ok && i < 3; i++) {
    const ch = (code as string).charAt(i);
    ok = ch >= "0" && ch <= "9";
  }
  if (!ok) {
    throw new Error(`a combination is three digits like '027', got ${code}`);
  }
}

/**
 * The six combinations one move away: each wheel up or down by one, wrapping 9 <-> 0.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function neighbours(code: string): string[] {
  const result: string[] = [];
  for (let wheel = 0; wheel < 3; wheel++) {
    const digit = code.charCodeAt(wheel) - 48;
    for (const step of [1, -1]) {
      result.push(code.substring(0, wheel) + String.fromCharCode(48 + ((digit + step + 10) % 10)) + code.substring(wheel + 1));
    }
  }
  return result;
}

/**
 * Breadth-first search over the 1000 possible combinations: each combination is a node, the six one-wheel
 * turns are its edges, dead ends are removed from the graph, and the first time the target is reached is
 * the shortest route (every move costs 1).
 *
 * Combinations are strings of three digits, such as "019" (anything else, including null, throws
 * Error). If the starting combination 000 is itself a dead end the lock is stuck
 * immediately, and if the target is a dead end it can never be reached: both give null. A target of "000"
 * (that is not a dead end) takes 0 moves. Returns null whenever dead ends wall the target off. `deadEnds`
 * defaults to none.
 *
 * Time Complexity: O(1000 * 6), bounded by the size of the lock
 * Space Complexity: O(1000)
 */
function minMoves(target: string | null, deadEnds: Iterable<string | null> | null = []): number | null {
  checkCode(target);
  if (deadEnds === null) {
    throw new Error("deadEnds must not be null");
  }
  const dead = new Set<string | null>(deadEnds);
  for (const code of dead) {
    checkCode(code);
  }
  const start = "000";
  if (dead.has(start) || dead.has(target)) {
    return null;
  }

  const distance = new Map<string, number>();
  distance.set(start, 0);
  const queue: string[] = [start];
  let head = 0;
  while (head < queue.length) {
    const current = queue[head++];
    const currentDistance = distance.get(current) as number;
    if (current === target) {
      return currentDistance;
    }
    for (const next of neighbours(current)) {
      if (!dead.has(next) && !distance.has(next)) {
        distance.set(next, currentDistance + 1);
        queue.push(next);
      }
    }
  }
  return null;
}

/**
 * Independent oracle: no queue. Start with every distance unknown except 000 = 0 and keep improving
 * distances along allowed edges until nothing changes (Bellman-Ford style).
 */
function minMovesByRelaxation(target: string, deadEnds: Iterable<string>): number | null {
  const dead = new Set<string>(deadEnds);
  if (dead.has("000") || dead.has(target)) {
    return null;
  }
  const infinity = Number.POSITIVE_INFINITY;
  const distance = new Map<string, number>();
  for (let i = 0; i < 1000; i++) {
    const code = String(i).padStart(3, "0");
    if (!dead.has(code)) {
      distance.set(code, infinity);
    }
  }
  distance.set("000", 0);
  let changed = true;
  while (changed) {
    changed = false;
    for (const [code, here] of distance) {
      if (here === infinity) {
        continue;
      }
      for (const next of neighbours(code)) {
        const known = distance.get(next);
        if (known !== undefined && here + 1 < known) {
          distance.set(next, here + 1);
          changed = true;
        }
      }
    }
  }
  const result = distance.get(target) as number;
  return result === infinity ? null : result;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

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

/** Java-style List.toString(): [a, b]. */
function fmt(list: readonly unknown[]): string {
  return `[${list.map(String).join(", ")}]`;
}

function pad3(n: number): string {
  return String(n).padStart(3, "0");
}

interface Case {
  readonly target: string;
  readonly dead: string[];
  readonly expected: number | null;
}

function main(): void {
  const cases: Case[] = [
    { target: "000", dead: [], expected: 0 },
    { target: "001", dead: [], expected: 1 },
    { target: "009", dead: [], expected: 1 },                  // the wheels wrap around: 0 -> 9 is one move
    { target: "202", dead: [], expected: 4 },
    { target: "555", dead: [], expected: 15 },
    { target: "019", dead: [], expected: 2 },                  // 0 + 1 + 1: the 9 is one turn back from 0
    { target: "002", dead: ["001"], expected: 4 },             // 000 -> 010 -> 011 -> 012 -> 002 goes around the dead end
    { target: "001", dead: ["001"], expected: null },          // the target itself is a dead end
    { target: "123", dead: ["000"], expected: null },          // stuck from the start
    { target: "001", dead: ["010", "100", "900", "090", "009", "001"], expected: null },
  ];
  let number = 0;
  for (const c of cases) {
    number++;
    const result = minMoves(c.target, c.dead);
    const oracle = minMovesByRelaxation(c.target, c.dead);
    check(number, result === c.expected && c.expected === oracle,
      `target=${c.target}, dead ends=${fmt(c.dead)} | Expected: ${c.expected}, Got: ${result}, relaxation: ${oracle}`);
  }

  number++;
  const walled = neighbours("555");
  check(number, minMoves("555", walled) === null,
    "all six neighbours of the target are dead: it is walled off | Expected: None");

  number++;
  const bad: string[] = [];
  for (let i = 0; i < 1000; i++) {
    const t = pad3(i);
    let expectedMoves = 0;
    for (let k = 0; k < 3; k++) {
      const d = t.charCodeAt(k) - 48;
      expectedMoves += Math.min(d, 10 - d);
    }
    const got = minMoves(t);
    if (got === null || got !== expectedMoves) {
      bad.push(t);
    }
  }
  check(number, bad.length === 0, "without dead ends every target takes the sum of the wheel distances (each at most 5)"
    + ` | Bad: ${fmt(bad.slice(0, Math.min(3, bad.length)))}`);

  number++;
  const accepted: string[] = [];
  const malformed: Array<[string | null, Array<string | null>]> = [
    ["12", []], ["abc", []], ["1234", []], ["001", ["12"]],
    [null, []], ["001", [null]], ["00\u0663", []],
  ];
  for (const [target, dead] of malformed) {
    try {
      minMoves(target, dead);
      accepted.push(String(target));
    } catch (e: unknown) {
      // rejected as required
    }
  }
  check(number, accepted.length === 0, "malformed combinations (wrong length, non-digits, null, non-ASCII digit)"
    + ` raise IllegalArgumentException | Accepted: ${fmt(accepted)}`);

  number++;
  const rng = mulberry32(126);
  const badRandom: string[] = [];
  let unreachable = 0;
  let reachable = 0;
  for (let round = 0; round < 40; round++) {
    const dead: string[] = [];
    const count = nextInt(rng, 301);
    for (let i = 0; i < count; i++) {
      dead.push(pad3(nextInt(rng, 1000)));
    }
    const target = pad3(nextInt(rng, 1000));
    const result = minMoves(target, dead);
    if (result === null) {
      unreachable++;
    } else {
      reachable++;
    }
    if (result !== minMovesByRelaxation(target, dead)) {
      badRandom.push(target);
    }
  }
  const ok = badRandom.length === 0 && reachable > 5 && unreachable > 2;
  check(number, ok, `40 seeded random locks with up to 300 dead ends match the relaxation oracle (${reachable}`
    + ` reachable, ${unreachable} impossible) | Bad: ${fmt(badRandom)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
