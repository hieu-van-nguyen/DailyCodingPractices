/*
 * This problem was asked by Microsoft.
 *
 * Recall that the minimum spanning tree is the subset of edges of a tree
 * that connect all its vertices with the smallest possible total edge
 * weight. Given an undirected graph with weighted edges, compute the
 * maximum weight spanning tree
 */

"use strict";

/** Seeded PRNG (mulberry32) standing in for java.util.Random(seed). */
class SeededRandom {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  next32() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextInt(bound) {
    return Math.floor((this.next32() / 4294967296) * bound);
  }

  nextDouble() {
    return this.next32() / 4294967296;
  }

  nextBoolean() {
    return this.nextInt(2) === 1;
  }
}

/** An undirected weighted edge (u, v, weight). */
class Edge {
  constructor(u, v, weight) {
    this.u = u;
    this.v = v;
    this.weight = weight;
  }

  equals(other) {
    return other instanceof Edge && this.u === other.u && this.v === other.v && this.weight === other.weight;
  }

  toString() {
    return `Edge[u=${this.u}, v=${this.v}, weight=${this.weight}]`;
  }
}

/** The total weight and the chosen edges, in the order chosen (Python's (total_weight, chosen_edges) tuple). */
class Result {
  constructor(total, chosen) {
    this.total = total;
    this.chosen = chosen;
  }
}

/** Number addition that throws RangeError when the result is not an exactly representable integer (Math.addExact). */
function addExact(a, b) {
  const sum = a + b;
  if (!Number.isSafeInteger(sum)) {
    throw new RangeError("integer overflow");
  }
  return sum;
}

/**
 * Kruskal's algorithm run from the heaviest edge down: sort the edges by weight descending and keep an edge
 * exactly when it joins two groups not yet connected (tracked with a union-find structure), skipping edges that
 * would close a cycle. The same exchange argument that makes Kruskal optimal for minimum trees works for maximum
 * ones (it is the minimum spanning tree of the negated weights).
 *
 * edges is a list of (u, v, weight); weights may be negative or equal, parallel edges and self-loops
 * are fine (loops are never chosen). vertices lists extra vertices that have no edges. Returns the total
 * weight and the chosen edges in the order chosen. A graph with one vertex yields (0, []). Throws
 * RangeError if the graph is disconnected, since no spanning tree exists. Weights are
 * integers and the total is accumulated with a safe-integer guard (addExact).
 *
 * Time Complexity: O(E log E)
 * Space Complexity: O(V)
 */
function maximumSpanningTree(edges, vertices = []) {
  const allVertices = new Set(vertices);
  for (const edge of edges) {
    allVertices.add(edge.u);
    allVertices.add(edge.v);
  }

  const parent = new Map();
  for (const v of allVertices) {
    parent.set(v, v);
  }

  const sorted = edges.slice();
  sorted.sort((a, b) => (b.weight < a.weight ? -1 : b.weight > a.weight ? 1 : 0));   // stable, heaviest first

  const chosen = [];
  let total = 0;
  for (const edge of sorted) {
    const rootU = find(parent, edge.u);
    const rootV = find(parent, edge.v);
    if (rootU !== rootV) {
      parent.set(rootU, rootV);
      chosen.push(edge);
      total = addExact(total, edge.weight);
    }
  }

  if (chosen.length !== Math.max(allVertices.size - 1, 0)) {
    throw new RangeError("graph is not connected, so it has no spanning tree");
  }
  return new Result(total, chosen);
}

function find(parent, v) {
  while (parent.get(v) !== v) {
    parent.set(v, parent.get(parent.get(v)));          // path halving
    v = parent.get(v);
  }
  return v;
}

/** Independent oracle: try every set of V - 1 edges, keep those that connect everything. */
function maximumSpanningTreeWeightBruteForce(edges, vertices = []) {
  const allVertices = new Set(vertices);
  for (const edge of edges) {
    allVertices.add(edge.u);
    allVertices.add(edge.v);
  }
  const n = allVertices.size;
  if (n <= 1) {
    return 0;
  }
  const best = [0];
  const found = [false];
  combine(edges, n - 1, 0, [], allVertices, best, found);
  if (!found[0]) {
    throw new RangeError("graph is not connected");
  }
  return best[0];
}

function combine(edges, size, start, subset, vertices, best, found) {
  if (subset.length === size) {
    const reached = new Set();
    reached.add(vertices.values().next().value);
    let grew = true;
    while (grew) {
      grew = false;
      for (const e of subset) {
        if (reached.has(e.u) !== reached.has(e.v)) {
          reached.add(e.u);
          reached.add(e.v);
          grew = true;
        }
      }
    }
    if (reached.size === vertices.size) {
      let weight = 0;
      for (const e of subset) {
        weight += e.weight;
      }
      if (!found[0] || weight > best[0]) {
        best[0] = weight;
        found[0] = true;
      }
    }
    return;
  }
  for (let i = start; i < edges.length; i++) {
    subset.push(edges[i]);
    combine(edges, size, i + 1, subset, vertices, best, found);
    subset.pop();
  }
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function e(u, v, w) {
  return new Edge(u, v, w);
}

/** Formats a list like Java's List.toString. */
function fmt(x) {
  if (Array.isArray(x)) return "[" + x.map(fmt).join(", ") + "]";
  return String(x);
}

function runTests() {
  const r = maximumSpanningTree([e("a", "b", 1), e("b", "c", 2), e("a", "c", 3)]);
  check(1, r.total === 5 && r.chosen.length === 2,
    "triangle keeps the two heaviest edges | Expected: 5, Got: " + r.total + ", " + fmt(r.chosen));

  let ri = maximumSpanningTree([e(1, 2, 10), e(2, 3, 5), e(3, 4, 7), e(1, 4, 2), e(1, 3, 9)]);
  check(2, ri.total === 26, "4 vertices: 10 + 9 + 7 | Expected: 26, Got: " + ri.total + ", " + fmt(ri.chosen));

  const single = maximumSpanningTree([], ["x"]);
  check(3, single.total === 0 && single.chosen.length === 0, "one vertex, no edges");

  ri = maximumSpanningTree([e(1, 2, -4), e(2, 3, -1), e(1, 3, -9)]);
  check(4, ri.total === -5, "all weights negative: the least negative edges win | Expected: -5, Got: " + ri.total);

  ri = maximumSpanningTree([e(1, 1, 100), e(1, 2, 3), e(1, 2, 8)]);
  check(5, ri.total === 8 && ri.chosen.length === 1 && ri.chosen[0].equals(e(1, 2, 8)),
    "self-loops are ignored and the heavier parallel edge wins | Got: " + ri.total + ", " + fmt(ri.chosen));

  const names = ["two components", "an isolated extra vertex"];
  const graphEdges = [[e(1, 2, 5), e(3, 4, 6)], [e(1, 2, 5)]];
  const graphVertices = [[], [9]];
  for (let i = 0; i < 2; i++) {
    if (throwsError(() => maximumSpanningTree(graphEdges[i], graphVertices[i]), RangeError)) {
      check(6 + i, true, names[i] + " raises RangeError");
    } else {
      check(6 + i, false, names[i] + " | Expected: RangeError");
    }
  }

  const rng = new SeededRandom(53);
  let bad = 0;
  let tested = 0;
  let firstBad = null;
  for (let round = 0; round < 300; round++) {
    const n = 1 + rng.nextInt(6);
    const edges = [];
    for (let u = 0; u < n; u++) {
      for (let v = u + 1; v < n; v++) {
        if (rng.nextDouble() < 0.6) {
          edges.push(e(u, v, rng.nextInt(15) - 5));
        }
      }
    }
    const vertices = [];
    for (let v = 0; v < n; v++) {
      vertices.push(v);
    }
    let expected;
    try {
      expected = maximumSpanningTreeWeightBruteForce(edges, vertices);
    } catch (disconnected) {
      if (!(disconnected instanceof RangeError)) throw disconnected;
      continue;                                  // disconnected sample: covered by tests 6 and 7
    }
    tested++;
    const got = maximumSpanningTree(edges, vertices);
    let sum = 0;
    for (const edge of got.chosen) {
      sum += edge.weight;
    }
    if (got.total !== expected || got.chosen.length !== n - 1 || sum !== got.total) {
      bad++;
      if (firstBad === null) {
        firstBad = edges;
      }
    }
  }
  check(8, bad === 0 && tested > 50, tested + " connected random graphs match the exhaustive best tree | Bad: "
    + (firstBad === null ? "null" : fmt(firstBad)));

  if (failures > 0) process.exitCode = 1;
}

runTests();
