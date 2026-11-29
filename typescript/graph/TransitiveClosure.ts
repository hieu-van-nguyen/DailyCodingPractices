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
 * const graph: number[][] = [
 *     [0, 1, 3],
 *     [1, 2],
 *     [2],
 *     [3]
 * ];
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

export {};

/**
 * Search from every vertex. graph[i] lists the vertices that vertex i has a (directed) edge to; a
 * breadth-first search from i marks everything reachable from it, and that set is row i of the matrix. Every
 * vertex reaches itself (the prompt's matrix has 1s on the diagonal, whether or not the adjacency list
 * mentions a self-loop), so the closure is the reflexive-transitive one. Neighbour indices outside 0..n-1
 * throw an Error.
 *
 * Time Complexity: O(V * (V + E))
 * Space Complexity: O(V^2) for the matrix
 */
function transitiveClosure(graph: number[][]): number[][] {
  const n = graph.length;
  for (const neighbours of graph) {
    for (const v of neighbours) {
      if (v < 0 || v >= n) {
        throw new Error(`vertex ${v} is outside 0..${n - 1}`);
      }
    }
  }

  const closure: number[][] = new Array<number[]>(n);
  for (let start = 0; start < n; start++) {
    const seen: number[] = new Array<number>(n).fill(0);
    seen[start] = 1;
    const queue: number[] = [start];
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
function transitiveClosureWarshall(graph: number[][]): number[][] {
  const n = graph.length;
  const reach: number[][] = [];
  for (let i = 0; i < n; i++) {
    reach.push(new Array<number>(n).fill(0));
  }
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

function deepEquals(a: number[][], b: number[][]): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Java Arrays.deepToString style. */
function deepToString(m: number[][]): string {
  return "[" + m.map((row) => "[" + row.join(", ") + "]").join(", ") + "]";
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const graph: number[][] = [[0, 1, 3], [1, 2], [2], [3]];
  let expected: number[][] = [[1, 1, 1, 1],
                              [0, 1, 1, 0],
                              [0, 0, 1, 0],
                              [0, 0, 0, 1]];
  let result = transitiveClosure(graph);
  check(1, deepEquals(result, expected), `prompt example | Got: ${deepToString(result)}`);

  check(2, deepEquals(transitiveClosure([]), []), "empty graph");
  check(3, deepEquals(transitiveClosure([[]]), [[1]]), "one vertex reaches itself");

  result = transitiveClosure([[1], [2], [3], []]);
  expected = [[1, 1, 1, 1], [0, 1, 1, 1], [0, 0, 1, 1], [0, 0, 0, 1]];
  check(4, deepEquals(result, expected),
    `a path 0 -> 1 -> 2 -> 3 reaches forward only | Got: ${deepToString(result)}`);

  result = transitiveClosure([[1], [2], [0]]);
  check(5, deepEquals(result, [[1, 1, 1], [1, 1, 1], [1, 1, 1]]),
    `a cycle makes everything reach everything | Got: ${deepToString(result)}`);

  result = transitiveClosure([[1], [0], [3], [2]]);
  expected = [[1, 1, 0, 0], [1, 1, 0, 0], [0, 0, 1, 1], [0, 0, 1, 1]];
  check(6, deepEquals(result, expected), `two separate components | Got: ${deepToString(result)}`);

  let raised = false;
  try {
    transitiveClosure([[1], [5]]);
  } catch (e: unknown) {
    raised = e instanceof Error;
  }
  check(7, raised, "neighbour out of range raises an Error");

  const rng = mulberry32(74);
  let bad = 0;
  let firstBad = "";
  for (let round = 0; round < 400; round++) {
    const n = nextInt(rng, 9);
    const random: number[][] = [];
    for (let i = 0; i < n; i++) {
      const len = nextInt(rng, 3);
      const row: number[] = [];
      for (let j = 0; j < len; j++) {
        row.push(nextInt(rng, n));
      }
      random.push(row);
    }
    if (!deepEquals(transitiveClosure(random), transitiveClosureWarshall(random))) {
      if (bad === 0) {
        firstBad = deepToString(random);
      }
      bad++;
    }
  }
  check(8, bad === 0, `400 seeded random graphs: the search per vertex equals Warshall's algorithm | Bad: ${bad} ${firstBad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
