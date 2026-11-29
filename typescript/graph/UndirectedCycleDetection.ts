/*
 * This problem was asked by Pandora.
 *
 * Given an undirected graph, determine if it contains a cycle.
 */

export {};

/** An undirected edge between two vertices (u == v is a self-loop). */
interface Edge<V> {
  readonly u: V;
  readonly v: V;
}

interface Arc<V> {
  readonly to: V;
  readonly edgeIndex: number;
}

interface Visit<V> {
  readonly vertex: V;
  readonly arrivalEdge: number;
}

/**
 * Iterative depth-first search over an edge list. Walking from a vertex, any edge that leads to an
 * already-visited vertex, other than the very edge we arrived by, closes a cycle. Edges are identified by
 * their position in the list rather than by their endpoints, so that
 * - two parallel edges between the same vertices ARE a cycle (the second is a different edge from the one
 *   arrived by), and
 * - a self-loop (u, u) IS a cycle.
 *
 * Each connected component is searched separately.
 *
 * (The graph is given as edges rather than an adjacency list, because an adjacency list cannot tell one
 * friendship listed twice from two real parallel edges. `edgesFromAdjacency` converts a symmetric
 * adjacency list, treating a repeated pair as one edge.)
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
function hasCycle<V>(edges: Edge<V>[]): boolean {
  const adjacency = new Map<V, Arc<V>[]>();
  const arcsOf = (vertex: V): Arc<V>[] => {
    let list = adjacency.get(vertex);
    if (list === undefined) {
      list = [];
      adjacency.set(vertex, list);
    }
    return list;
  };
  for (let index = 0; index < edges.length; index++) {
    const u = edges[index].u;
    const v = edges[index].v;
    if (u === v) {
      return true;
    }
    arcsOf(u).push({ to: v, edgeIndex: index });
    arcsOf(v).push({ to: u, edgeIndex: index });
  }

  const visited = new Set<V>();
  for (const root of adjacency.keys()) {
    if (visited.has(root)) {
      continue;
    }
    visited.add(root);
    const stack: Visit<V>[] = []; // (vertex, edge used to reach it)
    stack.push({ vertex: root, arrivalEdge: -1 });
    while (stack.length > 0) {
      const current = stack.pop() as Visit<V>;
      for (const arc of adjacency.get(current.vertex) as Arc<V>[]) {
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

/**
 * Turns a map {vertex to neighbours} into an edge list. In an undirected graph every edge appears at both
 * ends (u lists v and v lists u), so the mirrored entries collapse into one edge: between two different
 * vertices the multiplicity is the larger of the two directed counts (listing a pair twice from the same
 * side means two parallel edges). A vertex listing itself is a self-loop, once per listing.
 */
function edgesFromAdjacency<V>(graph: Map<V, V[]>): Edge<V>[] {
  // counts.get(u).get(v) = number of times u lists v; iteration order = first-insertion order of (u, v) pairs
  const counts = new Map<V, Map<V, number>>();
  for (const [key, neighbours] of graph) {
    for (const v of neighbours) {
      let row = counts.get(key);
      if (row === undefined) {
        row = new Map<V, number>();
        counts.set(key, row);
      }
      row.set(v, (row.get(v) ?? 0) + 1);
    }
  }
  const edges: Edge<V>[] = [];
  const done = new Map<V, Set<V>>(); // unordered pairs already emitted, stored under both endpoints
  const markDone = (a: V, b: V): boolean => {
    let set = done.get(a);
    if (set === undefined) {
      set = new Set<V>();
      done.set(a, set);
    }
    if (set.has(b)) {
      return false;
    }
    set.add(b);
    return true;
  };
  for (const [u, row] of counts) {
    for (const [v, count] of row) {
      if (u === v) {
        for (let i = 0; i < count; i++) {
          edges.push({ u, v });
        }
        continue;
      }
      if (!markDone(u, v)) {
        continue;
      }
      markDone(v, u);
      const multiplicity = Math.max(count, counts.get(v)?.get(u) ?? 0);
      for (let i = 0; i < multiplicity; i++) {
        edges.push({ u, v });
      }
    }
  }
  return edges;
}

/**
 * Independent oracle: a graph is a forest exactly when E = V - C (edges = vertices - components); any extra
 * edge, including a parallel edge or a self-loop, means a cycle. Components come from union-find.
 */
function hasCycleByCounting<V>(edges: Edge<V>[]): boolean {
  const parent = new Map<V, V>();
  for (const edge of edges) {
    const rootU = find(parent, edge.u);
    const rootV = find(parent, edge.v);
    parent.set(rootU, rootV);
  }
  const vertices = new Set<V>();
  for (const edge of edges) {
    vertices.add(edge.u);
    vertices.add(edge.v);
  }
  const roots = new Set<V>();
  for (const v of vertices) {
    roots.add(find(parent, v));
  }
  return edges.length > vertices.size - roots.size;
}

function find<V>(parent: Map<V, V>, start: V): V {
  let v = start;
  if (!parent.has(v)) {
    parent.set(v, v);
  }
  while (parent.get(v) !== v) {
    parent.set(v, parent.get(parent.get(v) as V) as V);
    v = parent.get(v) as V;
  }
  return v;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** mulberry32 PRNG returning values in [0, 1); the stream differs from Java's Random. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

/** Edge list from flat pairs: ints(1, 2, 2, 3) is [(1, 2), (2, 3)]. */
function ints(...flat: number[]): Edge<number>[] {
  const edges: Edge<number>[] = [];
  for (let i = 0; i < flat.length; i += 2) {
    edges.push({ u: flat[i], v: flat[i + 1] });
  }
  return edges;
}

/** Java-record style text for an edge list: [Edge[u=1, v=2], ...]. */
function fmtEdges<V>(edges: Edge<V>[]): string {
  return `[${edges.map((e) => `Edge[u=${String(e.u)}, v=${String(e.v)}]`).join(", ")}]`;
}

let testNumber = 0;

function expectCycle(name: string, result: boolean, expected: boolean): void {
  testNumber++;
  check(testNumber, result === expected, `${name} | Expected: ${expected}, Got: ${result}`);
}

function main(): void {
  expectCycle("empty graph", hasCycle(ints()), false);
  expectCycle("single edge", hasCycle(ints(1, 2)), false);
  expectCycle("path", hasCycle(ints(1, 2, 2, 3, 3, 4)), false);
  expectCycle("triangle", hasCycle(ints(1, 2, 2, 3, 3, 1)), true);
  expectCycle("tree", hasCycle(ints(1, 2, 1, 3, 2, 4, 2, 5)), false);
  expectCycle("tree plus one edge", hasCycle(ints(1, 2, 1, 3, 2, 4, 2, 5, 4, 5)), true);
  expectCycle("self-loop", hasCycle(ints(1, 1)), true);
  expectCycle("parallel edges", hasCycle(ints(1, 2, 1, 2)), true);
  expectCycle("cycle in the second component", hasCycle(ints(1, 2, 3, 4, 4, 5, 5, 3)), true);
  expectCycle("two separate trees", hasCycle(ints(1, 2, 3, 4)), false);
  const square: Edge<string>[] = [
    { u: "a", v: "b" },
    { u: "b", v: "c" },
    { u: "c", v: "d" },
    { u: "d", v: "a" },
  ];
  expectCycle("a 4-cycle", hasCycle(square), true);
  expectCycle("reversed duplicate of the same pair", hasCycle(ints(1, 2, 2, 1)), true);

  testNumber++;
  const mirrored = new Map<number, number[]>();
  mirrored.set(0, [1, 2]);
  mirrored.set(1, [0, 3]);
  mirrored.set(2, [0]);
  mirrored.set(3, [1]);
  const cyclic = new Map<number, number[]>();
  cyclic.set(0, [1, 2]);
  cyclic.set(1, [0, 2]);
  cyclic.set(2, [0, 1]);
  const adjacencyOk =
    !hasCycle(edgesFromAdjacency(mirrored)) &&
    hasCycle(edgesFromAdjacency(cyclic)) &&
    edgesFromAdjacency(mirrored).length === 3 &&
    edgesFromAdjacency(cyclic).length === 3;
  check(
    testNumber,
    adjacencyOk,
    "adjacency-list input: mirrored entries are one edge (a tree is acyclic), a triangle is a cycle",
  );

  testNumber++;
  const rng = mulberry32(103);
  let bad = 0;
  let cyclicCount = 0;
  let acyclicCount = 0;
  let firstBad = "";
  for (let round = 0; round < 1500; round++) {
    const n = 1 + nextInt(rng, 8);
    const count = nextInt(rng, 9);
    const edges: Edge<number>[] = [];
    for (let i = 0; i < count; i++) {
      edges.push({ u: nextInt(rng, n), v: nextInt(rng, n) });
    }
    const result = hasCycle(edges);
    if (result) {
      cyclicCount++;
    } else {
      acyclicCount++;
    }
    if (result !== hasCycleByCounting(edges)) {
      if (bad === 0) {
        firstBad = fmtEdges(edges);
      }
      bad++;
    }
  }
  check(
    testNumber,
    bad === 0 && cyclicCount > 100 && acyclicCount > 100,
    `1500 seeded random multigraphs match the E > V - C oracle (${cyclicCount} cyclic, ${acyclicCount} acyclic) | Bad: ${bad} ${firstBad}`,
  );

  testNumber++;
  const path: Edge<number>[] = [];
  for (let i = 0; i < 100_000; i++) {
    path.push({ u: i, v: i + 1 });
  }
  const pathAcyclic = !hasCycle(path);
  const ring: Edge<number>[] = [...path];
  ring.push({ u: 100_000, v: 0 });
  check(testNumber, pathAcyclic && hasCycle(ring), "a 100000-edge path, then closed into a ring (no recursion)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
