/*
 * This problem was asked by Microsoft.
 *
 * Recall that the minimum spanning tree is the subset of edges of a tree
 * that connect all its vertices with the smallest possible total edge
 * weight. Given an undirected graph with weighted edges, compute the
 * maximum weight spanning tree
 */

export {};

/**
 * An undirected weighted edge (u, v, weight). Weights are Java longs; here they are numbers because every
 * value stays far below 2^53 (sums are overflow-checked with Number.isSafeInteger).
 */
class Edge<V> {
  readonly u: V;
  readonly v: V;
  readonly weight: number;

  constructor(u: V, v: V, weight: number) {
    this.u = u;
    this.v = v;
    this.weight = weight;
  }

  toString(): string {
    return `Edge[u=${String(this.u)}, v=${String(this.v)}, weight=${this.weight}]`;
  }
}

/** The total weight and the chosen edges, in the order chosen (Python's (total_weight, chosen_edges) tuple). */
class Result<V> {
  readonly total: number;
  readonly chosen: Edge<V>[];

  constructor(total: number, chosen: Edge<V>[]) {
    this.total = total;
    this.chosen = chosen;
  }
}

/** Math.addExact stand-in: throws if the sum is not exactly representable. */
function addExact(a: number, b: number): number {
  const sum = a + b;
  if (!Number.isSafeInteger(sum)) {
    throw new RangeError("overflow");
  }
  return sum;
}

/**
 * Kruskal's algorithm run from the heaviest edge down: sort the edges by weight descending and keep an edge
 * exactly when it joins two groups not yet connected (tracked with a union-find structure), skipping edges that
 * would close a cycle. The same exchange argument that makes Kruskal optimal for minimum trees works for maximum
 * ones (it is the minimum spanning tree of the negated weights).
 *
 * `edges` is a list of (u, v, weight); weights may be negative or equal, parallel edges and self-loops
 * are fine (loops are never chosen). `vertices` lists extra vertices that have no edges. Returns the total
 * weight and the chosen edges in the order chosen. A graph with one vertex yields (0, []). Throws an Error
 * if the graph is disconnected, since no spanning tree exists. The total is accumulated with an
 * overflow-checked add.
 *
 * Time Complexity: O(E log E)
 * Space Complexity: O(V)
 */
function maximumSpanningTree<V>(edges: Edge<V>[], vertices: Iterable<V> = []): Result<V> {
  const allVertices = new Set<V>(vertices);
  for (const edge of edges) {
    allVertices.add(edge.u);
    allVertices.add(edge.v);
  }

  const parent = new Map<V, V>();
  for (const v of allVertices) {
    parent.set(v, v);
  }

  const sorted = [...edges];
  sorted.sort((a, b) => (a.weight === b.weight ? 0 : b.weight < a.weight ? -1 : 1)); // stable, heaviest first

  const chosen: Edge<V>[] = [];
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
    throw new Error("graph is not connected, so it has no spanning tree");
  }
  return new Result(total, chosen);
}

function find<V>(parent: Map<V, V>, start: V): V {
  let v = start;
  while (parent.get(v) !== v) {
    const p = parent.get(v) as V;
    parent.set(v, parent.get(p) as V); // path halving
    v = parent.get(v) as V;
  }
  return v;
}

/** Independent oracle: try every set of V - 1 edges, keep those that connect everything. */
function maximumSpanningTreeWeightBruteForce<V>(edges: Edge<V>[], vertices: Iterable<V> = []): number {
  const allVertices = new Set<V>(vertices);
  for (const edge of edges) {
    allVertices.add(edge.u);
    allVertices.add(edge.v);
  }
  const n = allVertices.size;
  if (n <= 1) {
    return 0;
  }
  const best = { value: 0, found: false };
  combine(edges, n - 1, 0, [], allVertices, best);
  if (!best.found) {
    throw new Error("graph is not connected");
  }
  return best.value;
}

function combine<V>(
  edges: Edge<V>[],
  size: number,
  start: number,
  subset: Edge<V>[],
  vertices: Set<V>,
  best: { value: number; found: boolean },
): void {
  if (subset.length === size) {
    const reached = new Set<V>();
    reached.add(vertices.values().next().value as V);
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
      if (!best.found || weight > best.value) {
        best.value = weight;
        best.found = true;
      }
    }
    return;
  }
  for (let i = start; i < edges.length; i++) {
    subset.push(edges[i]);
    combine(edges, size, i + 1, subset, vertices, best);
    subset.pop();
  }
}

function fmtEdges<V>(edges: readonly Edge<V>[]): string {
  return `[${edges.map((e) => e.toString()).join(", ")}]`;
}

function sameEdge<V>(a: Edge<V>, b: Edge<V>): boolean {
  return a.u === b.u && a.v === b.v && a.weight === b.weight;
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

function e<V>(u: V, v: V, w: number): Edge<V> {
  return new Edge(u, v, w);
}

function main(): void {
  const r = maximumSpanningTree([e("a", "b", 1), e("b", "c", 2), e("a", "c", 3)]);
  check(
    1,
    r.total === 5 && r.chosen.length === 2,
    `triangle keeps the two heaviest edges | Expected: 5, Got: ${r.total}, ${fmtEdges(r.chosen)}`,
  );

  let ri = maximumSpanningTree([e(1, 2, 10), e(2, 3, 5), e(3, 4, 7), e(1, 4, 2), e(1, 3, 9)]);
  check(2, ri.total === 26, `4 vertices: 10 + 9 + 7 | Expected: 26, Got: ${ri.total}, ${fmtEdges(ri.chosen)}`);

  const single = maximumSpanningTree<string>([], ["x"]);
  check(3, single.total === 0 && single.chosen.length === 0, "one vertex, no edges");

  ri = maximumSpanningTree([e(1, 2, -4), e(2, 3, -1), e(1, 3, -9)]);
  check(4, ri.total === -5, `all weights negative: the least negative edges win | Expected: -5, Got: ${ri.total}`);

  ri = maximumSpanningTree([e(1, 1, 100), e(1, 2, 3), e(1, 2, 8)]);
  check(
    5,
    ri.total === 8 && ri.chosen.length === 1 && sameEdge(ri.chosen[0], e(1, 2, 8)),
    `self-loops are ignored and the heavier parallel edge wins | Got: ${ri.total}, ${fmtEdges(ri.chosen)}`,
  );

  const names = ["two components", "an isolated extra vertex"];
  const graphEdges: Edge<number>[][] = [[e(1, 2, 5), e(3, 4, 6)], [e(1, 2, 5)]];
  const graphVertices: number[][] = [[], [9]];
  for (let i = 0; i < 2; i++) {
    try {
      maximumSpanningTree(graphEdges[i], graphVertices[i]);
      check(6 + i, false, `${names[i]} | Expected: Error`);
    } catch (expected: unknown) {
      check(6 + i, true, `${names[i]} raises an Error`);
    }
  }

  const rng = mulberry32(53);
  let bad = 0;
  let tested = 0;
  let firstBad: Edge<number>[] | null = null;
  for (let round = 0; round < 300; round++) {
    const n = 1 + nextInt(rng, 6);
    const edges: Edge<number>[] = [];
    for (let u = 0; u < n; u++) {
      for (let v = u + 1; v < n; v++) {
        if (rng() < 0.6) {
          edges.push(e(u, v, nextInt(rng, 15) - 5));
        }
      }
    }
    const vertices: number[] = [];
    for (let v = 0; v < n; v++) {
      vertices.push(v);
    }
    let expected: number;
    try {
      expected = maximumSpanningTreeWeightBruteForce(edges, vertices);
    } catch (disconnected: unknown) {
      continue; // disconnected sample: covered by tests 6 and 7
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
  check(
    8,
    bad === 0 && tested > 50,
    `${tested} connected random graphs match the exhaustive best tree | Bad: ${firstBad === null ? "null" : fmtEdges(firstBad)}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
