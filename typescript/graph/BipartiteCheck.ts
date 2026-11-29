/*
 * This problem was asked by Dropbox.
 *
 * Given an undirected graph G, check whether it is bipartite. Recall that a
 * graph is bipartite if its vertices can be divided into two independent
 * sets, U and V, such that no edge connects vertices of the same set
 *
 * (In TypeScript the graph is a Map from vertex to an array of neighbours.)
 */

export {};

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
function isBipartite<V>(graph: Map<V, readonly V[]>): boolean {
  const adjacency = new Map<V, Set<V>>();
  const adjacencyOf = (u: V): Set<V> => {
    let set = adjacency.get(u);
    if (set === undefined) {
      set = new Set<V>();
      adjacency.set(u, set);
    }
    return set;
  };
  for (const [u, neighbours] of graph) {
    adjacencyOf(u);
    for (const v of neighbours) {
      adjacencyOf(u).add(v);
      adjacencyOf(v).add(u);
    }
  }

  const colour = new Map<V, number>();
  for (const start of adjacency.keys()) {
    if (colour.has(start)) {
      continue;
    }
    colour.set(start, 0);
    const queue: V[] = [start];
    let head = 0;
    while (head < queue.length) {
      const u = queue[head++];
      const colourU = colour.get(u) as number;
      for (const v of adjacencyOf(u)) {
        const colourV = colour.get(v);
        if (colourV === undefined) {
          colour.set(v, 1 - colourU);
          queue.push(v);
        } else if (colourV === colourU) {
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
function isBipartiteBruteForce<V>(graph: Map<V, readonly V[]>): boolean {
  const vertexSet = new Set<V>(graph.keys());
  for (const neighbours of graph.values()) {
    for (const v of neighbours) {
      vertexSet.add(v);
    }
  }
  const vertices: V[] = [...vertexSet];
  if (vertices.length > 62) {
    throw new Error("the brute force supports at most 62 vertices");
  }
  const index = new Map<V, number>();
  for (let i = 0; i < vertices.length; i++) {
    index.set(vertices[i], i);
  }
  const edges: Array<[bigint, bigint]> = [];
  for (const [u, neighbours] of graph) {
    for (const v of neighbours) {
      edges.push([BigInt(index.get(u) as number), BigInt(index.get(v) as number)]);
    }
  }
  const limit = 1n << BigInt(vertices.length);
  for (let assignment = 0n; assignment < limit; assignment++) {
    let ok = true;
    for (const [a, b] of edges) {
      if (((assignment >> a) & 1n) === ((assignment >> b) & 1n)) {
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

type Vertex = number | string;

/** Builds a graph from rows [vertex, neighbour, neighbour, ...]; a row holding only a vertex has no neighbours. */
function graphOf(...rows: Vertex[][]): Map<Vertex, Vertex[]> {
  const graph = new Map<Vertex, Vertex[]>();
  for (const row of rows) {
    graph.set(row[0], row.slice(1));
  }
  return graph;
}

function row(...values: Vertex[]): Vertex[] {
  return values;
}

function main(): void {
  const names: string[] = [
    "empty graph", "single vertex", "one edge", "path", "even cycle (square)", "odd cycle (triangle)", "pentagon",
    "tree", "complete bipartite K2,3", "disconnected: square plus triangle", "disconnected, both bipartite",
    "self-loop", "edge listed from both ends", "odd cycle only found from the far end",
  ];
  const graphs: Array<Map<Vertex, Vertex[]>> = [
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
  const expected: boolean[] = [true, true, true, true, true, false, false, true, true, false, true, false, true, false];

  let number = 0;
  for (let i = 0; i < names.length; i++) {
    number++;
    const result = isBipartite(graphs[i]);
    check(number, result === expected[i], `${names[i]} | Expected: ${expected[i]}, Got: ${result}`);
  }

  number++;
  const rng = mulberry32(33);
  let bad = 0;
  let sawTrue = false;
  let sawFalse = false;
  for (let round = 0; round < 400; round++) {
    const n = nextInt(rng, 8);
    const graph = new Map<number, number[]>();
    for (let v = 0; v < n; v++) {
      graph.set(v, []);
    }
    for (let u = 0; u < n; u++) {
      for (let v = u; v < n; v++) {
        if (rng() < 0.25) {
          (graph.get(u) as number[]).push(v);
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
  check(number, ok, `400 seeded random graphs match the two-set brute force (both outcomes occur) | Bad: ${bad}`);

  // Extra: a long path (BFS is iterative, so no deep recursion) and the same path closed into an odd cycle.
  number++;
  const path = new Map<number, number[]>();
  for (let v = 0; v < 200_000; v++) {
    path.set(v, [v + 1]);
  }
  const pathOk = isBipartite(path);
  (path.get(199_999) as number[])[0] = 0;             // close 0 - 1 - ... - 199999 - 0: 200000 vertices, an even cycle
  const evenCycle = isBipartite(path);
  (path.get(199_999) as number[])[0] = 1;             // 1 - ... - 199999 - 1: 199999 vertices, an odd cycle
  const oddCycle = isBipartite(path);
  check(number, pathOk && evenCycle && !oddCycle, "200000-vertex path / even cycle are bipartite, odd cycle is not");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
