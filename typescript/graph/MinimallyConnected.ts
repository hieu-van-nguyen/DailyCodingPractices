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

export {};

/**
 * Distinct undirected edges and the full vertex set of an adjacency list. Vertices are numbered in first-seen
 * order; an edge (one or two vertices) is keyed by its sorted index pair, so (a, b) and (b, a) collapse.
 */
class EdgeSet<V> {
  readonly vertices = new Set<V>();
  readonly index = new Map<V, number>();
  readonly edges = new Map<string, [number, number]>();
}

function edgeSet<V>(graph: Map<V, readonly V[]>): EdgeSet<V> {
  const result = new EdgeSet<V>();
  const idx = (v: V): number => {
    let i = result.index.get(v);
    if (i === undefined) {
      i = result.index.size;
      result.index.set(v, i);
      result.vertices.add(v);
    }
    return i;
  };
  for (const key of graph.keys()) {
    idx(key);
  }
  for (const [key, neighbours] of graph) {
    for (const v of neighbours) {
      const a = idx(key);
      const b = idx(v);
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      result.edges.set(`${lo},${hi}`, [lo, hi]);
    }
  }
  return result;
}

function isConnected(vertexCount: number, edges: Iterable<[number, number]>): boolean {
  if (vertexCount === 0) {
    return false;
  }
  const adjacency: number[][] = [];
  for (let i = 0; i < vertexCount; i++) {
    adjacency.push([]);
  }
  for (const [u, v] of edges) {
    adjacency[u].push(v);
    adjacency[v].push(u);
  }

  const seen = new Array<boolean>(vertexCount).fill(false);
  seen[0] = true;
  let seenCount = 1;
  const stack: number[] = [0];
  while (stack.length > 0) {
    const node = stack.pop() as number;
    for (const neighbour of adjacency[node]) {
      if (!seen[neighbour]) {
        seen[neighbour] = true;
        seenCount++;
        stack.push(neighbour);
      }
    }
  }
  return seenCount === vertexCount;
}

/**
 * A connected graph on n vertices has at least n - 1 edges, and it is minimally connected exactly when it has
 * exactly n - 1, i.e. when it is a tree: with any extra edge there is a cycle, and an edge on a cycle can be
 * removed without disconnecting anything; with exactly n - 1 every edge is a bridge. So: count distinct edges,
 * require n - 1, then check connectivity with an iterative DFS.
 *
 * `graph` is an adjacency list {vertex: neighbours} of an undirected graph (listing an edge from either
 * end or both is fine; duplicates are collapsed). A self-loop is an extra edge, so it makes the graph not
 * minimally connected. A graph with no vertices is treated as not connected.
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
function isMinimallyConnected<V>(graph: Map<V, readonly V[]>): boolean {
  const es = edgeSet(graph);
  if (es.edges.size !== es.vertices.size - 1) {
    return false;
  }
  return isConnected(es.vertices.size, es.edges.values());
}

/** The same check for a symmetric 0/1 adjacency matrix. */
function isMinimallyConnectedMatrix(matrix: number[][]): boolean {
  const graph = new Map<number, number[]>();
  for (let i = 0; i < matrix.length; i++) {
    const neighbours: number[] = [];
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
function isMinimallyConnectedByDefinition<V>(graph: Map<V, readonly V[]>): boolean {
  const es = edgeSet(graph);
  if (!isConnected(es.vertices.size, es.edges.values())) {
    return false;
  }
  for (const key of es.edges.keys()) {
    const without: [number, number][] = [];
    for (const [k, edge] of es.edges) {
      if (k !== key) {
        without.push(edge);
      }
    }
    if (isConnected(es.vertices.size, without)) {
      return false;
    }
  }
  return true;
}

/** Java Map.toString() style: {0=[1, 2], 1=[]}. */
function fmtGraph(graph: Map<number, number[]>): string {
  return `{${[...graph].map(([k, v]) => `${k}=[${v.join(", ")}]`).join(", ")}}`;
}

/** Seeded PRNG (Java's Random stream is not reproduced). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Builds a heterogeneous-looking fixture map from alternating key / neighbour-list arguments. */
function mapOf(...pairs: unknown[]): Map<unknown, readonly unknown[]> {
  const m = new Map<unknown, readonly unknown[]>();
  for (let i = 0; i < pairs.length; i += 2) {
    m.set(pairs[i], pairs[i + 1] as unknown[]);
  }
  return m;
}

function main(): void {
  const names: string[] = [];
  const graphs: Map<unknown, readonly unknown[]>[] = [];
  const expecteds: boolean[] = [];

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
    check(i + 1, result === expecteds[i], `${names[i]} | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  let testNumber = names.length + 1;
  const matrixTree = [[0, 1, 0], [1, 0, 1], [0, 1, 0]];
  const matrixCycle = [[0, 1, 1], [1, 0, 1], [1, 1, 0]];
  check(
    testNumber,
    isMinimallyConnectedMatrix(matrixTree) && !isMinimallyConnectedMatrix(matrixCycle),
    "adjacency matrix: path is minimal, triangle is not",
  );

  testNumber++;
  const rng = mulberry32(5);
  const disagreements: Map<number, number[]>[] = [];
  const seen = new Set<boolean>();
  for (let round = 0; round < 600; round++) {
    const n = 1 + nextInt(rng, 6);
    const graph = new Map<number, number[]>();
    for (let v = 0; v < n; v++) {
      graph.set(v, []);
    }
    for (let u = 0; u < n; u++) {
      for (let v = u + 1; v < n; v++) {
        if (rng() < 0.35) {
          (graph.get(u) as number[]).push(v);
        }
      }
    }
    const fast = isMinimallyConnected(graph);
    seen.add(fast);
    if (fast !== isMinimallyConnectedByDefinition(graph)) {
      disagreements.push(graph);
    }
  }
  const outcomes = [false, true].filter((b) => seen.has(b));
  check(
    testNumber,
    disagreements.length === 0 && seen.size === 2,
    "600 seeded random graphs match the remove-any-edge definition (both outcomes occur) | Bad: " +
      `[${disagreements.slice(0, 2).map(fmtGraph).join(", ")}], outcomes: [${outcomes.join(", ")}]`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
