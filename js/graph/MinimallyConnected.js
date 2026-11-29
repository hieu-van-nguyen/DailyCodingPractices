/*
 * This problem was asked by Facebook.
 *
 * A graph is minimally-connected if it is connected and there is no edge
 * that can be removed while still leaving the graph connected. For example,
 * any binary tree is minimally-connected.
 *
 * Given an undirected graph, check if the graph is minimally-connected. You
 * can choose to represent the graph as either an adjacency matrix or
 * adjacency list.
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

/**
 * Distinct undirected edges and the full vertex set of an adjacency list. Vertices may be any Map-key values
 * (numbers, strings, even a mix: 1 and "1" are different vertices). Each edge is stored under an order-independent
 * key built from per-vertex ids, as [u, v] (u === v for a self-loop).
 */
function edgeSet(graph) {
  const vertices = new Set(graph.keys());
  const ids = new Map();
  const idOf = (x) => {
    if (!ids.has(x)) ids.set(x, ids.size);
    return ids.get(x);
  };
  const edges = new Map();
  for (const [u, neighbours] of graph) {
    for (const v of neighbours) {
      vertices.add(v);
      const iu = idOf(u);
      const iv = idOf(v);
      edges.set(Math.min(iu, iv) + "," + Math.max(iu, iv), [u, v]);
    }
  }
  return { vertices, edges };
}

function isConnected(vertices, edges) {
  if (vertices.size === 0) {
    return false;
  }
  const adjacency = new Map();
  for (const v of vertices) {
    adjacency.set(v, []);
  }
  for (const [u, v] of edges.values()) {
    adjacency.get(u).push(v);
    adjacency.get(v).push(u);
  }

  const start = vertices.values().next().value;
  const seen = new Set();
  seen.add(start);
  const stack = [start];
  while (stack.length > 0) {
    for (const neighbour of adjacency.get(stack.pop())) {
      if (!seen.has(neighbour)) {
        seen.add(neighbour);
        stack.push(neighbour);
      }
    }
  }
  return seen.size === vertices.size;
}

/**
 * A connected graph on n vertices has at least n - 1 edges, and it is minimally connected exactly when it has
 * exactly n - 1, i.e. when it is a tree: with any extra edge there is a cycle, and an edge on a cycle can be
 * removed without disconnecting anything; with exactly n - 1 every edge is a bridge. So: count distinct edges,
 * require n - 1, then check connectivity with an iterative DFS.
 *
 * graph is an adjacency list (Map of vertex -> neighbours) of an undirected graph (listing an edge from either
 * end or both is fine; duplicates are collapsed). A self-loop is an extra edge, so it makes the graph not
 * minimally connected. A graph with no vertices is treated as not connected.
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
function isMinimallyConnected(graph) {
  const es = edgeSet(graph);
  if (es.edges.size !== es.vertices.size - 1) {
    return false;
  }
  return isConnected(es.vertices, es.edges);
}

/** The same check for a symmetric 0/1 adjacency matrix. */
function isMinimallyConnectedMatrix(matrix) {
  const graph = new Map();
  for (let i = 0; i < matrix.length; i++) {
    const neighbours = [];
    for (let j = 0; j < matrix[i].length; j++) {
      if (matrix[i][j] !== 0) {
        neighbours.push(j);
      }
    }
    graph.set(i, neighbours);
  }
  return isMinimallyConnected(graph);
}

/** Oracle straight from the definition: connected, and removing any single edge disconnects it. */
function isMinimallyConnectedByDefinition(graph) {
  const es = edgeSet(graph);
  if (!isConnected(es.vertices, es.edges)) {
    return false;
  }
  for (const key of es.edges.keys()) {
    const without = new Map(es.edges);
    without.delete(key);
    if (isConnected(es.vertices, without)) {
      return false;
    }
  }
  return true;
}

/** Builds a heterogeneous-looking fixture map from alternating key / neighbour-list arguments. */
function mapOf(...pairs) {
  const m = new Map();
  for (let i = 0; i < pairs.length; i += 2) {
    m.set(pairs[i], pairs[i + 1]);
  }
  return m;
}

function fmt(x) {
  if (Array.isArray(x)) return "[" + x.map(fmt).join(", ") + "]";
  if (x instanceof Map) return "{" + [...x].map(([k, v]) => `${k}=${fmt(v)}`).join(", ") + "}";
  if (x instanceof Set) return "[" + [...x].map(fmt).join(", ") + "]";
  return String(x);
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const names = [];
  const graphs = [];
  const expecteds = [];

  names.push("binary tree");
  graphs.push(mapOf(1, [2, 3], 2, [4, 5], 3, [], 4, [], 5, []));
  expecteds.push(true);
  names.push("path");
  graphs.push(mapOf("a", ["b"], "b", ["c"]));
  expecteds.push(true);
  names.push("triangle (cycle)");
  graphs.push(mapOf(1, [2, 3], 2, [3]));
  expecteds.push(false);
  names.push("disconnected");
  graphs.push(mapOf(1, [2], 3, [4]));
  expecteds.push(false);
  names.push("single vertex");
  graphs.push(mapOf(1, []));
  expecteds.push(true);
  names.push("two isolated vertices");
  graphs.push(mapOf(1, [], 2, []));
  expecteds.push(false);
  names.push("empty graph");
  graphs.push(mapOf());
  expecteds.push(false);
  names.push("cycle plus a tail");
  graphs.push(mapOf(1, [2], 2, [3], 3, [1, 4]));
  expecteds.push(false);
  names.push("edge listed from both ends");
  graphs.push(mapOf(1, [2], 2, [1]));
  expecteds.push(true);
  names.push("self-loop on a single vertex");
  graphs.push(mapOf(1, [1]));
  expecteds.push(false);
  names.push("connected with a cycle but n-1 edges is impossible; 4-cycle");
  graphs.push(mapOf(1, [2], 2, [3], 3, [4], 4, [1]));
  expecteds.push(false);

  for (let i = 0; i < names.length; i++) {
    const result = isMinimallyConnected(graphs[i]);
    check(i + 1, result === expecteds[i], names[i] + " | Expected: " + expecteds[i] + ", Got: " + result);
  }

  let testNumber = names.length + 1;
  const matrixTree = [[0, 1, 0], [1, 0, 1], [0, 1, 0]];
  const matrixCycle = [[0, 1, 1], [1, 0, 1], [1, 1, 0]];
  check(testNumber, isMinimallyConnectedMatrix(matrixTree) && !isMinimallyConnectedMatrix(matrixCycle),
    "adjacency matrix: path is minimal, triangle is not");

  testNumber++;
  const rng = new SeededRandom(5);
  const disagreements = [];
  const seen = new Set();
  for (let round = 0; round < 600; round++) {
    const n = 1 + rng.nextInt(6);
    const graph = new Map();
    for (let v = 0; v < n; v++) {
      graph.set(v, []);
    }
    for (let u = 0; u < n; u++) {
      for (let v = u + 1; v < n; v++) {
        if (rng.nextDouble() < 0.35) {
          graph.get(u).push(v);
        }
      }
    }
    const fast = isMinimallyConnected(graph);
    seen.add(fast);
    if (fast !== isMinimallyConnectedByDefinition(graph)) {
      disagreements.push(graph);
    }
  }
  check(testNumber, disagreements.length === 0 && seen.size === 2, "600 seeded random graphs match the "
    + "remove-any-edge definition (both outcomes occur) | Bad: "
    + fmt(disagreements.slice(0, 2)) + ", outcomes: " + fmt(seen));

  if (failures > 0) process.exitCode = 1;
}

runTests();
