/*
 * This problem was asked by Yahoo.
 *
 * Write an algorithm that computes the reversal of a directed graph. For
 * example, if a graph consists of A -> B -> C, it should become A <- B <- C
 */

export {};

/**
 * Every edge u -> v becomes v -> u. Walk each adjacency list once and append u to v's list in the new graph.
 * Every vertex that appears anywhere (as a source or only as a target) is a key of the result, possibly with
 * an empty list, so no vertex is lost. Parallel edges are preserved, and the input graph is not modified.
 *
 * `graph` is an adjacency list {vertex: successors}.
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
function reverseGraph<V>(graph: Map<V, Iterable<V>>): Map<V, V[]> {
  const reversed = new Map<V, V[]>();
  for (const u of graph.keys()) {
    reversed.set(u, []);
  }
  for (const [u, successors] of graph) {
    for (const v of successors) {
      let list = reversed.get(v);
      if (list === undefined) {
        list = [];
        reversed.set(v, list);
      }
      list.push(u);
    }
  }
  return reversed;
}

/** Counts how many times each (u, v) edge occurs; keys are JSON.stringify([u, v]). */
function edgeMultiset<V>(graph: Map<V, Iterable<V>>): Map<string, number> {
  const counts = new Map<string, number>();
  for (const [u, successors] of graph) {
    for (const v of successors) {
      const key = JSON.stringify([u, v]);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return counts;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Insertion-ordered graph literal, so successor order is deterministic. */
function graphOf<V>(...entries: [V, V[]][]): Map<V, V[]> {
  return new Map<V, V[]>(entries);
}

/** Java Map.equals: same keys, equal lists (order of keys irrelevant, order within a list relevant). */
function graphEquals<V>(a: Map<V, V[]>, b: Map<V, V[]>): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const [key, list] of a) {
    const other = b.get(key);
    if (other === undefined || other.length !== list.length || !list.every((v, i) => v === other[i])) {
      return false;
    }
  }
  return true;
}

function multisetEquals(a: Map<string, number>, b: Map<string, number>): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const [key, count] of a) {
    if (b.get(key) !== count) {
      return false;
    }
  }
  return true;
}

function sameKeys<V>(a: Map<V, unknown>, b: V[]): boolean {
  return a.size === b.length && b.every((key) => a.has(key));
}

/** Java Map<V, List<V>>.toString style: {A=[], B=[A]}. */
function fmtGraph<V>(graph: Map<V, V[]>): string {
  return `{${[...graph].map(([k, list]) => `${String(k)}=[${list.join(", ")}]`).join(", ")}}`;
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

function main(): void {
  // A -> B -> C becomes A <- B <- C, i.e. B -> A and C -> B.
  const result = reverseGraph(graphOf<string>(["A", ["B"]], ["B", ["C"]], ["C", []]));
  const expected = graphOf<string>(["A", []], ["B", ["A"]], ["C", ["B"]]);
  check(1, graphEquals(result, expected), `prompt example | Expected: ${fmtGraph(expected)}, Got: ${fmtGraph(result)}`);

  check(2, reverseGraph(new Map<string, string[]>()).size === 0, "empty graph");

  const onlyTarget = reverseGraph(graphOf<string>(["A", ["B"]]));
  check(3, graphEquals(onlyTarget, graphOf<string>(["A", []], ["B", ["A"]])),
    `a vertex that is only a target is kept | Got: ${fmtGraph(onlyTarget)}`);

  const cycle = reverseGraph(graphOf<number>([1, [2, 3]], [2, [3]], [3, [1]]));
  const cycleExpected = graphOf<number>([1, [3]], [2, [1]], [3, [1, 2]]);
  check(4, graphEquals(cycle, cycleExpected),
    `cycle with a shortcut | Expected: ${fmtGraph(cycleExpected)}, Got: ${fmtGraph(cycle)}`);

  const loop = reverseGraph(graphOf<number>([1, [1]]));
  check(5, graphEquals(loop, graphOf<number>([1, [1]])), `self-loop is its own reverse | Got: ${fmtGraph(loop)}`);

  const parallel = reverseGraph(graphOf<number>([1, [2, 2]]));
  check(6, graphEquals(parallel, graphOf<number>([1, []], [2, [1, 1]])),
    `parallel edges are preserved | Got: ${fmtGraph(parallel)}`);

  const original = graphOf<string>(["A", ["B", "C"]], ["B", ["C"]]);
  const snapshot = new Map<string, string[]>();
  for (const [key, list] of original) {
    snapshot.set(key, [...list]);
  }
  reverseGraph(original);
  check(7, graphEquals(original, snapshot), "input is not modified");

  const twice = reverseGraph(reverseGraph(original));
  const ok = multisetEquals(edgeMultiset(twice), edgeMultiset(original)) && sameKeys(twice, ["A", "B", "C"]);
  check(8, ok, "reversing twice gives back the same edges");

  const rand = mulberry32(39);
  const nextInt = (bound: number): number => Math.floor(rand() * bound);
  let bad = 0;
  for (let round = 0; round < 300; round++) {
    const n = nextInt(8);
    const graph = new Map<number, number[]>();
    for (let v = 0; v < n; v++) {
      const successors: number[] = [];
      const count = nextInt(4);
      for (let k = 0; k < count; k++) {
        successors.push(nextInt(n));
      }
      graph.set(v, successors);
    }
    const flipped = new Map<string, number>();
    for (const [key, count] of edgeMultiset(graph)) {
      const [u, v] = JSON.parse(key) as [number, number];
      flipped.set(JSON.stringify([v, u]), count);
    }
    if (!multisetEquals(edgeMultiset(reverseGraph(graph)), flipped)) {
      bad++;
    }
  }
  check(9, bad === 0, `300 seeded random graphs: the edge multiset is exactly flipped | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
