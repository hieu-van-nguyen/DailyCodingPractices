/*
 * This problem was asked by Mozilla.
 *
 * A bridge in a connected (undirected) graph is an edge that, if removed,
 * causes the graph to become disconnected. Find all the bridges in a graph
 */

"use strict";

function compare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** An undirected edge between two vertices (Python: a (u, v) tuple). */
class Edge {
  constructor(u, v) {
    this.u = u;
    this.v = v;
  }

  /** The same edge written as (smaller, larger). */
  ordered() {
    return compare(this.u, this.v) <= 0 ? this : new Edge(this.v, this.u);
  }

  compareTo(other) {
    const byFirst = compare(this.u, other.u);
    return byFirst !== 0 ? byFirst : compare(this.v, other.v);
  }

  equals(other) {
    return other instanceof Edge && this.u === other.u && this.v === other.v;
  }

  toString() {
    return "(" + this.u + ", " + this.v + ")";
  }
}

/**
 * Tarjan's bridge-finding algorithm with a depth-first search that records, for every vertex v, its
 * discovery time and low[v]: the earliest discovery time reachable from v's subtree using tree edges
 * and at most one back edge. A tree edge (parent, v) is a bridge exactly when low[v] > discovery[parent],
 * i.e. nothing in v's subtree can reach parent or above except through that edge. Edges are tracked by
 * their position in the input, so two parallel edges between the same pair are correctly not bridges (the
 * second one is a way around the first), and self-loops are ignored. The DFS uses an explicit stack, so
 * long paths cannot overflow the call stack.
 *
 * edges is an Array of undirected Edge objects. The graph need not be connected: bridges are reported for
 * every component. The result is a sorted Array of edges written (smaller, larger).
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
function findBridges(edges) {
  const id = new Map();
  const names = [];
  const adjacency = []; // per vertex: [neighbour, edge index]
  for (let index = 0; index < edges.length; index++) {
    const edge = edges[index];
    const u = vertexId(edge.u, id, names, adjacency);
    const v = vertexId(edge.v, id, names, adjacency);
    if (u !== v) {
      adjacency[u].push([v, index]);
      adjacency[v].push([u, index]);
    }
  }

  const n = names.length;
  const discovery = new Array(n).fill(-1);
  const low = new Array(n).fill(0);
  const bridges = [];
  let clock = 0;

  const stackVertex = new Array(n).fill(0);
  const stackArrivalEdge = new Array(n).fill(0);
  const stackPosition = new Array(n).fill(0); // next neighbour to look at (the "iterator")

  for (let root = 0; root < n; root++) {
    if (discovery[root] !== -1) {
      continue;
    }
    discovery[root] = low[root] = clock++;
    stackVertex[0] = root;
    stackArrivalEdge[0] = -1;
    stackPosition[0] = 0;
    let top = 1;
    while (top > 0) {
      const vertex = stackVertex[top - 1];
      const arrivalEdge = stackArrivalEdge[top - 1];
      const neighbours = adjacency[vertex];
      let advanced = false;
      while (stackPosition[top - 1] < neighbours.length) {
        const entry = neighbours[stackPosition[top - 1]++];
        const neighbour = entry[0];
        const edgeIndex = entry[1];
        if (edgeIndex === arrivalEdge) {
          continue;
        }
        if (discovery[neighbour] !== -1) {
          low[vertex] = Math.min(low[vertex], discovery[neighbour]); // a back edge
        } else {
          discovery[neighbour] = low[neighbour] = clock++;
          stackVertex[top] = neighbour;
          stackArrivalEdge[top] = edgeIndex;
          stackPosition[top] = 0;
          top++;
          advanced = true;
          break;
        }
      }
      if (advanced) {
        continue;
      }
      top--;
      if (top > 0) {
        const parent = stackVertex[top - 1];
        low[parent] = Math.min(low[parent], low[vertex]);
        if (low[vertex] > discovery[parent]) {
          bridges.push(new Edge(names[parent], names[vertex]).ordered());
        }
      }
    }
  }
  bridges.sort((a, b) => a.compareTo(b));
  return bridges;
}

function vertexId(vertex, id, names, adjacency) {
  const existing = id.get(vertex);
  if (existing !== undefined) {
    return existing;
  }
  const created = names.length;
  id.set(vertex, created);
  names.push(vertex);
  adjacency.push([]);
  return created;
}

/** Number of connected components over the vertices of `all`, using only the edges of `used`. */
function components(all, used) {
  const index = new Map();
  for (const edge of all) {
    if (!index.has(edge.u)) index.set(edge.u, index.size);
    if (!index.has(edge.v)) index.set(edge.v, index.size);
  }
  const parent = [];
  for (let i = 0; i < index.size; i++) {
    parent.push(i);
  }
  for (const edge of used) {
    parent[find(parent, index.get(edge.u))] = find(parent, index.get(edge.v));
  }
  let count = 0;
  for (let i = 0; i < parent.length; i++) {
    if (find(parent, i) === i) {
      count++;
    }
  }
  return count;
}

function find(parent, v) {
  while (parent[v] !== v) {
    parent[v] = parent[parent[v]];
    v = parent[v];
  }
  return v;
}

/** Independent oracle: an edge is a bridge if deleting it increases the number of connected components. */
function findBridgesByRemoval(edges) {
  const base = components(edges, edges);
  const result = [];
  for (let i = 0; i < edges.length; i++) {
    const edge = edges[i];
    if (edge.u === edge.v) {
      continue;
    }
    const without = edges.slice(0, i).concat(edges.slice(i + 1));
    if (components(edges, without) > base) {
      result.push(edge.ordered());
    }
  }
  result.sort((a, b) => a.compareTo(b));
  return result;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Small seeded PRNG (mulberry32); Java's Random streams cannot be reproduced. */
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

function listsEqual(a, b) {
  return a.length === b.length && a.every((e, i) => e.equals(b[i]));
}

function listToString(list) {
  return "[" + list.map(String).join(", ") + "]";
}

/** edges(1, 2, 2, 3) is the edge list [(1, 2), (2, 3)]. */
function edges(...endpoints) {
  const result = [];
  for (let i = 0; i + 1 < endpoints.length; i += 2) {
    result.push(new Edge(endpoints[i], endpoints[i + 1]));
  }
  return result;
}

function runCase(number, name, edgeList, expected) {
  const result = findBridges(edgeList);
  check(number, listsEqual(result, expected), name + " | Expected: " + listToString(expected) + ", Got: " + listToString(result));
}

function runTests() {
  const pathLetters = edges("A", "B", "B", "C");
  const letterResult = findBridges(pathLetters);
  check(1, listsEqual(letterResult, pathLetters), "path A-B-C: every edge is a bridge | Expected: " + listToString(pathLetters)
    + ", Got: " + listToString(letterResult));
  runCase(2, "triangle: no bridges", edges(1, 2, 2, 3, 3, 1), edges());
  runCase(3, "triangle with a tail", edges(1, 2, 2, 3, 3, 1, 3, 4), edges(3, 4));
  runCase(4, "two triangles joined by one edge", edges(1, 2, 2, 3, 3, 1, 3, 4, 4, 5, 5, 6, 6, 4), edges(3, 4));
  runCase(5, "a tree: all edges", edges(1, 2, 1, 3, 3, 4, 3, 5), edges(1, 2, 1, 3, 3, 4, 3, 5));
  runCase(6, "parallel edges are not bridges", edges(1, 2, 1, 2, 2, 3), edges(2, 3));
  runCase(7, "self-loops are ignored", edges(1, 1, 1, 2), edges(1, 2));
  runCase(8, "empty graph", edges(), edges());
  runCase(9, "two components", edges(1, 2, 3, 4, 4, 5, 5, 3), edges(1, 2));
  runCase(10, "square with a diagonal: none", edges(1, 2, 2, 3, 3, 4, 4, 1, 1, 3), edges());

  let number = 10;
  number++;
  const path = [];
  for (let i = 0; i < 5000; i++) {
    path.push(new Edge(i, i + 1));
  }
  check(number, listsEqual(findBridges(path), path), "a 5000-edge path is handled without recursion");

  number++;
  const rng = new Random(92);
  const bad = [];
  let withBridges = 0;
  let without = 0;
  for (let round = 0; round < 500; round++) {
    const n = 1 + rng.nextInt(8);
    const graph = [];
    const count = rng.nextInt(13);
    for (let i = 0; i < count; i++) {
      graph.push(new Edge(rng.nextInt(n), rng.nextInt(n)));
    }
    const result = findBridges(graph);
    if (result.length === 0) {
      without++;
    } else {
      withBridges++;
    }
    if (!listsEqual(result, findBridgesByRemoval(graph))) {
      bad.push(graph);
    }
  }
  const ok = bad.length === 0 && withBridges > 50 && without > 50;
  check(number, ok, "500 seeded random multigraphs match 'remove each edge and count components' (" + withBridges
    + " with bridges, " + without + " without) | Bad: " + (bad.length === 0 ? "[]" : listToString(bad[0])));

  number++;
  const reversed = edges(2, 1, 3, 2);
  check(number, listsEqual(findBridges(reversed), edges(1, 2, 2, 3)),
    "edges given as (larger, smaller) are reported as (smaller, larger)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
