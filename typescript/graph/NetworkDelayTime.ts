/*
 * This problem was asked by Twitter.
 *
 * A network consists of nodes labeled 0 to N. You are given a list of edges
 * (a, b, t), describing the time t it takes for a message to be sent from
 * node a to node b. Whenever a node receives a message, it immediately
 * passes the message on to a neighboring node, if possible.
 *
 * Assuming all nodes are connected, determine how long it will take for
 * every node to receive a message that begins at node 0.
 *
 * For example, given N = 5, and the following edges:
 *
 * edges = [
 *     (0, 1, 5),
 *     (0, 2, 3),
 *     (0, 5, 4),
 *     (1, 3, 8),
 *     (2, 3, 1),
 *     (3, 5, 10),
 *     (3, 4, 5)
 * ]
 *
 * You should return 9, because propagating the message from 0 -> 2 -> 3 -> 4
 * will take that much time.
 *
 * (TypeScript: each edge is a number[] [a, b, t]; the list of edges is a number[][].)
 */

export {};

// Distances are plain numbers: every value stays far below 2^53 (sums of int-sized times along a path).
// Unreached nodes hold Infinity (Java used Long.MAX_VALUE).
const INF: number = Infinity;

/** Minimal binary min-heap ordered by a comparator. */
class MinHeap<T> {
  private readonly items: T[] = [];
  private readonly compare: (a: T, b: T) => number;

  constructor(compare: (a: T, b: T) => number) {
    this.compare = compare;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  add(item: T): void {
    const items = this.items;
    items.push(item);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.compare(items[i], items[parent]) >= 0) {
        break;
      }
      [items[i], items[parent]] = [items[parent], items[i]];
      i = parent;
    }
  }

  poll(): T {
    const items = this.items;
    const top = items[0];
    const last = items.pop() as T;
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const left = 2 * i + 1;
        const right = left + 1;
        let smallest = i;
        if (left < items.length && this.compare(items[left], items[smallest]) < 0) {
          smallest = left;
        }
        if (right < items.length && this.compare(items[right], items[smallest]) < 0) {
          smallest = right;
        }
        if (smallest === i) {
          break;
        }
        [items[i], items[smallest]] = [items[smallest], items[i]];
        i = smallest;
      }
    }
    return top;
  }
}

/**
 * A node hears the message at the length of the shortest path from node 0, because every node forwards it
 * immediately along all of its edges (the message travels all routes at once). So run Dijkstra from node 0
 * and the answer is the largest shortest-path distance: the moment the last node is reached.
 *
 * Nodes are labelled 0..n inclusive (n + 1 nodes, as in the prompt, where N = 5 gives nodes 0 to 5).
 * Edges are directed (`[a, b, t]`, time t >= 0); parallel edges are fine. Throws an Error for a bad node
 * label, a negative time, an edge that is not a triple, or if some node can never receive the message (the
 * prompt promises this does not happen). Distances are sums of int times, exact in a double.
 *
 * Time Complexity: O(E log V)
 * Space Complexity: O(V + E)
 */
function networkDelayTime(n: number, edges: number[][]): number {
  if (n < 0) {
    throw new Error("n must not be negative");
  }
  const adjacency: number[][][] = [];
  for (let i = 0; i <= n; i++) {
    adjacency.push([]);
  }
  for (const edge of edges) {
    if (edge.length !== 3) {
      throw new Error("each edge must be [a, b, t]");
    }
    const a = edge[0];
    const b = edge[1];
    const t = edge[2];
    if (!(0 <= a && a <= n && 0 <= b && b <= n)) {
      throw new Error(`edge [${edge.join(", ")}] uses a node outside 0..${n}`);
    }
    if (t < 0) {
      throw new Error("times must not be negative");
    }
    adjacency[a].push([b, t]);
  }

  const distance: number[] = new Array<number>(n + 1).fill(INF);
  distance[0] = 0;
  const heap = new MinHeap<number[]>((x, y) => x[0] - y[0]);
  heap.add([0, 0]);
  while (!heap.isEmpty()) {
    const top = heap.poll();
    const d = top[0];
    const node = top[1];
    if (d > distance[node]) {
      continue;
    }
    for (const next of adjacency[node]) {
      const candidate = d + next[1];
      if (candidate < distance[next[0]]) {
        distance[next[0]] = candidate;
        heap.add([candidate, next[0]]);
      }
    }
  }

  let slowest = 0;
  for (const d of distance) {
    slowest = Math.max(slowest, d);
  }
  if (slowest === INF) {
    throw new Error("some node never receives the message");
  }
  return slowest;
}

/** Independent oracle: relax every edge n times (no heap, no adjacency lists). */
function networkDelayTimeBellmanFord(n: number, edges: number[][]): number {
  const distance: number[] = new Array<number>(n + 1).fill(INF);
  distance[0] = 0;
  for (let round = 0; round < n; round++) {
    for (const edge of edges) {
      if (distance[edge[0]] !== INF && distance[edge[0]] + edge[2] < distance[edge[1]]) {
        distance[edge[1]] = distance[edge[0]] + edge[2];
      }
    }
  }
  let slowest = 0;
  for (const d of distance) {
    slowest = Math.max(slowest, d);
  }
  if (slowest === INF) {
    throw new Error("unreachable");
  }
  return slowest;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function raises(n: number, edges: number[][]): boolean {
  try {
    networkDelayTime(n, edges);
    return false;
  } catch (expected: unknown) {
    return true;
  }
}

/** Seeded PRNG returning floats in [0, 1) (the stream differs from Java's Random). */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeNextInt(rand: () => number): (bound: number) => number {
  return (bound: number): number => Math.floor(rand() * bound);
}

function main(): void {
  const prompt = [[0, 1, 5], [0, 2, 3], [0, 5, 4], [1, 3, 8], [2, 3, 1], [3, 5, 10], [3, 4, 5]];
  let result = networkDelayTime(5, prompt);
  check(1, result === 9, `prompt example: 0 -> 2 -> 3 -> 4 | Expected: 9, Got: ${result}`);

  result = networkDelayTime(0, []);
  check(2, result === 0, `a single node already has the message | Got: ${result}`);

  result = networkDelayTime(3, [[0, 1, 2], [1, 2, 2], [2, 3, 2]]);
  check(3, result === 6, `a chain adds up | Got: ${result}`);

  result = networkDelayTime(2, [[0, 1, 10], [0, 1, 3], [1, 2, 1]]);
  check(4, result === 4, `parallel edges use the faster one | Got: ${result}`);

  result = networkDelayTime(2, [[0, 1, 10], [0, 2, 1], [2, 1, 2]]);
  check(5, result === 3, `a longer route can be faster (0 -> 2 -> 1 = 3 beats 10) | Got: ${result}`);

  result = networkDelayTime(2, [[0, 1, 0], [1, 2, 0]]);
  check(6, result === 0, `zero-time edges | Got: ${result}`);

  result = networkDelayTime(1, [[0, 1, 4], [1, 0, 100]]);
  check(7, result === 4, `edges are directed; the return edge is irrelevant | Got: ${result}`);

  const names = ["node 2 unreachable", "edges only point towards node 0", "label outside 0..N", "negative time"];
  const ns = [2, 1, 1, 1];
  const badEdges = [[[0, 1, 1]], [[1, 0, 1]], [[0, 5, 1]], [[0, 1, -1]]];
  for (let i = 0; i < names.length; i++) {
    check(8 + i, raises(ns[i], badEdges[i]), `${names[i]} raises an Error`);
  }

  const nextInt = makeNextInt(mulberry32(97));
  let bad = 0;
  let reachable = 0;
  let unreachable = 0;
  for (let round = 0; round < 600; round++) {
    const n = nextInt(8);
    const edgeCount = nextInt(15);
    const edges: number[][] = [];
    for (let i = 0; i < edgeCount; i++) {
      edges.push([nextInt(n + 1), nextInt(n + 1), nextInt(10)]);
    }
    const outcomes: number[] = [0, 0];
    for (let f = 0; f < 2; f++) {
      try {
        outcomes[f] = f === 0 ? networkDelayTime(n, edges) : networkDelayTimeBellmanFord(n, edges);
      } catch (e: unknown) {
        outcomes[f] = -1;
      }
    }
    if (outcomes[0] !== -1) {
      reachable++;
    } else {
      unreachable++;
    }
    if (outcomes[0] !== outcomes[1]) {
      bad++;
    }
  }
  check(12, bad === 0 && reachable > 50 && unreachable > 50,
    `600 seeded random directed graphs match Bellman-Ford, including which are unreachable (${reachable} reachable, ${unreachable} not) | Bad: ${bad}`);

  // Python-free extra: times near the int limit must not overflow when summed along a path.
  const intMax = 2147483647;
  const big = networkDelayTime(2, [[0, 1, intMax], [1, 2, intMax]]);
  check(13, big === 2 * intMax, `path sums beyond int range are exact (double distances, < 2^53) | Got: ${big}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
