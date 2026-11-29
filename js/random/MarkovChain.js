/*
 * This problem was asked by Google.
 *
 * You are given a starting state start, a list of transition probabilities
 * for a Markov chain, and a number of steps numSteps. Run the Markov chain
 * starting from start for numSteps and compute the number of times we
 * visited each state.
 *
 * For example, given the starting state a, number of steps 5000, and the
 * following transition probabilities (each entry is source, target, probability;
 * in JavaScript a list of Transition objects):
 *
 * [
 *   ('a', 'a', 0.9),
 *   ('a', 'b', 0.075),
 *   ('a', 'c', 0.025),
 *   ('b', 'a', 0.15),
 *   ('b', 'b', 0.8),
 *   ('b', 'c', 0.05),
 *   ('c', 'a', 0.25),
 *   ('c', 'b', 0.25),
 *   ('c', 'c', 0.5)
 * ]
 *
 * One instance of running this Markov chain might produce
 * { 'a': 3012, 'b': 1656, 'c': 332 }.
 */

"use strict";

/** Small seeded PRNG (mulberry32) standing in for java.util.Random(seed). */
class SeededRandom {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  /** Uniform double in [0, 1). */
  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Uniform integer in [0, bound). */
  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

/** Thrown by the replaying test supplier once its values run out (Java: NoSuchElementException). */
class NoSuchElementError extends Error {}

/** One edge of the chain: from source to target with the given probability. */
class Transition {
  constructor(source, target, probability) {
    this.source = source;
    this.target = target;
    this.probability = probability;
  }
}

const EXAMPLE_TRANSITIONS = [
  new Transition("a", "a", 0.9), new Transition("a", "b", 0.075), new Transition("a", "c", 0.025),
  new Transition("b", "a", 0.15), new Transition("b", "b", 0.8), new Transition("b", "c", 0.05),
  new Transition("c", "a", 0.25), new Transition("c", "b", 0.25), new Transition("c", "c", 0.5),
];

/** Cumulative outgoing-probability table of one state. */
class Row {
  constructor() {
    this.targets = [];
    this.cumulative = [];
  }
}

/**
 * Counts visits to each state over numSteps states, in the same sense as the prompt's example (whose
 * counts sum to numSteps): the starting state is the first visit and each of the remaining numSteps - 1
 * transitions adds one more. So the counts always sum to exactly numSteps (numSteps = 0, or a negative
 * number, gives an empty map).
 *
 * Each state's outgoing probabilities are turned into a cumulative table once, and every step is a binary
 * search of one uniform draw in [0, 1) (the same technique as a weighted random choice). uniform is
 * injectable for deterministic tests (defaults to Math.random). The result keeps first-visit order.
 *
 * Throws RangeError if some state's outgoing probabilities don't sum to 1, or the walk reaches a state
 * with no outgoing transitions.
 *
 * Time Complexity: O(numSteps * log k), k = outgoing edges per state
 * Space Complexity: O(number of transitions)
 *
 * @param {*} start
 * @param {Transition[]} transitions
 * @param {number} numSteps
 * @param {function(): number} [uniform]
 * @returns {Map<*, number>}
 */
function runMarkovChain(start, transitions, numSteps, uniform = Math.random) {
  const table = new Map();
  for (const t of transitions) {
    let row = table.get(t.source);
    if (row === undefined) {
      row = new Row();
      table.set(t.source, row);
    }
    row.targets.push(t.target);
    const previous = row.cumulative.length === 0 ? 0.0 : row.cumulative[row.cumulative.length - 1];
    row.cumulative.push(previous + t.probability);
  }

  for (const [key, row] of table) {
    const cumulative = row.cumulative;
    if (Math.abs(cumulative[cumulative.length - 1] - 1.0) > 1e-9) {
      throw new RangeError(`probabilities leaving ${key} must sum to 1`);
    }
  }

  const visits = new Map();
  let state = start;
  for (let step = 0; step < numSteps; step++) {
    visits.set(state, (visits.get(state) ?? 0) + 1);
    if (step === numSteps - 1) {
      break;
    }
    const row = table.get(state);
    if (row === undefined) {
      throw new RangeError(`state ${state} has no outgoing transitions`);
    }
    const index = bisectRight(row.cumulative, uniform());
    state = row.targets[Math.min(index, row.targets.length - 1)];
  }
  return visits;
}

/** First index whose value is strictly greater than x (Python's bisect_right). */
function bisectRight(sorted, x) {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (x < sorted[mid]) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }
  return lo;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** True if fn throws an instance of ErrorClass. */
function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

/** Order-insensitive Map equality (Java Map.equals). */
function mapsEqual(a, b) {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) {
    if (!b.has(k) || b.get(k) !== v) return false;
  }
  return true;
}

function fmtMap(m) {
  return "{" + Array.from(m, ([k, v]) => `${k}=${v}`).join(", ") + "}";
}

/** A supplier replaying the given draws in order (NoSuchElementError once they run out). */
function draws(...values) {
  let position = 0;
  return () => {
    if (position >= values.length) {
      throw new NoSuchElementError("no more draws");
    }
    return values[position++];
  };
}

function runTests() {
  // Hand-traced: from a, 0.95 lands past a's 0.9 edge -> b; from b, 0.0 -> a;
  // from a, 0.99 -> c; from c, 0.5 hits the 0.5 edge exactly -> next bucket c.
  // Visits: a, b, a, c, c.
  let result = runMarkovChain("a", EXAMPLE_TRANSITIONS, 5, draws(0.95, 0.0, 0.99, 0.5));
  let expected = new Map([["a", 2], ["b", 1], ["c", 2]]);
  check(1, mapsEqual(result, expected), `deterministic walk a,b,a,c,c | Expected: ${fmtMap(expected)}, Got: ${fmtMap(result)}`);

  // An absorbing state keeps the walk in place.
  const absorbing = [new Transition("a", "b", 1.0), new Transition("b", "b", 1.0)];
  result = runMarkovChain("a", absorbing, 5, () => 0.3);
  expected = new Map([["a", 1], ["b", 4]]);
  check(2, mapsEqual(result, expected), `absorbing state | Expected: ${fmtMap(expected)}, Got: ${fmtMap(result)}`);

  result = runMarkovChain("a", EXAMPLE_TRANSITIONS, 1);
  check(3, mapsEqual(result, new Map([["a", 1]])), `one step visits only the start | Got: ${fmtMap(result)}`);
  check(4, runMarkovChain("a", EXAMPLE_TRANSITIONS, 0).size === 0, "zero steps");

  // Seeded live run: only hard invariants -- counts sum to numSteps and every visited state belongs to the
  // chain. No frequency assertions.
  const rng = new SeededRandom(2026);
  result = runMarkovChain("a", EXAMPLE_TRANSITIONS, 5000, () => rng.nextDouble());
  let total = 0;
  for (const count of result.values()) {
    total += count;
  }
  const allowed = new Set(["a", "b", "c"]);
  const ok = total === 5000 && Array.from(result.keys()).every((k) => allowed.has(k)) && result.get("a") >= 1;
  check(5, ok, `seeded 5000-step run: counts sum to 5000, states within the chain | Got: ${fmtMap(result)}`);

  let raised = throwsError(() => runMarkovChain("a", [new Transition("a", "a", 0.5)], 3), RangeError);
  check(6, raised, "probabilities don't sum to 1 raises RangeError");

  raised = throwsError(() => runMarkovChain("a", [new Transition("a", "z", 1.0)], 3, () => 0.1), RangeError);
  check(7, raised, "dead-end state raises RangeError");

  if (failures > 0) process.exitCode = 1;
}

runTests();
