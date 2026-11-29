/*
 * This problem was asked by Yahoo.
 *
 * Write an algorithm that computes the reversal of a directed graph. For
 * example, if a graph consists of A -> B -> C, it should become A <- B <- C
 */

"use strict";

/**
 * Every edge u -> v becomes v -> u. Walk each adjacency list once and append u to v's list in the new graph.
 * Every vertex that appears anywhere (as a source or only as a target) is a key of the result, possibly with
 * an empty list, so no vertex is lost. Parallel edges are preserved, and the input graph is not modified.
 *
 * `graph` is an adjacency list Map {vertex: successors}.
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
function reverseGraph(graph) {
  const reversed = new Map();
  for (const u of graph.keys()) {
    reversed.set(u, []);
  }
  for (const [u, successors] of graph) {
    for (const v of successors) {
      if (!reversed.has(v)) {
        reversed.set(v, []);
      }
      reversed.get(v).push(u);
    }
  }
  return reversed;
}

/** Counts how many times each (u, v) edge occurs. Keys are the string `${typeof u}:${u}->${typeof v}:${v}`. */
function edgeMultiset(graph) {
  const counts = new Map();
  for (const [u, successors] of graph) {
    for (const v of successors) {
      const key = edgeKey(u, v);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
  }
  return counts;
}

function edgeKey(u, v) {
  return `${typeof u}:${u}->${typeof v}:${v}`;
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

/** Insertion-ordered graph literal, so successor order is deterministic. */
function graphOf(...entries) {
  return new Map(entries);
}

/** Structural equality of two graphs: same keys in the same order, same successor lists. */
function graphEquals(a, b) {
  if (a.size !== b.size) return false;
  const ka = Array.from(a.keys());
  const kb = Array.from(b.keys());
  for (let i = 0; i < ka.length; i++) {
    if (ka[i] !== kb[i]) return false;
    const la = a.get(ka[i]);
    const lb = b.get(kb[i]);
    if (la.length !== lb.length || !la.every((x, j) => x === lb[j])) return false;
  }
  return true;
}

function mapEquals(a, b) {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) {
    if (!b.has(k) || b.get(k) !== v) return false;
  }
  return true;
}

function show(graph) {
  return "{" + Array.from(graph, ([k, v]) => `${k}=[${v.join(", ")}]`).join(", ") + "}";
}

function runTests() {
  // A -> B -> C becomes A <- B <- C, i.e. B -> A and C -> B.
  const result = reverseGraph(graphOf(["A", ["B"]], ["B", ["C"]], ["C", []]));
  const expected = graphOf(["A", []], ["B", ["A"]], ["C", ["B"]]);
  check(1, graphEquals(result, expected), `prompt example | Expected: ${show(expected)}, Got: ${show(result)}`);

  check(2, reverseGraph(new Map()).size === 0, "empty graph");

  const onlyTarget = reverseGraph(graphOf(["A", ["B"]]));
  check(3, graphEquals(onlyTarget, graphOf(["A", []], ["B", ["A"]])),
    `a vertex that is only a target is kept | Got: ${show(onlyTarget)}`);

  const cycle = reverseGraph(graphOf([1, [2, 3]], [2, [3]], [3, [1]]));
  const cycleExpected = graphOf([1, [3]], [2, [1]], [3, [1, 2]]);
  check(4, graphEquals(cycle, cycleExpected), `cycle with a shortcut | Expected: ${show(cycleExpected)}, Got: ${show(cycle)}`);

  const loop = reverseGraph(graphOf([1, [1]]));
  check(5, graphEquals(loop, graphOf([1, [1]])), `self-loop is its own reverse | Got: ${show(loop)}`);

  const parallel = reverseGraph(graphOf([1, [2, 2]]));
  check(6, graphEquals(parallel, graphOf([1, []], [2, [1, 1]])), `parallel edges are preserved | Got: ${show(parallel)}`);

  const original = graphOf(["A", ["B", "C"]], ["B", ["C"]]);
  const snapshot = new Map();
  for (const [k, v] of original) {
    snapshot.set(k, v.slice());
  }
  reverseGraph(original);
  check(7, graphEquals(original, snapshot), "input is not modified");

  const twice = reverseGraph(reverseGraph(original));
  const keys = Array.from(twice.keys()).sort();
  const ok = mapEquals(edgeMultiset(twice), edgeMultiset(original))
    && keys.length === 3 && keys[0] === "A" && keys[1] === "B" && keys[2] === "C";
  check(8, ok, "reversing twice gives back the same edges");

  const rng = new Random(39);
  let bad = 0;
  for (let round = 0; round < 300; round++) {
    const n = rng.nextInt(8);
    const graph = new Map();
    for (let v = 0; v < n; v++) {
      const successors = [];
      const count = rng.nextInt(4);
      for (let k = 0; k < count; k++) {
        successors.push(rng.nextInt(n));
      }
      graph.set(v, successors);
    }
    const flipped = new Map();
    for (const [u, successors] of graph) {
      for (const v of successors) {
        const key = edgeKey(v, u);
        flipped.set(key, (flipped.get(key) || 0) + 1);
      }
    }
    if (!mapEquals(edgeMultiset(reverseGraph(graph)), flipped)) {
      bad++;
    }
  }
  check(9, bad === 0, `300 seeded random graphs: the edge multiset is exactly flipped | Bad: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
