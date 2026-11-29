/*
 * This problem was asked by Square.
 *
 * A competitive runner would like to create a route that starts and ends at
 * his house, with the condition that the route goes entirely uphill at first,
 * and then entirely downhill.
 *
 * Given a dictionary of places of the form {location: elevation}, and a
 * dictionary mapping paths between some of these locations to their
 * corresponding distances, find the length of the shortest route satisfying
 * the condition above. Assume the runner's home is location 0.
 *
 * For example, suppose you are given the following input (in TypeScript, a
 * Map<number, number> of elevations and a PathMap of paths, where
 * Segment(a, b) is the run from a to b):
 *
 * elevations = {0: 5, 1: 25, 2: 15, 3: 20, 4: 10}
 * paths = {
 *     (0, 1): 10,
 *     (0, 2): 8,
 *     (0, 3): 15,
 *     (1, 3): 12,
 *     (2, 4): 10,
 *     (3, 4): 5,
 *     (3, 0): 17,
 *     (4, 0): 10
 * }
 *
 * In this case, the shortest valid path would be 0 -> 2 -> 4 -> 0, with a
 * distance of 28.
 */

export {};

/** A directed path from one place to another: the run from `from` to `to`. */
interface Segment {
  readonly from: number;
  readonly to: number;
}

/**
 * Map from Segment to path length, keyed by value (a later put of an equal Segment replaces the earlier one,
 * like a Java Map with a record key). Lengths are bigint, standing in for Java's long.
 */
class PathMap {
  private readonly entries_ = new Map<string, [Segment, bigint]>();

  put(segment: Segment, length: bigint): void {
    this.entries_.set(`${segment.from},${segment.to}`, [segment, length]);
  }

  entries(): IterableIterator<[Segment, bigint]> {
    return this.entries_.values();
  }
}

class IllegalArgumentError extends Error {}

class NoSuchElementError extends Error {}

interface Leg {
  readonly to: number;
  readonly length: bigint;
}

/** Math.addExact for 64-bit longs. */
function addExact(a: bigint, b: bigint): bigint {
  const sum = a + b;
  if (BigInt.asIntN(64, sum) !== sum) {
    throw new RangeError("long overflow");
  }
  return sum;
}

/** Binary min-heap of [distance, node] pairs ordered by distance, then node. */
class MinHeap {
  private readonly items: [bigint, number][] = [];

  private static less(x: [bigint, number], y: [bigint, number]): boolean {
    return x[0] !== y[0] ? x[0] < y[0] : x[1] < y[1];
  }

  get size(): number {
    return this.items.length;
  }

  add(item: [bigint, number]): void {
    const a = this.items;
    a.push(item);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (!MinHeap.less(a[i], a[p])) {
        break;
      }
      [a[i], a[p]] = [a[p], a[i]];
      i = p;
    }
  }

  poll(): [bigint, number] {
    const a = this.items;
    const top = a[0];
    const last = a.pop() as [bigint, number];
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && MinHeap.less(a[l], a[m])) {
          m = l;
        }
        if (r < a.length && MinHeap.less(a[r], a[m])) {
          m = r;
        }
        if (m === i) {
          break;
        }
        [a[i], a[m]] = [a[m], a[i]];
        i = m;
      }
    }
    return top;
  }
}

function shortestDistances(source: number, adjacency: Map<number, Leg[]>): Map<number, bigint> {
  const distance = new Map<number, bigint>();
  distance.set(source, 0n);
  const heap = new MinHeap();
  heap.add([0n, source]);
  while (heap.size > 0) {
    const top = heap.poll();
    const d = top[0];
    const node = top[1];
    if (d > (distance.get(node) as bigint)) {
      continue;
    }
    for (const leg of adjacency.get(node) ?? []) {
      const candidate = addExact(d, leg.length);
      const known = distance.get(leg.to);
      if (known === undefined || candidate < known) {
        distance.set(leg.to, candidate);
        heap.add([candidate, leg.to]);
      }
    }
  }
  return distance;
}

function elevation(elevations: Map<number, number>, place: number): number {
  const value = elevations.get(place);
  if (value === undefined) {
    throw new NoSuchElementError(`no elevation for place ${place}`);
  }
  return value;
}

function pushLeg(map: Map<number, Leg[]>, key: number, leg: Leg): void {
  const list = map.get(key);
  if (list === undefined) {
    map.set(key, [leg]);
  } else {
    list.push(leg);
  }
}

/**
 * A route is an uphill climb from home to a turning point t followed by a descent from t back home. The two
 * halves do not interact, so the best route through t costs
 * (shortest all-uphill path home to t) + (shortest all-downhill path t to home), and the answer is the
 * minimum over every turning point t other than home. Each half is a Dijkstra search:
 * - climb: from home, using only paths that go to a strictly higher place;
 * - descent: from home on the REVERSED downhill paths (an edge u to v that loses height becomes v to u),
 *   which gives the distance of every place's descent to home.
 *
 * Paths are directed, Segment(a, b) meaning the run from a to b, and a path between places at the same
 * elevation is neither uphill nor downhill, so it is never used. A route needs at least one climbing leg, so
 * home itself is not a valid turning point. Places may be revisited if that is shorter (the prompt does not
 * forbid it).
 *
 * A negative path length raises IllegalArgumentError; a path endpoint without an elevation
 * raises NoSuchElementError. Lengths are bigints (Java long) and sums are overflow-checked
 * (RangeError on 64-bit overflow).
 *
 * Returns the length of the shortest valid route, or null if none exists.
 *
 * Time Complexity: O(E log V)
 * Space Complexity: O(V + E)
 */
function shortestUphillDownhillRoute(
  elevations: Map<number, number>,
  paths: PathMap,
  home: number = 0,
): bigint | null {
  const uphill = new Map<number, Leg[]>();
  const downhillReversed = new Map<number, Leg[]>();
  for (const [segment, length] of paths.entries()) {
    const a = segment.from;
    const b = segment.to;
    if (length < 0n) {
      throw new IllegalArgumentError("path lengths must not be negative");
    }
    const elevationB = elevation(elevations, b);
    const elevationA = elevation(elevations, a);
    if (elevationB > elevationA) {
      pushLeg(uphill, a, { to: b, length });
    } else if (elevationB < elevationA) {
      pushLeg(downhillReversed, b, { to: a, length });
    }
  }

  const climb = shortestDistances(home, uphill);
  const descent = shortestDistances(home, downhillReversed);
  let best: bigint | null = null;
  for (const [t, climbed] of climb) {
    const descended = descent.get(t);
    if (t !== home && descended !== undefined) {
      const total = addExact(climbed, descended);
      if (best === null || total < best) {
        best = total;
      }
    }
  }
  return best;
}

/**
 * Independent oracle: depth-first enumeration of every walk that climbs and then descends, recording each
 * arrival back home. Elevation strictly changes along every step of a phase, so each walk is finite.
 */
function shortestUphillDownhillRouteByEnumeration(
  elevations: Map<number, number>,
  paths: PathMap,
  home: number = 0,
): bigint | null {
  const outgoing = new Map<number, Leg[]>();
  for (const [segment, length] of paths.entries()) {
    pushLeg(outgoing, segment.from, { to: segment.to, length });
  }
  const best: (bigint | null)[] = [null];
  walk(elevations, outgoing, home, home, 0n, true, 0, best);
  return best[0];
}

function walk(
  elevations: Map<number, number>,
  outgoing: Map<number, Leg[]>,
  home: number,
  place: number,
  travelled: bigint,
  climbing: boolean,
  edges: number,
  best: (bigint | null)[],
): void {
  if (!climbing && place === home && edges > 0) {
    const current = best[0];
    if (current === null || travelled < current) {
      best[0] = travelled;
    }
    return;
  }
  for (const leg of outgoing.get(place) ?? []) {
    const here = elevation(elevations, place);
    const there = elevation(elevations, leg.to);
    if (there > here && climbing) {
      walk(elevations, outgoing, home, leg.to, travelled + leg.length, true, edges + 1, best);
    } else if (there < here && edges > 0) {
      walk(elevations, outgoing, home, leg.to, travelled + leg.length, false, edges + 1, best);
    }
  }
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

/** Elevations of places 0, 1, 2, ... in order. */
function elev(...values: number[]): Map<number, number> {
  const map = new Map<number, number>();
  for (let i = 0; i < values.length; i++) {
    map.set(i, values[i]);
  }
  return map;
}

/** Paths from triples [from, to, length]. */
function paths(...triples: [number, number, number][]): PathMap {
  const map = new PathMap();
  for (const t of triples) {
    map.put({ from: t[0], to: t[1] }, BigInt(t[2]));
  }
  return map;
}

function p(from: number, to: number, length: number): [number, number, number] {
  return [from, to, length];
}

/** Java-style text of a nullable Long. */
function fmt(value: bigint | null): string {
  return value === null ? "null" : String(value);
}

function main(): void {
  const elevations = elev(5, 25, 15, 20, 10);
  const prompt = paths(p(0, 1, 10), p(0, 2, 8), p(0, 3, 15), p(1, 3, 12), p(2, 4, 10), p(3, 4, 5), p(3, 0, 17), p(4, 0, 10));
  let result = shortestUphillDownhillRoute(elevations, prompt);
  check(1, result === 28n, `prompt example: 0 -> 2 -> 4 -> 0 | Expected: 28, Got: ${fmt(result)}`);

  result = shortestUphillDownhillRoute(elevations, paths(p(0, 1, 10), p(1, 3, 12), p(3, 0, 17)));
  check(2, result === 39n, `only the route 0 -> 1 -> 3 -> 0 (up, down, down) exists | Expected: 39, Got: ${fmt(result)}`);

  result = shortestUphillDownhillRoute(elev(5, 9), paths(p(0, 1, 4), p(1, 0, 6)));
  check(3, result === 10n, `up to one place and straight back | Got: ${fmt(result)}`);

  result = shortestUphillDownhillRoute(elev(5, 9), paths(p(0, 1, 4)));
  check(4, result === null, `no way back | Got: ${fmt(result)}`);

  result = shortestUphillDownhillRoute(elev(5, 9), paths(p(1, 0, 4)));
  check(5, result === null, `no way up | Got: ${fmt(result)}`);

  result = shortestUphillDownhillRoute(elev(5, 5), paths(p(0, 1, 1), p(1, 0, 1)));
  check(6, result === null, `paths between equal elevations are neither up nor down | Got: ${fmt(result)}`);

  result = shortestUphillDownhillRoute(elev(5), paths());
  check(7, result === null, `home alone: no route (a route needs a climb) | Got: ${fmt(result)}`);

  // Up 0 -> 1 -> 2 (cost 1 + 1), down 2 -> 0 directly (cost 10) = 12; or turn at 1: up 1, down 1 -> 0 (cost 3) = 4.
  result = shortestUphillDownhillRoute(elev(0, 5, 9), paths(p(0, 1, 1), p(1, 2, 1), p(2, 0, 10), p(1, 0, 3)));
  check(8, result === 4n, `the best turning point is not the highest place | Got: ${fmt(result)}`);

  // The climb and the descent may pass through the same middle place.
  result = shortestUphillDownhillRoute(elev(0, 5, 9), paths(p(0, 1, 1), p(1, 2, 1), p(2, 1, 1), p(1, 0, 1)));
  check(9, result === 2n, `up 0 -> 1 and straight back down | Got: ${fmt(result)}`);

  let raised = false;
  try {
    shortestUphillDownhillRoute(elev(1, 2), paths(p(0, 1, -1)));
  } catch (e: unknown) {
    if (e instanceof IllegalArgumentError) {
      raised = true;
    }
  }
  check(10, raised, "a negative path length raises IllegalArgumentException");

  const rng = mulberry32(114);
  let bad = 0;
  let found = 0;
  let missing = 0;
  for (let round = 0; round < 1500; round++) {
    const n = 1 + nextInt(rng, 7);
    const elevRandom = new Map<number, number>();
    for (let i = 0; i < n; i++) {
      elevRandom.set(i, nextInt(rng, 7));
    }
    const data = new PathMap();
    const count = nextInt(rng, 15);
    for (let i = 0; i < count; i++) {
      const a = nextInt(rng, n);
      const b = nextInt(rng, n);
      if (a !== b) {
        data.put({ from: a, to: b }, BigInt(1 + nextInt(rng, 9)));
      }
    }
    const fast = shortestUphillDownhillRoute(elevRandom, data);
    if (fast !== null) {
      found++;
    } else {
      missing++;
    }
    const oracle = shortestUphillDownhillRouteByEnumeration(elevRandom, data);
    if (fast !== oracle) {
      bad++;
    }
  }
  check(
    11,
    bad === 0 && found > 100 && missing > 100,
    `1500 seeded random maps match enumerating every up-then-down walk (${found} with a route, ${missing} without) | Bad: ${bad}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
