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
 * (In JavaScript the pipes are a Map<string, Map<string, number>> with the same shape.)
 */

"use strict";

/** Seeded PRNG (mulberry32) standing in for java.util.Random(seed). */
class SeededRandom {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  next32() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextInt(bound) {
    return Math.floor((this.next32() / 4294967296) * bound);
  }

  nextDouble() {
    return this.next32() / 4294967296;
  }

  nextBoolean() {
    return this.nextInt(2) === 1;
  }
}

/** Small binary min-heap ordered by a comparator. */
class MinHeap {
  constructor(compare) {
    this.compare = compare;
    this.items = [];
  }

  isEmpty() {
    return this.items.length === 0;
  }

  add(value) {
    const items = this.items;
    items.push(value);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.compare(items[i], items[parent]) >= 0) break;
      [items[i], items[parent]] = [items[parent], items[i]];
      i = parent;
    }
  }

  poll() {
    const items = this.items;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let smallest = i;
        if (l < items.length && this.compare(items[l], items[smallest]) < 0) smallest = l;
        if (r < items.length && this.compare(items[r], items[smallest]) < 0) smallest = r;
        if (smallest === i) break;
        [items[i], items[smallest]] = [items[smallest], items[i]];
        i = smallest;
      }
    }
    return top;
  }
}

/** One chosen pipe between two places. */
class Pipe {
  constructor(a, b, cost) {
    this.a = a;
    this.b = b;
    this.cost = cost;
  }

  toString() {
    return `Pipe[a=${this.a}, b=${this.b}, cost=${this.cost}]`;
  }
}

/** Total cost and the chosen pipes (Python's (total cost, list of (a, b, cost)) tuple). */
class Result {
  constructor(cost, chosen) {
    this.cost = cost;
    this.chosen = chosen;
  }
}

/** Heap entry ordered by (cost, repr(a), repr(b)). */
class Candidate {
  constructor(cost, a, b) {
    this.cost = cost;
    this.a = a;
    this.b = b;
    this.aName = String(a);
    this.bName = String(b);
  }

  static compare(x, y) {
    if (x.cost !== y.cost) return x.cost < y.cost ? -1 : 1;
    if (x.aName !== y.aName) return x.aName < y.aName ? -1 : 1;
    if (x.bName !== y.bName) return x.bName < y.bName ? -1 : 1;
    return 0;
  }
}

/**
 * Every house must be connected, directly or through other houses, to the plant using the cheapest possible set
 * of pipes: a minimum spanning tree of the pipe graph (a cheapest connected set never contains a cycle, since
 * any pipe on a cycle could be dropped). Prim's algorithm grows it from the plant: keep a min-heap of pipes
 * leaving the connected part, and repeatedly add the cheapest pipe that reaches a new house.
 *
 * pipes is {place: {other place: cost}}; each pipe is undirected, so it may be listed from either end
 * or both (if the two listings disagree, the cheaper one is used). Houses that only appear as someone's
 * neighbour are included. Costs must not be negative. Heap ties are broken by the places' string forms
 * (Python's repr), which keeps the result deterministic.
 *
 * Returns the total cost and the chosen pipes. Throws RangeError if
 * plant is not in the graph, a cost is negative, or some house cannot be reached from the plant.
 *
 * Time Complexity: O(E log V)
 * Space Complexity: O(V + E)
 */
function minCostPipes(pipes, plant = "plant") {
  const adjacency = new Map();
  for (const [a, neighbours] of pipes) {
    if (!adjacency.has(a)) adjacency.set(a, new Map());
    for (const [b, cost] of neighbours) {
      if (cost < 0) {
        throw new RangeError("pipe costs must not be negative");
      }
      if (!adjacency.has(b)) adjacency.set(b, new Map());
      mergeMin(adjacency.get(a), b, cost);
      mergeMin(adjacency.get(b), a, cost);
    }
  }
  if (!adjacency.has(plant)) {
    throw new RangeError("'" + plant + "' is not in the pipe graph");
  }

  const connected = new Set();
  connected.add(plant);
  const heap = new MinHeap(Candidate.compare);
  for (const [other, cost] of adjacency.get(plant)) {
    heap.add(new Candidate(cost, plant, other));
  }
  const chosen = [];
  let total = 0;
  while (!heap.isEmpty() && connected.size < adjacency.size) {
    const best = heap.poll();
    if (connected.has(best.b)) {
      continue;
    }
    connected.add(best.b);
    chosen.push(new Pipe(best.a, best.b, best.cost));
    total += best.cost;
    for (const [other, cost] of adjacency.get(best.b)) {
      if (!connected.has(other)) {
        heap.add(new Candidate(cost, best.b, other));
      }
    }
  }

  if (connected.size < adjacency.size) {
    const missing = [];
    for (const place of adjacency.keys()) {
      if (!connected.has(place)) {
        missing.push("'" + place + "'");
      }
    }
    missing.sort();
    throw new RangeError("houses [" + missing.join(", ") + "] cannot be reached from the plant");
  }
  return new Result(total, chosen);
}

function mergeMin(map, key, value) {
  if (!map.has(key) || value < map.get(key)) {
    map.set(key, value);
  }
}

/**
 * Independent oracle: try every subset of pipes and keep the cheapest one that connects everything. Returns null
 * if no subset connects every place to the plant.
 */
function minCostPipesBruteForce(pipes, plant) {
  const ids = new Map();
  const idOf = (x) => {
    if (!ids.has(x)) ids.set(x, ids.size);
    return ids.get(x);
  };
  const edges = new Map();            // pair key -> { ends: [a, b], cost }
  for (const [a, neighbours] of pipes) {
    for (const [b, cost] of neighbours) {
      const ia = idOf(a);
      const ib = idOf(b);
      const key = Math.min(ia, ib) + "," + Math.max(ia, ib);
      if (!edges.has(key) || cost < edges.get(key).cost) {
        edges.set(key, { ends: [a, b], cost });
      }
    }
  }
  const nodes = new Set();
  nodes.add(plant);
  for (const [a, neighbours] of pipes) {
    nodes.add(a);
    for (const b of neighbours.keys()) nodes.add(b);
  }
  const edgeList = [...edges.values()];
  let best = null;
  for (let mask = 0; mask < (1 << edgeList.length); mask++) {
    const picked = [];
    let cost = 0;
    for (let i = 0; i < edgeList.length; i++) {
      if (((mask >> i) & 1) === 1) {
        picked.push(edgeList[i].ends);
        cost += edgeList[i].cost;
      }
    }
    if (best !== null && cost >= best) {
      continue;
    }
    const reached = new Set();
    reached.add(plant);
    const frontier = [plant];
    while (frontier.length > 0) {
      const here = frontier.pop();
      for (const ends of picked) {
        if (ends[0] === here || ends[1] === here) {
          let there = here;
          for (const x of ends) {
            if (x !== here) {
              there = x;
            }
          }
          if (!reached.has(there)) {
            reached.add(there);
            frontier.push(there);
          }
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

/** Builds {other: cost} from alternating place / cost arguments: node("A", 2, "C", 3). */
function node(...pairs) {
  const m = new Map();
  for (let i = 0; i < pairs.length; i += 2) {
    m.set(pairs[i], pairs[i + 1]);
  }
  return m;
}

/** Set of unordered endpoint pairs, each encoded as a sorted "x|y" string. */
function pairSet(chosen) {
  const result = new Set();
  for (const p of chosen) {
    result.add([p.a, p.b].sort().join("|"));
  }
  return result;
}

function setsEqual(a, b) {
  if (a.size !== b.size) return false;
  for (const x of a) if (!b.has(x)) return false;
  return true;
}

function fmt(x) {
  if (Array.isArray(x)) return "[" + x.map(fmt).join(", ") + "]";
  if (x instanceof Map) return "{" + [...x].map(([k, v]) => `${k}=${fmt(v)}`).join(", ") + "}";
  return String(x);
}

function runTests() {
  const pipes = new Map();
  pipes.set("plant", node("A", 1, "B", 5, "C", 20));
  pipes.set("A", node("C", 15));
  pipes.set("B", node("C", 10));
  pipes.set("C", node());
  let r = minCostPipes(pipes);
  check(1, r.cost === 16, "prompt example | Expected: 16, Got: " + r.cost);
  check(2, setsEqual(pairSet(r.chosen), new Set(["A|plant", "B|plant", "B|C"])),
    "the pipes kept are plant-A, plant-B and B-C | Got: " + fmt(r.chosen));

  let g = new Map();
  g.set("plant", node());
  r = minCostPipes(g);
  check(3, r.cost === 0 && r.chosen.length === 0, "no houses: nothing to lay");

  g = new Map();
  g.set("plant", node("A", 4));
  check(4, minCostPipes(g).cost === 4, "one house | Got: " + minCostPipes(g).cost);

  g = new Map();
  g.set("plant", node("A", 3));
  g.set("B", node("A", 2));
  check(5, minCostPipes(g).cost === 5, "pipes may be listed from the house's side | Got: " + minCostPipes(g).cost);

  g = new Map();
  g.set("plant", node("A", 3));
  g.set("A", node("plant", 7));
  check(6, minCostPipes(g).cost === 3, "a pipe listed twice with different costs uses the cheaper | Got: "
    + minCostPipes(g).cost);

  g = new Map();
  g.set("plant", node("A", 0, "B", 0));
  g.set("A", node("B", 0));
  check(7, minCostPipes(g).cost === 0, "free pipes | Got: " + minCostPipes(g).cost);

  g = new Map();
  g.set("p", node("A", 1, "B", 1, "C", 1));
  g.set("A", node("B", 1));
  g.set("B", node("C", 1));
  r = minCostPipes(g, "p");
  check(8, r.cost === 3 && r.chosen.length === 3, "a different plant name, with ties | Got: " + r.cost);

  const errors = [];
  const unreachable = new Map();
  unreachable.set("plant", node("A", 1));
  unreachable.set("B", node("C", 1));
  const noPlant = new Map();
  noPlant.set("A", node("B", 1));
  const negative = new Map();
  negative.set("plant", node("A", -1));
  const errorNames = ["house not reachable", "no plant", "negative cost"];
  const errorData = [unreachable, noPlant, negative];
  for (let i = 0; i < errorData.length; i++) {
    if (!throwsError(() => minCostPipes(errorData[i], "plant"), RangeError)) {
      errors.push(errorNames[i]);
    }
  }
  check(9, errors.length === 0,
    "unreachable houses, a missing plant and negative costs raise RangeError | Accepted: " + fmt(errors));

  const rng = new SeededRandom(116);
  let bad = 0;
  let checked = 0;
  let firstBad = null;
  for (let round = 0; round < 500; round++) {
    const names = ["plant"];
    const houses = rng.nextInt(6);
    for (let i = 0; i < houses; i++) {
      names.push(String.fromCharCode(65 + i));
    }
    const data = new Map();
    for (const n of names) {
      data.set(n, new Map());
    }
    const pipeCount = rng.nextInt(10);
    for (let k = 0; k < pipeCount; k++) {
      if (names.length > 1) {
        const ai = rng.nextInt(names.length);
        let bi = rng.nextInt(names.length - 1);
        if (bi >= ai) {
          bi++;
        }
        data.get(names[ai]).set(names[bi], rng.nextInt(10));
      }
    }
    const expected = minCostPipesBruteForce(data, "plant");
    let cost;
    let chosen = null;
    try {
      const got = minCostPipes(data);
      cost = got.cost;
      chosen = got.chosen;
    } catch (e) {
      if (!(e instanceof RangeError)) throw e;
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
  check(10, bad === 0 && checked > 100, "500 seeded random networks match trying every subset of pipes, including "
    + "which are disconnected (" + checked + " connected) | Bad: " + (firstBad === null ? "null" : fmt(firstBad)));

  if (failures > 0) process.exitCode = 1;
}

runTests();
