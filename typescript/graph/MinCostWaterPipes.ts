/*
 * This problem was asked by Samsung.
 *
 * A group of houses is connected to the main water plant by means of a set of
 * pipes. A house can either be connected by a set of pipes extending directly
 * to the plant, or indirectly by a pipe to a nearby house which is otherwise
 * connected.
 *
 * For example, here is a possible configuration, where A, B, and C are
 * houses, and arrows represent pipes:
 *
 * A <--> B <--> C <--> plant
 *
 * Each pipe has an associated cost, which the utility company would like to
 * minimize. Given an undirected graph of pipe connections, return the lowest
 * cost configuration of pipes such that each house has access to water.
 *
 * In the following setup, for example, we can remove all but the pipes from
 * plant to A, plant to B, and B to C, for a total cost of 16.
 *
 * pipes = {
 *     'plant': {'A': 1, 'B': 5, 'C': 20},
 *     'A': {'C': 15},
 *     'B': {'C': 10},
 *     'C': {}
 * }
 *
 * (In TypeScript the pipes are a Map<string, Map<string, number>> with the same shape.)
 */

export {};

/** One chosen pipe between two places. */
class Pipe<T> {
  readonly a: T;
  readonly b: T;
  readonly cost: number;

  constructor(a: T, b: T, cost: number) {
    this.a = a;
    this.b = b;
    this.cost = cost;
  }

  toString(): string {
    return `Pipe[a=${String(this.a)}, b=${String(this.b)}, cost=${this.cost}]`;
  }
}

/** Total cost and the chosen pipes (Python's (total cost, list of (a, b, cost)) tuple). Costs are small, so number. */
class Result<T> {
  readonly cost: number;
  readonly chosen: Pipe<T>[];

  constructor(cost: number, chosen: Pipe<T>[]) {
    this.cost = cost;
    this.chosen = chosen;
  }
}

/** Heap entry ordered by (cost, repr(a), repr(b)). */
class Candidate<T> {
  readonly cost: number;
  readonly a: T;
  readonly b: T;
  readonly aName: string;
  readonly bName: string;

  constructor(cost: number, a: T, b: T) {
    this.cost = cost;
    this.a = a;
    this.b = b;
    this.aName = String(a);
    this.bName = String(b);
  }
}

function compareCandidates<T>(x: Candidate<T>, y: Candidate<T>): number {
  if (x.cost !== y.cost) {
    return x.cost < y.cost ? -1 : 1;
  }
  if (x.aName !== y.aName) {
    return x.aName < y.aName ? -1 : 1;
  }
  if (x.bName !== y.bName) {
    return x.bName < y.bName ? -1 : 1;
  }
  return 0;
}

/** Minimal binary heap (stands in for java.util.PriorityQueue). */
class PriorityQueue<T> {
  private readonly items: T[] = [];
  private readonly compare: (a: T, b: T) => number;

  constructor(compare: (a: T, b: T) => number) {
    this.compare = compare;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  add(value: T): void {
    const a = this.items;
    a.push(value);
    let i = a.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.compare(a[parent], a[i]) <= 0) {
        break;
      }
      [a[parent], a[i]] = [a[i], a[parent]];
      i = parent;
    }
  }

  poll(): T {
    const a = this.items;
    const top = a[0];
    const last = a.pop() as T;
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let smallest = i;
        if (l < a.length && this.compare(a[l], a[smallest]) < 0) {
          smallest = l;
        }
        if (r < a.length && this.compare(a[r], a[smallest]) < 0) {
          smallest = r;
        }
        if (smallest === i) {
          break;
        }
        [a[smallest], a[i]] = [a[i], a[smallest]];
        i = smallest;
      }
    }
    return top;
  }
}

/**
 * Every house must be connected, directly or through other houses, to the plant using the cheapest possible set
 * of pipes: a minimum spanning tree of the pipe graph (a cheapest connected set never contains a cycle, since
 * any pipe on a cycle could be dropped). Prim's algorithm grows it from the plant: keep a min-heap of pipes
 * leaving the connected part, and repeatedly add the cheapest pipe that reaches a new house.
 *
 * `pipes` is {place: {other place: cost}}; each pipe is undirected, so it may be listed from either end
 * or both (if the two listings disagree, the cheaper one is used). Houses that only appear as someone's
 * neighbour are included. Costs must not be negative. Heap ties are broken by the places' string forms
 * (Python's repr), which keeps the result deterministic.
 *
 * Returns the total cost and the chosen pipes. Throws an Error if `plant` is not in the graph, a cost is
 * negative, or some house cannot be reached from the plant.
 *
 * Time Complexity: O(E log V)
 * Space Complexity: O(V + E)
 */
function minCostPipes<T>(pipes: Map<T, Map<T, number>>, plant: T): Result<T> {
  const adjacency = new Map<T, Map<T, number>>();
  const ensure = (place: T): Map<T, number> => {
    let m = adjacency.get(place);
    if (m === undefined) {
      m = new Map();
      adjacency.set(place, m);
    }
    return m;
  };
  const mergeMin = (m: Map<T, number>, key: T, cost: number): void => {
    const old = m.get(key);
    m.set(key, old === undefined ? cost : Math.min(old, cost));
  };
  for (const [a, neighbours] of pipes) {
    ensure(a);
    for (const [b, cost] of neighbours) {
      if (cost < 0) {
        throw new Error("pipe costs must not be negative");
      }
      ensure(b);
      mergeMin(ensure(a), b, cost);
      mergeMin(ensure(b), a, cost);
    }
  }
  if (!adjacency.has(plant)) {
    throw new Error(`'${String(plant)}' is not in the pipe graph`);
  }

  const connected = new Set<T>();
  connected.add(plant);
  const heap = new PriorityQueue<Candidate<T>>(compareCandidates);
  for (const [other, cost] of adjacency.get(plant) as Map<T, number>) {
    heap.add(new Candidate(cost, plant, other));
  }
  const chosen: Pipe<T>[] = [];
  let total = 0;
  while (!heap.isEmpty() && connected.size < adjacency.size) {
    const best = heap.poll();
    if (connected.has(best.b)) {
      continue;
    }
    connected.add(best.b);
    chosen.push(new Pipe(best.a, best.b, best.cost));
    total += best.cost;
    for (const [other, cost] of adjacency.get(best.b) as Map<T, number>) {
      if (!connected.has(other)) {
        heap.add(new Candidate(cost, best.b, other));
      }
    }
  }

  if (connected.size < adjacency.size) {
    const missing: string[] = [];
    for (const place of adjacency.keys()) {
      if (!connected.has(place)) {
        missing.push(`'${String(place)}'`);
      }
    }
    missing.sort();
    throw new Error(`houses [${missing.join(", ")}] cannot be reached from the plant`);
  }
  return new Result(total, chosen);
}

/**
 * Independent oracle: try every subset of pipes and keep the cheapest one that connects everything. Returns null
 * if no subset connects every place to the plant.
 */
function minCostPipesBruteForce<T>(pipes: Map<T, Map<T, number>>, plant: T): number | null {
  // Undirected edges keyed by their unordered endpoint pair; the cheaper listing wins.
  const edgeList: { a: T; b: T; cost: number }[] = [];
  for (const [a, neighbours] of pipes) {
    for (const [b, cost] of neighbours) {
      const existing = edgeList.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
      if (existing === undefined) {
        edgeList.push({ a, b, cost });
      } else {
        existing.cost = Math.min(existing.cost, cost);
      }
    }
  }
  const nodes = new Set<T>();
  nodes.add(plant);
  for (const [a, neighbours] of pipes) {
    nodes.add(a);
    for (const b of neighbours.keys()) {
      nodes.add(b);
    }
  }
  let best: number | null = null;
  for (let mask = 0; mask < 1 << edgeList.length; mask++) {
    const picked: { a: T; b: T; cost: number }[] = [];
    let cost = 0;
    for (let i = 0; i < edgeList.length; i++) {
      if (((mask >> i) & 1) === 1) {
        picked.push(edgeList[i]);
        cost += edgeList[i].cost;
      }
    }
    if (best !== null && cost >= best) {
      continue;
    }
    const reached = new Set<T>();
    reached.add(plant);
    const frontier: T[] = [plant];
    while (frontier.length > 0) {
      const here = frontier.pop() as T;
      for (const p of picked) {
        let there: T | undefined;
        if (p.a === here) {
          there = p.b;
        } else if (p.b === here) {
          there = p.a;
        }
        if (there !== undefined && !reached.has(there)) {
          reached.add(there);
          frontier.push(there);
        }
      }
    }
    let all = true;
    for (const x of nodes) {
      if (!reached.has(x)) {
        all = false;
        break;
      }
    }
    if (all) {
      best = cost;
    }
  }
  return best;
}

function fmtPipes<T>(pipes: readonly Pipe<T>[]): string {
  return `[${pipes.map((p) => p.toString()).join(", ")}]`;
}

/** Java Map.toString() style: {plant={A=1}, A={}}. */
function fmtNested(data: Map<string, Map<string, number>>): string {
  const inner = (m: Map<string, number>): string => `{${[...m].map(([k, v]) => `${k}=${v}`).join(", ")}}`;
  return `{${[...data].map(([k, v]) => `${k}=${inner(v)}`).join(", ")}}`;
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

/** Builds {other: cost} from alternating place / cost arguments: node("A", 2, "C", 3). */
function node(...pairs: (string | number)[]): Map<string, number> {
  const m = new Map<string, number>();
  for (let i = 0; i < pairs.length; i += 2) {
    m.set(pairs[i] as string, pairs[i + 1] as number);
  }
  return m;
}

/** Plant-default overload of minCostPipes. */
function minCostPipesDefault(pipes: Map<string, Map<string, number>>): Result<string> {
  return minCostPipes(pipes, "plant");
}

/** Canonical set of unordered endpoint pairs. */
function pairSet(chosen: readonly Pipe<string>[]): Set<string> {
  const result = new Set<string>();
  for (const p of chosen) {
    result.add([p.a, p.b].sort().join("\u0000"));
  }
  return result;
}

function main(): void {
  const pipes = new Map<string, Map<string, number>>();
  pipes.set("plant", node("A", 1, "B", 5, "C", 20));
  pipes.set("A", node("C", 15));
  pipes.set("B", node("C", 10));
  pipes.set("C", node());
  let r = minCostPipesDefault(pipes);
  check(1, r.cost === 16, `prompt example | Expected: 16, Got: ${r.cost}`);
  const expectedPairs = new Set(
    [["plant", "A"], ["plant", "B"], ["B", "C"]].map((p) => [...p].sort().join("\u0000")),
  );
  const gotPairs = pairSet(r.chosen);
  check(
    2,
    gotPairs.size === expectedPairs.size && [...gotPairs].every((p) => expectedPairs.has(p)),
    `the pipes kept are plant-A, plant-B and B-C | Got: ${fmtPipes(r.chosen)}`,
  );

  let g = new Map<string, Map<string, number>>();
  g.set("plant", node());
  r = minCostPipesDefault(g);
  check(3, r.cost === 0 && r.chosen.length === 0, "no houses: nothing to lay");

  g = new Map();
  g.set("plant", node("A", 4));
  check(4, minCostPipesDefault(g).cost === 4, `one house | Got: ${minCostPipesDefault(g).cost}`);

  g = new Map();
  g.set("plant", node("A", 3));
  g.set("B", node("A", 2));
  check(5, minCostPipesDefault(g).cost === 5, `pipes may be listed from the house's side | Got: ${minCostPipesDefault(g).cost}`);

  g = new Map();
  g.set("plant", node("A", 3));
  g.set("A", node("plant", 7));
  check(
    6,
    minCostPipesDefault(g).cost === 3,
    `a pipe listed twice with different costs uses the cheaper | Got: ${minCostPipesDefault(g).cost}`,
  );

  g = new Map();
  g.set("plant", node("A", 0, "B", 0));
  g.set("A", node("B", 0));
  check(7, minCostPipesDefault(g).cost === 0, `free pipes | Got: ${minCostPipesDefault(g).cost}`);

  g = new Map();
  g.set("p", node("A", 1, "B", 1, "C", 1));
  g.set("A", node("B", 1));
  g.set("B", node("C", 1));
  r = minCostPipes(g, "p");
  check(8, r.cost === 3 && r.chosen.length === 3, `a different plant name, with ties | Got: ${r.cost}`);

  const errors: string[] = [];
  const unreachable = new Map<string, Map<string, number>>();
  unreachable.set("plant", node("A", 1));
  unreachable.set("B", node("C", 1));
  const noPlant = new Map<string, Map<string, number>>();
  noPlant.set("A", node("B", 1));
  const negative = new Map<string, Map<string, number>>();
  negative.set("plant", node("A", -1));
  const errorNames = ["house not reachable", "no plant", "negative cost"];
  const errorData = [unreachable, noPlant, negative];
  for (let i = 0; i < errorData.length; i++) {
    try {
      minCostPipes(errorData[i], "plant");
      errors.push(errorNames[i]);
    } catch (expected: unknown) {
      // expected
    }
  }
  check(
    9,
    errors.length === 0,
    `unreachable houses, a missing plant and negative costs raise an Error | Accepted: [${errors.join(", ")}]`,
  );

  const rng = mulberry32(116);
  let bad = 0;
  let checked = 0;
  let firstBad: Map<string, Map<string, number>> | null = null;
  for (let round = 0; round < 500; round++) {
    const names: string[] = ["plant"];
    const houses = nextInt(rng, 6);
    for (let i = 0; i < houses; i++) {
      names.push(String.fromCharCode(65 + i));
    }
    const data = new Map<string, Map<string, number>>();
    for (const n of names) {
      data.set(n, new Map());
    }
    const pipeCount = nextInt(rng, 10);
    for (let k = 0; k < pipeCount; k++) {
      if (names.length > 1) {
        const ai = nextInt(rng, names.length);
        let bi = nextInt(rng, names.length - 1);
        if (bi >= ai) {
          bi++;
        }
        (data.get(names[ai]) as Map<string, number>).set(names[bi], nextInt(rng, 10));
      }
    }
    const expected = minCostPipesBruteForce(data, "plant");
    let cost: number | null;
    let chosen: Pipe<string>[] = [];
    try {
      const got = minCostPipesDefault(data);
      cost = got.cost;
      chosen = got.chosen;
    } catch (err: unknown) {
      cost = null;
    }
    if (cost !== null) {
      checked++;
    }
    let mismatch = cost !== expected;
    if (!mismatch && cost !== null) {
      let sum = 0;
      for (const p of chosen) {
        sum += p.cost;
      }
      mismatch = chosen.length !== names.length - 1 || sum !== cost;
    }
    if (mismatch) {
      bad++;
      if (firstBad === null) {
        firstBad = data;
      }
    }
  }
  check(
    10,
    bad === 0 && checked > 100,
    "500 seeded random networks match trying every subset of pipes, including " +
      `which are disconnected (${checked} connected) | Bad: ${firstBad === null ? "null" : fmtNested(firstBad)}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
