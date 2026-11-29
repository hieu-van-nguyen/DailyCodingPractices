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
 * For example, suppose you are given the following input (in JavaScript, a
 * Map of elevations {place: elevation} and a Map of paths from segmentKey(a, b)
 * to {segment: Segment(a, b), length}, where Segment(a, b) is the run from a to b):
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

"use strict";

/** A directed path from one place to another: the run from `from` to `to`. */
class Segment {
  constructor(from, to) {
    this.from = from;
    this.to = to;
  }
}

/** Map key for a Segment (JS Maps compare objects by identity, so paths are keyed by this string). */
function segmentKey(segment) {
  return `${segment.from},${segment.to}`;
}

/** Sets the length of a Segment in a paths Map (a later put for the same Segment replaces the earlier one). */
function putPath(paths, segment, length) {
  paths.set(segmentKey(segment), { segment, length });
}

class NoSuchElementError extends Error {}

/** Small binary min-heap taking a comparator. */
class MinHeap {
  constructor(compare) {
    this.compare = compare;
    this.items = [];
  }

  get size() {
    return this.items.length;
  }

  push(item) {
    const a = this.items;
    a.push(item);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.compare(a[i], a[p]) >= 0) break;
      [a[i], a[p]] = [a[p], a[i]];
      i = p;
    }
  }

  pop() {
    const a = this.items;
    const top = a[0];
    const last = a.pop();
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && this.compare(a[l], a[m]) < 0) m = l;
        if (r < a.length && this.compare(a[r], a[m]) < 0) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]];
        i = m;
      }
    }
    return top;
  }
}

/** Sum of two non-negative lengths; RangeError when the result is not an exactly representable integer. */
function addExact(a, b) {
  const sum = a + b;
  if (!Number.isSafeInteger(sum)) {
    throw new RangeError("length overflow");
  }
  return sum;
}

function shortestDistances(source, adjacency) {
  const distance = new Map();
  distance.set(source, 0);
  const heap = new MinHeap((x, y) => (x[0] !== y[0] ? x[0] - y[0] : x[1] - y[1]));
  heap.push([0, source]);
  while (heap.size > 0) {
    const [d, node] = heap.pop();
    if (d > distance.get(node)) {
      continue;
    }
    for (const leg of adjacency.get(node) || []) {
      const candidate = addExact(d, leg.length);
      const known = distance.get(leg.to);
      if (known === undefined || candidate < known) {
        distance.set(leg.to, candidate);
        heap.push([candidate, leg.to]);
      }
    }
  }
  return distance;
}

function elevation(elevations, place) {
  const value = elevations.get(place);
  if (value === undefined) {
    throw new NoSuchElementError(`no elevation for place ${place}`);
  }
  return value;
}

function addLeg(adjacency, from, to, length) {
  if (!adjacency.has(from)) {
    adjacency.set(from, []);
  }
  adjacency.get(from).push({ to, length });
}

/**
 * A route is an uphill climb from home to a turning point t followed by a descent from t back home. The two
 * halves do not interact, so the best route through t costs
 * (shortest all-uphill path home to t) + (shortest all-downhill path t to home), and the answer is the
 * minimum over every turning point t other than home. Each half is a Dijkstra search:
 * - climb: from home, using only paths that go to a strictly higher place;
 * - descent: from home on the REVERSED downhill paths (an edge u to v that loses height becomes v to u),
 *   which gives the distance of every place's descent to home.
 * Paths are directed, Segment(a, b) meaning the run from a to b, and a path between places at the same
 * elevation is neither uphill nor downhill, so it is never used. A route needs at least one climbing leg, so
 * home itself is not a valid turning point. Places may be revisited if that is shorter (the prompt does not
 * forbid it).
 *
 * A negative path length raises RangeError; a path endpoint without an elevation
 * raises NoSuchElementError. Lengths are Numbers and sums are checked with addExact
 * (RangeError when a sum is not a safe integer).
 *
 * Returns the length of the shortest valid route, or null if none exists. `home` defaults to location 0.
 *
 * Time Complexity: O(E log V)
 * Space Complexity: O(V + E)
 */
function shortestUphillDownhillRoute(elevations, paths, home = 0) {
  const uphill = new Map();
  const downhillReversed = new Map();
  for (const { segment, length } of paths.values()) {
    const a = segment.from;
    const b = segment.to;
    if (length < 0) {
      throw new RangeError("path lengths must not be negative");
    }
    const elevationB = elevation(elevations, b);
    const elevationA = elevation(elevations, a);
    if (elevationB > elevationA) {
      addLeg(uphill, a, b, length);
    } else if (elevationB < elevationA) {
      addLeg(downhillReversed, b, a, length);
    }
  }

  const climb = shortestDistances(home, uphill);
  const descent = shortestDistances(home, downhillReversed);
  let best = null;
  for (const [t, climbLength] of climb) {
    if (t !== home && descent.has(t)) {
      const total = addExact(climbLength, descent.get(t));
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
function shortestUphillDownhillRouteByEnumeration(elevations, paths, home = 0) {
  const outgoing = new Map();
  for (const { segment, length } of paths.values()) {
    addLeg(outgoing, segment.from, segment.to, length);
  }
  const best = [null];
  walk(elevations, outgoing, home, home, 0, true, 0, best);
  return best[0];
}

function walk(elevations, outgoing, home, place, travelled, climbing, edges, best) {
  if (!climbing && place === home && edges > 0) {
    if (best[0] === null || travelled < best[0]) {
      best[0] = travelled;
    }
    return;
  }
  for (const leg of outgoing.get(place) || []) {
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

/** Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextInt32() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextDouble() {
    return this.nextInt32() / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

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

/** Elevations of places 0, 1, 2, ... in order. */
function elev(...values) {
  const map = new Map();
  for (let i = 0; i < values.length; i++) {
    map.set(i, values[i]);
  }
  return map;
}

/** Paths from triples [from, to, length]. */
function paths(...triples) {
  const map = new Map();
  for (const t of triples) {
    putPath(map, new Segment(t[0], t[1]), t[2]);
  }
  return map;
}

function p(from, to, length) {
  return [from, to, length];
}

function runTests() {
  const elevations = elev(5, 25, 15, 20, 10);
  const prompt = paths(p(0, 1, 10), p(0, 2, 8), p(0, 3, 15), p(1, 3, 12), p(2, 4, 10), p(3, 4, 5),
    p(3, 0, 17), p(4, 0, 10));
  let result = shortestUphillDownhillRoute(elevations, prompt);
  check(1, result === 28, "prompt example: 0 -> 2 -> 4 -> 0 | Expected: 28, Got: " + result);

  result = shortestUphillDownhillRoute(elevations, paths(p(0, 1, 10), p(1, 3, 12), p(3, 0, 17)));
  check(2, result === 39,
    "only the route 0 -> 1 -> 3 -> 0 (up, down, down) exists | Expected: 39, Got: " + result);

  result = shortestUphillDownhillRoute(elev(5, 9), paths(p(0, 1, 4), p(1, 0, 6)));
  check(3, result === 10, "up to one place and straight back | Got: " + result);

  result = shortestUphillDownhillRoute(elev(5, 9), paths(p(0, 1, 4)));
  check(4, result === null, "no way back | Got: " + result);

  result = shortestUphillDownhillRoute(elev(5, 9), paths(p(1, 0, 4)));
  check(5, result === null, "no way up | Got: " + result);

  result = shortestUphillDownhillRoute(elev(5, 5), paths(p(0, 1, 1), p(1, 0, 1)));
  check(6, result === null, "paths between equal elevations are neither up nor down | Got: " + result);

  result = shortestUphillDownhillRoute(elev(5), paths());
  check(7, result === null, "home alone: no route (a route needs a climb) | Got: " + result);

  // Up 0 -> 1 -> 2 (cost 1 + 1), down 2 -> 0 directly (cost 10) = 12; or turn at 1: up 1, down 1 -> 0 (cost 3) = 4.
  result = shortestUphillDownhillRoute(elev(0, 5, 9), paths(p(0, 1, 1), p(1, 2, 1), p(2, 0, 10), p(1, 0, 3)));
  check(8, result === 4, "the best turning point is not the highest place | Got: " + result);

  // The climb and the descent may pass through the same middle place.
  result = shortestUphillDownhillRoute(elev(0, 5, 9), paths(p(0, 1, 1), p(1, 2, 1), p(2, 1, 1), p(1, 0, 1)));
  check(9, result === 2, "up 0 -> 1 and straight back down | Got: " + result);

  const raised = throwsError(() => shortestUphillDownhillRoute(elev(1, 2), paths(p(0, 1, -1))), RangeError);
  check(10, raised, "a negative path length raises IllegalArgumentException");

  const rng = new Random(114);
  let bad = 0;
  let found = 0;
  let missing = 0;
  for (let round = 0; round < 1500; round++) {
    const n = 1 + rng.nextInt(7);
    const e = new Map();
    for (let i = 0; i < n; i++) {
      e.set(i, rng.nextInt(7));
    }
    const data = new Map();
    const count = rng.nextInt(15);
    for (let i = 0; i < count; i++) {
      const a = rng.nextInt(n);
      const b = rng.nextInt(n);
      if (a !== b) {
        putPath(data, new Segment(a, b), 1 + rng.nextInt(9));
      }
    }
    const fast = shortestUphillDownhillRoute(e, data);
    if (fast !== null) {
      found++;
    } else {
      missing++;
    }
    const oracle = shortestUphillDownhillRouteByEnumeration(e, data);
    if (fast !== oracle) {
      bad++;
    }
  }
  check(11, bad === 0 && found > 100 && missing > 100,
    "1500 seeded random maps match enumerating every up-then-down walk (" + found + " with a route, "
    + missing + " without) | Bad: " + bad);

  if (failures > 0) process.exitCode = 1;
}

runTests();
