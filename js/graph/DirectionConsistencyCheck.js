/*
 * This problem was asked by Uber.
 *
 * A rule looks like this:
 *
 * A NE B
 *
 * This means this means point A is located northeast of point B.
 *
 * A SW C
 *
 * means that A is southwest of C.
 *
 * Given a list of rules, check if the sum of the rules validate. For
 * example:
 *
 * A N B
 * B NE C
 * C N A
 *
 * does not validate, since A cannot be both north and south of C.
 *
 * A NW B
 * A N B
 *
 * is considered valid.
 */

"use strict";

/** One rule "a direction b": point a lies in the given compass direction (N, S, E, W, NE, NW, SE, SW) of b. */
class Rule {
  constructor(a, direction, b) {
    this.a = a;
    this.direction = direction;
    this.b = b;
  }

  toString() {
    return "(" + this.a + ", " + this.direction + ", " + this.b + ")";
  }
}

/** Thrown for an unknown direction name (Java: NoSuchElementException). */
class NoSuchElementError extends Error {}

/** [dy, dx] per direction: +1 means "greater than" on that axis, -1 "less than", 0 unconstrained. */
const DIRECTION_DELTAS = new Map([
  ["N", [1, 0]],
  ["S", [-1, 0]],
  ["E", [0, 1]],
  ["W", [0, -1]],
  ["NE", [1, 1]],
  ["NW", [1, -1]],
  ["SE", [-1, 1]],
  ["SW", [-1, -1]],
]);

function addEdge(graph, u, v) {
  if (!graph.has(u)) graph.set(u, []);
  graph.get(u).push(v);
  if (!graph.has(v)) graph.set(v, []);
}

function addNode(graph, u) {
  if (!graph.has(u)) graph.set(u, []);
}

/** Colour-based depth-first cycle detection, iterative so very long chains cannot overflow the stack. */
function hasCycle(graph) {
  const WHITE = 0;
  const GRAY = 1;
  const BLACK = 2;
  const color = new Map();
  for (const node of graph.keys()) {
    color.set(node, WHITE);
  }
  for (const root of graph.keys()) {
    if (color.get(root) !== WHITE) {
      continue;
    }
    const nodes = [];
    const iterators = [];
    color.set(root, GRAY);
    nodes.push(root);
    iterators.push(graph.get(root)[Symbol.iterator]());
    while (nodes.length > 0) {
      const it = iterators[iterators.length - 1];
      const step = it.next();
      if (!step.done) {
        const neighbor = step.value;
        const c = color.get(neighbor);
        if (c === GRAY) {
          return true;
        }
        if (c === WHITE) {
          color.set(neighbor, GRAY);
          nodes.push(neighbor);
          iterators.push(graph.get(neighbor)[Symbol.iterator]());
        }
      } else {
        color.set(nodes.pop(), BLACK);
        iterators.pop();
      }
    }
  }
  return false;
}

/**
 * Each rule "A dir B" implies strict-inequality constraints on A and B's (unknown) coordinates along one or
 * both axes -- e.g. "N" means A.y > B.y, "NE" means both A.y > B.y and A.x > B.x. Model each axis as its
 * own directed "greater than" graph (edge u -> v means u > v on that axis) and add the implied edge(s) for
 * every rule. The rules are jointly satisfiable (some assignment of coordinates exists) exactly when neither
 * graph has a cycle -- a cycle would require some point to be strictly greater than itself. An unknown
 * direction name throws NoSuchElementError (Python: KeyError).
 *
 * Time Complexity: O(n + m), where n is the number of points and m the number of rules
 * Space Complexity: O(n + m)
 */
function rulesAreValid(rules) {
  const yGraph = new Map();
  const xGraph = new Map();

  for (const rule of rules) {
    const delta = DIRECTION_DELTAS.get(rule.direction);
    if (delta === undefined) {
      throw new NoSuchElementError("unknown direction: " + rule.direction);
    }
    const a = rule.a;
    const b = rule.b;
    const dy = delta[0];
    const dx = delta[1];
    if (dy === 1) {
      addEdge(yGraph, a, b);
    } else if (dy === -1) {
      addEdge(yGraph, b, a);
    } else {
      addNode(yGraph, a);
      addNode(yGraph, b);
    }

    if (dx === 1) {
      addEdge(xGraph, a, b);
    } else if (dx === -1) {
      addEdge(xGraph, b, a);
    } else {
      addNode(xGraph, a);
      addNode(xGraph, b);
    }
  }

  return !hasCycle(yGraph) && !hasCycle(xGraph);
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function r(a, direction, b) {
  return new Rule(a, direction, b);
}

function listToString(list) {
  return "[" + list.map(String).join(", ") + "]";
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function runTests() {
  const ruleSets = [
    [r("A", "N", "B"), r("B", "NE", "C"), r("C", "N", "A")],
    [r("A", "NW", "B"), r("A", "N", "B")],
    [r("A", "N", "B"), r("A", "N", "B")], // duplicate rule, no contradiction
    [r("A", "N", "B"), r("B", "N", "A")], // direct 2-cycle: A>B and B>A on the y-axis
    [r("A", "E", "B"), r("B", "E", "C")], // transitive chain, no contradiction
    [], // no rules at all
  ];
  const expected = [false, true, true, false, true, true];
  for (let i = 0; i < ruleSets.length; i++) {
    let result;
    try {
      result = rulesAreValid(ruleSets[i]);
    } catch (e) {
      result = "threw " + e;
    }
    check(i + 1, result === expected[i], "rules=" + listToString(ruleSets[i]) + " | Expected: " + expected[i] + ", Got: " + result);
  }

  // Extra checks.
  let number = ruleSets.length;

  number++;
  check(
    number,
    rulesAreValid([r("A", "N", "B"), r("B", "E", "A")]) && !rulesAreValid([r("A", "NE", "B"), r("B", "NW", "A")]),
    "the two axes are independent: A N B + B E A is fine, A NE B + B NW A contradicts on the y-axis"
  );

  number++;
  check(
    number,
    !rulesAreValid([r("A", "N", "A")]) && !rulesAreValid([r("A", "SW", "B"), r("B", "SW", "A")]),
    "a point north of itself, and mutual southwest rules, are contradictions"
  );

  number++;
  check(number, throwsError(() => rulesAreValid([r("A", "UP", "B")]), NoSuchElementError), "an unknown direction name throws NoSuchElementError");

  number++;
  const chain = [];
  for (let i = 0; i < 100000; i++) {
    chain.push(new Rule(i, "N", i + 1));
  }
  const chainValid = rulesAreValid(chain);
  chain.push(new Rule(100000, "N", 0));
  check(number, chainValid && !rulesAreValid(chain), "a 100000-rule chain is valid, and closing it into a ring is not (no recursion)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
