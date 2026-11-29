/*
 * This problem was asked by Microsoft.
 *
 * The transitive closure of a graph is a measure of which vertices are
 * reachable from other vertices. It can be represented as a matrix M, where
 * M[i][j] == 1 if there is a path between vertices i and j, and otherwise 0.
 *
 * For example, suppose we are given the following graph in adjacency list
 * form:
 *
 * int[][] graph = {
 *     {0, 1, 3},
 *     {1, 2},
 *     {2},
 *     {3}
 * };
 *
 * The transitive closure of this graph would be:
 *
 * [1, 1, 1, 1]
 * [0, 1, 1, 0]
 * [0, 0, 1, 0]
 * [0, 0, 0, 1]
 *
 * Given a graph, find its transitive closure.
 */

"use strict";

const { isDeepStrictEqual } = require("node:util");

/**
 * Search from every vertex. graph[i] lists the vertices that vertex i has a (directed) edge to; a
 * breadth-first search from i marks everything reachable from it, and that set is row i of the matrix. Every
 * vertex reaches itself (the prompt's matrix has 1s on the diagonal, whether or not the adjacency list
 * mentions a self-loop), so the closure is the reflexive-transitive one. Neighbour indices outside 0..n-1
 * raise RangeError.
 *
 * Time Complexity: O(V * (V + E))
 * Space Complexity: O(V^2) for the matrix
 */
function transitiveClosure(graph) {
  const n = graph.length;
  for (const neighbours of graph) {
    for (const v of neighbours) {
      if (v < 0 || v >= n) {
        throw new RangeError(`vertex ${v} is outside 0..${n - 1}`);
      }
    }
  }

  const closure = new Array(n);
  for (let start = 0; start < n; start++) {
    const seen = new Array(n).fill(0);
    seen[start] = 1;
    const queue = [start];
    let head = 0;
    while (head < queue.length) {
      const u = queue[head++];
      for (const v of graph[u]) {
        if (seen[v] === 0) {
          seen[v] = 1;
          queue.push(v);
        }
      }
    }
    closure[start] = seen;
  }
  return closure;
}

/**
 * Independent method (Warshall's algorithm): allow one more vertex k at a time as an intermediate stop, so
 * reach[i][j] becomes true if i reaches k and k reaches j.
 *
 * Time Complexity: O(V^3)
 * Space Complexity: O(V^2)
 */
function transitiveClosureWarshall(graph) {
  const n = graph.length;
  const reach = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    reach[i][i] = 1;
  }
  for (let u = 0; u < n; u++) {
    for (const v of graph[u]) {
      reach[u][v] = 1;
    }
  }
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) {
      if (reach[i][k] !== 0) {
        for (let j = 0; j < n; j++) {
          if (reach[k][j] !== 0) {
            reach[i][j] = 1;
          }
        }
      }
    }
  }
  return reach;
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

function str(matrix) {
  return "[" + matrix.map((row) => "[" + row.join(", ") + "]").join(", ") + "]";
}

function runTests() {
  const graph = [[0, 1, 3], [1, 2], [2], [3]];
  let expected = [[1, 1, 1, 1],
                  [0, 1, 1, 0],
                  [0, 0, 1, 0],
                  [0, 0, 0, 1]];
  let result = transitiveClosure(graph);
  check(1, isDeepStrictEqual(result, expected), `prompt example | Got: ${str(result)}`);

  check(2, isDeepStrictEqual(transitiveClosure([]), []), "empty graph");
  check(3, isDeepStrictEqual(transitiveClosure([[]]), [[1]]), "one vertex reaches itself");

  result = transitiveClosure([[1], [2], [3], []]);
  expected = [[1, 1, 1, 1], [0, 1, 1, 1], [0, 0, 1, 1], [0, 0, 0, 1]];
  check(4, isDeepStrictEqual(result, expected), `a path 0 -> 1 -> 2 -> 3 reaches forward only | Got: ${str(result)}`);

  result = transitiveClosure([[1], [2], [0]]);
  check(5, isDeepStrictEqual(result, [[1, 1, 1], [1, 1, 1], [1, 1, 1]]),
    `a cycle makes everything reach everything | Got: ${str(result)}`);

  result = transitiveClosure([[1], [0], [3], [2]]);
  expected = [[1, 1, 0, 0], [1, 1, 0, 0], [0, 0, 1, 1], [0, 0, 1, 1]];
  check(6, isDeepStrictEqual(result, expected), `two separate components | Got: ${str(result)}`);

  const raised = throwsError(() => transitiveClosure([[1], [5]]), RangeError);
  check(7, raised, "neighbour out of range raises RangeError");

  const rng = new Random(74);
  let bad = 0;
  let firstBad = "";
  for (let round = 0; round < 400; round++) {
    const n = rng.nextInt(9);
    const random = new Array(n);
    for (let i = 0; i < n; i++) {
      random[i] = new Array(rng.nextInt(3)).fill(0);
      for (let j = 0; j < random[i].length; j++) {
        random[i][j] = rng.nextInt(n);
      }
    }
    if (!isDeepStrictEqual(transitiveClosure(random), transitiveClosureWarshall(random))) {
      if (bad === 0) {
        firstBad = str(random);
      }
      bad++;
    }
  }
  check(8, bad === 0, `400 seeded random graphs: the search per vertex equals Warshall's algorithm | Bad: ${bad} ${firstBad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
