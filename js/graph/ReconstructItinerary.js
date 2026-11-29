/*
 * This problem was asked by Facebook.
 *
 * Given an unordered list of flights taken by someone, each represented as
 * (origin, destination) pairs, and a starting airport, compute the
 * person's itinerary. If no such itinerary exists, return null. If there
 * are multiple possible itineraries, return the lexicographically smallest
 * one. All flights must be used in the itinerary.
 *
 * For example, given the list of flights
 * [('SFO', 'HKO'), ('YYZ', 'SFO'), ('YUL', 'YYZ'), ('HKO', 'ORD')] and
 * starting airport 'YUL', you should return the list
 * ['YUL', 'YYZ', 'SFO', 'HKO', 'ORD'].
 *
 * Given the list of flights [('SFO', 'COM'), ('COM', 'YYZ')] and starting
 * airport 'COM', you should return null.
 *
 * Given the list of flights
 * [('A', 'B'), ('A', 'C'), ('B', 'C'), ('C', 'A')] and starting airport
 * 'A', you should return the list ['A', 'B', 'C', 'A', 'C'] even though
 * ['A', 'C', 'A', 'B', 'C'] is also a valid itinerary. However, the first
 * one is lexicographically smaller.
 *
 * (JavaScript: each flight is an array [origin, destination].)
 */

"use strict";

/** Minimal binary min-heap driven by a comparator. */
class MinHeap {
  constructor(compare) {
    this.compare = compare;
    this.items = [];
  }

  get size() {
    return this.items.length;
  }

  isEmpty() {
    return this.items.length === 0;
  }

  add(value) {
    const a = this.items;
    a.push(value);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.compare(a[i], a[p]) >= 0) break;
      [a[i], a[p]] = [a[p], a[i]];
      i = p;
    }
  }

  poll() {
    const a = this.items;
    if (a.length === 0) return null;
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

function compareStrings(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * This is an Eulerian-path problem: use every edge (flight) exactly once. Hierholzer's algorithm builds such
 * a path by repeatedly following unused edges until stuck, then backtracking; a node is appended to the route
 * only once it has no unused outgoing edges left, which -- after reversing -- produces a valid Eulerian path.
 * Using a min-heap of destinations per airport (instead of a plain list) makes the algorithm always explore
 * the lexicographically smallest next hop first, which yields the lexicographically smallest overall route
 * among all valid Eulerian paths. The walk uses an explicit stack, so very long itineraries do not overflow
 * the call stack.
 *
 * Returns null if no itinerary uses every flight.
 *
 * Time Complexity: O(E log E), where E is the number of flights
 * Space Complexity: O(E)
 */
function findItinerary(flights, start) {
  const graph = new Map();
  for (const flight of flights) {
    if (!graph.has(flight[0])) {
      graph.set(flight[0], new MinHeap(compareStrings));
    }
    graph.get(flight[0]).add(flight[1]);
  }

  const route = [];
  const stack = [start];
  while (stack.length > 0) {
    const next = graph.get(stack[stack.length - 1]);
    if (next !== undefined && !next.isEmpty()) {
      stack.push(next.poll());
    } else {
      route.push(stack.pop());
    }
  }
  route.reverse();

  if (route.length !== flights.length + 1) {
    return null;
  }
  return route;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function f(origin, destination) {
  return [origin, destination];
}

function listEquals(a, b) {
  if (a === null || b === null) return a === b;
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function fmt(list) {
  return list === null ? "null" : "[" + list.join(", ") + "]";
}

function fmtFlights(flights) {
  return "[" + flights.map((x) => "[" + x.join(", ") + "]").join(", ") + "]";
}

function runTests() {
  const flightLists = [
    [f("SFO", "HKO"), f("YYZ", "SFO"), f("YUL", "YYZ"), f("HKO", "ORD")],
    [f("SFO", "COM"), f("COM", "YYZ")],
    [f("A", "B"), f("A", "C"), f("B", "C"), f("C", "A")],
    [], // no flights at all -- itinerary is just the start
  ];
  const starts = ["YUL", "COM", "A", "X"];
  const expecteds = [
    ["YUL", "YYZ", "SFO", "HKO", "ORD"],
    null,
    ["A", "B", "C", "A", "C"],
    ["X"],
  ];

  let number = 0;
  for (let i = 0; i < flightLists.length; i++) {
    number++;
    const result = findItinerary(flightLists[i], starts[i]);
    const ok = listEquals(result, expecteds[i]);
    check(number, ok, `flights=${fmtFlights(flightLists[i])}, start=${starts[i]}`
      + ` | Expected: ${fmt(expecteds[i])}, Got: ${fmt(result)}`);
  }

  // Extra: a 100000-flight chain (deep for a recursive solution) and a 100000-flight out-and-back route.
  number++;
  const chain = [];
  for (let i = 0; i < 100000; i++) {
    chain.push(f("N" + i, "N" + (i + 1)));
  }
  const chainRoute = findItinerary(chain, "N0");
  check(number, chainRoute !== null && chainRoute.length === 100001 && chainRoute[100000] === "N100000",
    "a 100000-flight chain is handled without recursion");

  number++;
  check(number, listEquals(findItinerary([f("A", "B"), f("B", "A")], "A"), ["A", "B", "A"])
      && findItinerary([f("A", "B"), f("C", "D")], "A") === null,
    "a round trip works; flights that cannot all be used (disconnected) give null");

  if (failures > 0) process.exitCode = 1;
}

runTests();
