/*
 * This problem was asked by Dropbox.
 *
 * Given an undirected graph G, check whether it is bipartite. Recall that a
 * graph is bipartite if its vertices can be divided into two independent
 * sets, U and V, such that no edge connects vertices of the same set
 *
 * (In JavaScript the graph is a Map from vertex to an array of neighbours.)
 */

"use strict";

/**
 * Two-colour the graph with BFS. Colour a start vertex 0, give every neighbour the opposite colour, and fail
 * on an edge whose ends already share a colour, which exposes an odd cycle. Run from every uncoloured vertex
 * so that disconnected graphs are handled; each component is checked on its own. A self-loop joins a vertex
 * to itself and so is never bipartite.
 *
 * `graph` is an adjacency list {vertex: neighbours}. An edge may be listed from one end only;
 * vertices that appear only as neighbours are included. The empty graph is bipartite.
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
function isBipartite(graph) {
  const adjacency = new Map();
  for (const [u, neighbours] of graph) {
    if (!adjacency.has(u)) adjacency.set(u, new Set());
    for (const v of neighbours) {
      adjacency.get(u).add(v);
      if (!adjacency.has(v)) adjacency.set(v, new Set());
      adjacency.get(v).add(u);
    }
  }

  const colour = new Map();
  for (const start of adjacency.keys()) {
    if (colour.has(start)) {
      continue;
    }
    colour.set(start, 0);
    const queue = [start];
    let head = 0;
    while (head < queue.length) {
      const u = queue[head++];
      for (const v of adjacency.get(u)) {
        if (!colour.has(v)) {
          colour.set(v, 1 - colour.get(u));
          queue.push(v);
        } else if (colour.get(v) === colour.get(u)) {
          return false;
        }
      }
    }
  }
  return true;
}

/**
 * Independent oracle: try every assignment of the vertices to two sets (a bitmask over the vertices, so at
 * most 62 vertices).
 */
function isBipartiteBruteForce(graph) {
  const vertexSet = new Set(graph.keys());
  for (const neighbours of graph.values()) {
    for (const v of neighbours) vertexSet.add(v);
  }
  const vertices = Array.from(vertexSet);
  if (vertices.length > 62) {
    throw new RangeError("the brute force supports at most 62 vertices");
  }
  const index = new Map();
  for (let i = 0; i < vertices.length; i++) {
    index.set(vertices[i], i);
  }
  const edges = [];
  for (const [u, neighbours] of graph) {
    for (const v of neighbours) {
      edges.push([BigInt(index.get(u)), BigInt(index.get(v))]);
    }
  }
  // BigInt bitmask: JS Number bit operations are only 32-bit.
  const limit = 1n << BigInt(vertices.length);
  for (let assignment = 0n; assignment < limit; assignment++) {
    let ok = true;
    for (const edge of edges) {
      if (((assignment >> edge[0]) & 1n) === ((assignment >> edge[1]) & 1n)) {
        ok = false;
        break;
      }
    }
    if (ok) {
      return true;
    }
  }
  return false;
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

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Builds a graph from rows [vertex, neighbour, neighbour, ...]; a row holding only a vertex has no neighbours. */
function graphOf(...rows) {
  const graph = new Map();
  for (const row of rows) {
    graph.set(row[0], row.slice(1));
  }
  return graph;
}

function row(...values) {
  return values;
}

function runTests() {
  const names = [
    "empty graph", "single vertex", "one edge", "path", "even cycle (square)", "odd cycle (triangle)", "pentagon",
    "tree", "complete bipartite K2,3", "disconnected: square plus triangle", "disconnected, both bipartite",
    "self-loop", "edge listed from both ends", "odd cycle only found from the far end",
  ];
  const graphs = [
    graphOf(),
    graphOf(row(1)),
    graphOf(row(1, 2)),
    graphOf(row(1, 2), row(2, 3), row(3, 4)),
    graphOf(row(1, 2), row(2, 3), row(3, 4), row(4, 1)),
    graphOf(row(1, 2), row(2, 3), row(3, 1)),
    graphOf(row(1, 2), row(2, 3), row(3, 4), row(4, 5), row(5, 1)),
    graphOf(row(1, 2, 3), row(2, 4, 5), row(3, 6)),
    graphOf(row("a", 1, 2, 3), row("b", 1, 2, 3)),
    graphOf(row(1, 2), row(2, 3), row(3, 4), row(4, 1), row(5, 6), row(6, 7), row(7, 5)),
    graphOf(row(1, 2), row(3, 4)),
    graphOf(row(1, 1)),
    graphOf(row(1, 2), row(2, 1)),
    graphOf(row(1), row(2, 3), row(3, 4), row(4, 2)),
  ];
  const expected = [true, true, true, true, true, false, false, true, true, false, true, false, true, false];

  let number = 0;
  for (let i = 0; i < names.length; i++) {
    number++;
    const result = isBipartite(graphs[i]);
    check(number, result === expected[i], `${names[i]} | Expected: ${expected[i]}, Got: ${result}`);
  }

  number++;
  const rng = new Random(33);
  let bad = 0;
  let sawTrue = false;
  let sawFalse = false;
  for (let round = 0; round < 400; round++) {
    const n = rng.nextInt(8);
    const graph = new Map();
    for (let v = 0; v < n; v++) {
      graph.set(v, []);
    }
    for (let u = 0; u < n; u++) {
      for (let v = u; v < n; v++) {
        if (rng.nextDouble() < 0.25) {
          graph.get(u).push(v);
        }
      }
    }
    const result = isBipartite(graph);
    sawTrue = sawTrue || result;
    sawFalse = sawFalse || !result;
    if (result !== isBipartiteBruteForce(graph)) {
      bad++;
    }
  }
  const ok = bad === 0 && sawTrue && sawFalse;
  check(number, ok, "400 seeded random graphs match the two-set brute force (both outcomes occur) | Bad: " + bad);

  // Extra: a long path (BFS is iterative, so no deep recursion) and the same path closed into an odd cycle.
  number++;
  const path = new Map();
  for (let v = 0; v < 200000; v++) {
    path.set(v, [v + 1]);
  }
  const pathOk = isBipartite(path);
  path.get(199999)[0] = 0; // close 0 - 1 - ... - 199999 - 0: 200000 vertices, an even cycle
  const evenCycle = isBipartite(path);
  path.get(199999)[0] = 1; // 1 - ... - 199999 - 1: 199999 vertices, an odd cycle
  const oddCycle = isBipartite(path);
  check(number, pathOk && evenCycle && !oddCycle, "200000-vertex path / even cycle are bipartite, odd cycle is not");

  if (failures > 0) process.exitCode = 1;
}

runTests();
