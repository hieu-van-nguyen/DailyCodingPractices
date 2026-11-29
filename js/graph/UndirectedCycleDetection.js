/*
 * This problem was asked by Pandora.
 *
 * Given an undirected graph, determine if it contains a cycle.
 */

"use strict";

/** An undirected edge between two vertices (u === v is a self-loop). */
class Edge {
  constructor(u, v) {
    this.u = u;
    this.v = v;
  }

  toString() {
    return `Edge[u=${this.u}, v=${this.v}]`;
  }
}

/**
 * Iterative depth-first search over an edge list. Walking from a vertex, any edge that leads to an
 * already-visited vertex, other than the very edge we arrived by, closes a cycle. Edges are identified by
 * their position in the list rather than by their endpoints, so that
 * - two parallel edges between the same vertices ARE a cycle (the second is a different edge from the one
 *   arrived by), and
 * - a self-loop (u, u) IS a cycle.
 * Each connected component is searched separately.
 *
 * (The graph is given as edges rather than an adjacency list, because an adjacency list cannot tell one
 * friendship listed twice from two real parallel edges. edgesFromAdjacency converts a symmetric
 * adjacency list, treating a repeated pair as one edge.)
 *
 * Vertices may be any values usable as Map keys by identity (numbers, strings).
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
function hasCycle(edges) {
  const adjacency = new Map();
  const addArc = (from, to, edgeIndex) => {
    if (!adjacency.has(from)) {
      adjacency.set(from, []);
    }
    adjacency.get(from).push({ to, edgeIndex });
  };
  for (let index = 0; index < edges.length; index++) {
    const u = edges[index].u;
    const v = edges[index].v;
    if (u === v) {
      return true;
    }
    addArc(u, v, index);
    addArc(v, u, index);
  }

  const visited = new Set();
  for (const root of adjacency.keys()) {
    if (visited.has(root)) {
      continue;
    }
    visited.add(root);
    const stack = [{ vertex: root, arrivalEdge: -1 }]; // (vertex, edge used to reach it)
    while (stack.length > 0) {
      const current = stack.pop();
      for (const arc of adjacency.get(current.vertex)) {
        if (arc.edgeIndex === current.arrivalEdge) {
          continue;
        }
        if (visited.has(arc.to)) {
          return true;
        }
        visited.add(arc.to);
        stack.push({ vertex: arc.to, arrivalEdge: arc.edgeIndex });
      }
    }
  }
  return false;
}

/** Key for an ordered pair of vertices that keeps 1 and "1" apart. */
function pairKey(u, v) {
  return JSON.stringify([typeof u, u, typeof v, v]);
}

/**
 * Turns a Map {vertex to neighbours} into an edge list. In an undirected graph every edge appears at both
 * ends (u lists v and v lists u), so the mirrored entries collapse into one edge: between two different
 * vertices the multiplicity is the larger of the two directed counts (listing a pair twice from the same
 * side means two parallel edges). A vertex listing itself is a self-loop, once per listing.
 */
function edgesFromAdjacency(graph) {
  const counts = new Map(); // pairKey -> { u, v, count }, insertion ordered
  for (const [u, neighbours] of graph) {
    for (const v of neighbours) {
      const key = pairKey(u, v);
      if (counts.has(key)) {
        counts.get(key).count++;
      } else {
        counts.set(key, { u, v, count: 1 });
      }
    }
  }
  const edges = [];
  const done = new Set();
  for (const { u, v, count } of counts.values()) {
    if (u === v) {
      for (let i = 0; i < count; i++) {
        edges.push(new Edge(u, v));
      }
      continue;
    }
    if (done.has(pairKey(u, v))) {
      continue;
    }
    done.add(pairKey(u, v));
    done.add(pairKey(v, u));
    const mirrored = counts.get(pairKey(v, u));
    const multiplicity = Math.max(count, mirrored ? mirrored.count : 0);
    for (let i = 0; i < multiplicity; i++) {
      edges.push(new Edge(u, v));
    }
  }
  return edges;
}

/**
 * Independent oracle: a graph is a forest exactly when E = V - C (edges = vertices - components); any extra
 * edge, including a parallel edge or a self-loop, means a cycle. Components come from union-find.
 */
function hasCycleByCounting(edges) {
  const parent = new Map();
  for (const edge of edges) {
    const rootU = find(parent, edge.u);
    const rootV = find(parent, edge.v);
    parent.set(rootU, rootV);
  }
  const vertices = new Set();
  for (const edge of edges) {
    vertices.add(edge.u);
    vertices.add(edge.v);
  }
  const roots = new Set();
  for (const v of vertices) {
    roots.add(find(parent, v));
  }
  return edges.length > vertices.size - roots.size;
}

function find(parent, start) {
  let v = start;
  if (!parent.has(v)) {
    parent.set(v, v);
  }
  while (parent.get(v) !== v) {
    parent.set(v, parent.get(parent.get(v)));
    v = parent.get(v);
  }
  return v;
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextInt32() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextDouble() {
    return this.nextInt32() / 4294967296;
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

/** Edge list from flat pairs: ints(1, 2, 2, 3) is [(1, 2), (2, 3)]. */
function ints(...flat) {
  const edges = [];
  for (let i = 0; i < flat.length; i += 2) {
    edges.push(new Edge(flat[i], flat[i + 1]));
  }
  return edges;
}

let testNumber = 0;

function expect(name, result, expected) {
  testNumber++;
  check(testNumber, result === expected, `${name} | Expected: ${expected}, Got: ${result}`);
}

function runTests() {
  expect("empty graph", hasCycle(ints()), false);
  expect("single edge", hasCycle(ints(1, 2)), false);
  expect("path", hasCycle(ints(1, 2, 2, 3, 3, 4)), false);
  expect("triangle", hasCycle(ints(1, 2, 2, 3, 3, 1)), true);
  expect("tree", hasCycle(ints(1, 2, 1, 3, 2, 4, 2, 5)), false);
  expect("tree plus one edge", hasCycle(ints(1, 2, 1, 3, 2, 4, 2, 5, 4, 5)), true);
  expect("self-loop", hasCycle(ints(1, 1)), true);
  expect("parallel edges", hasCycle(ints(1, 2, 1, 2)), true);
  expect("cycle in the second component", hasCycle(ints(1, 2, 3, 4, 4, 5, 5, 3)), true);
  expect("two separate trees", hasCycle(ints(1, 2, 3, 4)), false);
  const square = [new Edge("a", "b"), new Edge("b", "c"), new Edge("c", "d"), new Edge("d", "a")];
  expect("a 4-cycle", hasCycle(square), true);
  expect("reversed duplicate of the same pair", hasCycle(ints(1, 2, 2, 1)), true);

  testNumber++;
  const mirrored = new Map([[0, [1, 2]], [1, [0, 3]], [2, [0]], [3, [1]]]);
  const cyclic = new Map([[0, [1, 2]], [1, [0, 2]], [2, [0, 1]]]);
  const adjacencyOk = !hasCycle(edgesFromAdjacency(mirrored)) && hasCycle(edgesFromAdjacency(cyclic))
    && edgesFromAdjacency(mirrored).length === 3 && edgesFromAdjacency(cyclic).length === 3;
  check(testNumber, adjacencyOk,
    "adjacency-list input: mirrored entries are one edge (a tree is acyclic), a triangle is a cycle");

  testNumber++;
  const rng = new Random(103);
  let bad = 0;
  let cyclicCount = 0;
  let acyclicCount = 0;
  let firstBad = "";
  for (let round = 0; round < 1500; round++) {
    const n = 1 + rng.nextInt(8);
    const count = rng.nextInt(9);
    const edges = [];
    for (let i = 0; i < count; i++) {
      edges.push(new Edge(rng.nextInt(n), rng.nextInt(n)));
    }
    const result = hasCycle(edges);
    if (result) {
      cyclicCount++;
    } else {
      acyclicCount++;
    }
    if (result !== hasCycleByCounting(edges)) {
      if (bad === 0) {
        firstBad = "[" + edges.join(", ") + "]";
      }
      bad++;
    }
  }
  check(testNumber, bad === 0 && cyclicCount > 100 && acyclicCount > 100,
    "1500 seeded random multigraphs match the E > V - C oracle (" + cyclicCount + " cyclic, " + acyclicCount
    + " acyclic) | Bad: " + bad + " " + firstBad);

  testNumber++;
  const path = [];
  for (let i = 0; i < 100000; i++) {
    path.push(new Edge(i, i + 1));
  }
  const pathAcyclic = !hasCycle(path);
  const ring = path.slice();
  ring.push(new Edge(100000, 0));
  check(testNumber, pathAcyclic && hasCycle(ring),
    "a 100000-edge path, then closed into a ring (no recursion)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
