/*
 * This problem was asked by Mozilla.
 *
 * A bridge in a connected (undirected) graph is an edge that, if removed,
 * causes the graph to become disconnected. Find all the bridges in a graph
 */

export {};

type Vertex = number | string;

/** An undirected edge between two vertices (Python: a (u, v) tuple). */
class Edge<V extends Vertex> {
  readonly u: V;
  readonly v: V;

  constructor(u: V, v: V) {
    this.u = u;
    this.v = v;
  }

  /** The same edge written as (smaller, larger). */
  ordered(): Edge<V> {
    return this.u <= this.v ? this : new Edge(this.v, this.u);
  }

  compareTo(other: Edge<V>): number {
    const byFirst = this.u < other.u ? -1 : this.u > other.u ? 1 : 0;
    if (byFirst !== 0) {
      return byFirst;
    }
    return this.v < other.v ? -1 : this.v > other.v ? 1 : 0;
  }

  equals(other: Edge<V>): boolean {
    return this.u === other.u && this.v === other.v;
  }

  toString(): string {
    return `(${this.u}, ${this.v})`;
  }
}

function edgeListsEqual<V extends Vertex>(a: Edge<V>[], b: Edge<V>[]): boolean {
  return a.length === b.length && a.every((e, i) => e.equals(b[i]));
}

function fmtEdges<V extends Vertex>(list: Edge<V>[]): string {
  return `[${list.join(", ")}]`;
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
 * `edges` is a list of undirected edges. The graph need not be connected: bridges are reported for
 * every component. The result is a sorted list of edges written (smaller, larger).
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
function findBridges<V extends Vertex>(edges: Edge<V>[]): Edge<V>[] {
  const id = new Map<V, number>();
  const names: V[] = [];
  const adjacency: [number, number][][] = []; // per vertex: [neighbour, edge index]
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
  const discovery: number[] = new Array<number>(n).fill(-1);
  const low: number[] = new Array<number>(n).fill(0);
  const bridges: Edge<V>[] = [];
  let clock = 0;

  const stackVertex: number[] = new Array<number>(n).fill(0);
  const stackArrivalEdge: number[] = new Array<number>(n).fill(0);
  const stackPosition: number[] = new Array<number>(n).fill(0); // next neighbour to look at (the "iterator")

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

function vertexId<V>(vertex: V, id: Map<V, number>, names: V[], adjacency: [number, number][][]): number {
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
function components<V extends Vertex>(all: Edge<V>[], used: Edge<V>[]): number {
  const index = new Map<V, number>();
  for (const edge of all) {
    if (!index.has(edge.u)) {
      index.set(edge.u, index.size);
    }
    if (!index.has(edge.v)) {
      index.set(edge.v, index.size);
    }
  }
  const parent: number[] = [];
  for (let i = 0; i < index.size; i++) {
    parent.push(i);
  }
  for (const edge of used) {
    parent[find(parent, index.get(edge.u) as number)] = find(parent, index.get(edge.v) as number);
  }
  let count = 0;
  for (let i = 0; i < parent.length; i++) {
    if (find(parent, i) === i) {
      count++;
    }
  }
  return count;
}

function find(parent: number[], vIn: number): number {
  let v = vIn;
  while (parent[v] !== v) {
    parent[v] = parent[parent[v]];
    v = parent[v];
  }
  return v;
}

/** Independent oracle: an edge is a bridge if deleting it increases the number of connected components. */
function findBridgesByRemoval<V extends Vertex>(edges: Edge<V>[]): Edge<V>[] {
  const base = components(edges, edges);
  const result: Edge<V>[] = [];
  for (let i = 0; i < edges.length; i++) {
    const edge = edges[i];
    if (edge.u === edge.v) {
      continue;
    }
    const without = [...edges.slice(0, i), ...edges.slice(i + 1)];
    if (components(edges, without) > base) {
      result.push(edge.ordered());
    }
  }
  result.sort((a, b) => a.compareTo(b));
  return result;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** edges(1, 2, 2, 3) is the edge list [(1, 2), (2, 3)]. */
function edgesOf<V extends Vertex>(...endpoints: V[]): Edge<V>[] {
  const result: Edge<V>[] = [];
  for (let i = 0; i + 1 < endpoints.length; i += 2) {
    result.push(new Edge(endpoints[i], endpoints[i + 1]));
  }
  return result;
}

function runCase(number: number, name: string, edges: Edge<number>[], expected: Edge<number>[]): void {
  const result = findBridges(edges);
  check(number, edgeListsEqual(result, expected), `${name} | Expected: ${fmtEdges(expected)}, Got: ${fmtEdges(result)}`);
}

function main(): void {
  const pathLetters = edgesOf("A", "B", "B", "C");
  const letterResult = findBridges(pathLetters);
  check(1, edgeListsEqual(letterResult, pathLetters), `path A-B-C: every edge is a bridge | Expected: ${
    fmtEdges(pathLetters)}, Got: ${fmtEdges(letterResult)}`);
  runCase(2, "triangle: no bridges", edgesOf(1, 2, 2, 3, 3, 1), edgesOf<number>());
  runCase(3, "triangle with a tail", edgesOf(1, 2, 2, 3, 3, 1, 3, 4), edgesOf(3, 4));
  runCase(4, "two triangles joined by one edge", edgesOf(1, 2, 2, 3, 3, 1, 3, 4, 4, 5, 5, 6, 6, 4), edgesOf(3, 4));
  runCase(5, "a tree: all edges", edgesOf(1, 2, 1, 3, 3, 4, 3, 5), edgesOf(1, 2, 1, 3, 3, 4, 3, 5));
  runCase(6, "parallel edges are not bridges", edgesOf(1, 2, 1, 2, 2, 3), edgesOf(2, 3));
  runCase(7, "self-loops are ignored", edgesOf(1, 1, 1, 2), edgesOf(1, 2));
  runCase(8, "empty graph", edgesOf<number>(), edgesOf<number>());
  runCase(9, "two components", edgesOf(1, 2, 3, 4, 4, 5, 5, 3), edgesOf(1, 2));
  runCase(10, "square with a diagonal: none", edgesOf(1, 2, 2, 3, 3, 4, 4, 1, 1, 3), edgesOf<number>());

  let number = 10;
  number++;
  const path: Edge<number>[] = [];
  for (let i = 0; i < 5000; i++) {
    path.push(new Edge(i, i + 1));
  }
  check(number, edgeListsEqual(findBridges(path), path), "a 5000-edge path is handled without recursion");

  number++;
  const rand = mulberry32(92);
  const nextInt = (n: number): number => Math.floor(rand() * n);
  const bad: Edge<number>[][] = [];
  let withBridges = 0;
  let without = 0;
  for (let round = 0; round < 500; round++) {
    const n = 1 + nextInt(8);
    const graph: Edge<number>[] = [];
    const count = nextInt(13);
    for (let i = 0; i < count; i++) {
      graph.push(new Edge(nextInt(n), nextInt(n)));
    }
    const result = findBridges(graph);
    if (result.length === 0) {
      without++;
    } else {
      withBridges++;
    }
    if (!edgeListsEqual(result, findBridgesByRemoval(graph))) {
      bad.push(graph);
    }
  }
  const ok = bad.length === 0 && withBridges > 50 && without > 50;
  check(number, ok, `500 seeded random multigraphs match 'remove each edge and count components' (${withBridges}`
    + ` with bridges, ${without} without) | Bad: ${bad.length === 0 ? "[]" : fmtEdges(bad[0])}`);

  number++;
  const reversed = edgesOf(2, 1, 3, 2);
  check(number, edgeListsEqual(findBridges(reversed), edgesOf(1, 2, 2, 3)),
    "edges given as (larger, smaller) are reported as (smaller, larger)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
