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
 * (TypeScript: each flight is a string[] [origin, destination].)
 */

export {};

function compareStrings(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Minimal binary min-heap of strings (natural string order). */
class StringMinHeap {
  private readonly items: string[] = [];

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  add(item: string): void {
    const items = this.items;
    items.push(item);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (compareStrings(items[i], items[parent]) >= 0) {
        break;
      }
      [items[i], items[parent]] = [items[parent], items[i]];
      i = parent;
    }
  }

  poll(): string {
    const items = this.items;
    const top = items[0];
    const last = items.pop() as string;
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const left = 2 * i + 1;
        const right = left + 1;
        let smallest = i;
        if (left < items.length && compareStrings(items[left], items[smallest]) < 0) {
          smallest = left;
        }
        if (right < items.length && compareStrings(items[right], items[smallest]) < 0) {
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
function findItinerary(flights: string[][], start: string): string[] | null {
  const graph = new Map<string, StringMinHeap>();
  for (const flight of flights) {
    let heap = graph.get(flight[0]);
    if (heap === undefined) {
      heap = new StringMinHeap();
      graph.set(flight[0], heap);
    }
    heap.add(flight[1]);
  }

  const route: string[] = [];
  const stack: string[] = [start];
  while (stack.length > 0) {
    const next = graph.get(stack[stack.length - 1]);
    if (next !== undefined && !next.isEmpty()) {
      stack.push(next.poll());
    } else {
      route.push(stack.pop() as string);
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

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function f(origin: string, destination: string): string[] {
  return [origin, destination];
}

/** Java List.toString style: [a, b] (null prints as null). */
function fmtList(list: string[] | null): string {
  return list === null ? "null" : `[${list.join(", ")}]`;
}

function fmtFlights(flights: string[][]): string {
  return `[${flights.map((flight) => fmtList(flight)).join(", ")}]`;
}

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

function main(): void {
  const flightLists: string[][][] = [
    [f("SFO", "HKO"), f("YYZ", "SFO"), f("YUL", "YYZ"), f("HKO", "ORD")],
    [f("SFO", "COM"), f("COM", "YYZ")],
    [f("A", "B"), f("A", "C"), f("B", "C"), f("C", "A")],
    [],   // no flights at all -- itinerary is just the start
  ];
  const starts = ["YUL", "COM", "A", "X"];
  const expecteds: (string[] | null)[] = [
    ["YUL", "YYZ", "SFO", "HKO", "ORD"],
    null,
    ["A", "B", "C", "A", "C"],
    ["X"],
  ];

  let number = 0;
  for (let i = 0; i < flightLists.length; i++) {
    number++;
    const result = findItinerary(flightLists[i], starts[i]);
    const expected = expecteds[i];
    const ok = result === null ? expected === null : expected !== null && sameList(result, expected);
    check(number, ok, `flights=${fmtFlights(flightLists[i])}, start=${starts[i]} | Expected: ${fmtList(expected)}, Got: ${fmtList(result)}`);
  }

  // Extra: a 100000-flight chain (deep for a recursive solution) and a 100000-flight out-and-back route.
  number++;
  const chain: string[][] = [];
  for (let i = 0; i < 100_000; i++) {
    chain.push(f("N" + i, "N" + (i + 1)));
  }
  const chainRoute = findItinerary(chain, "N0");
  check(number, chainRoute !== null && chainRoute.length === 100_001 && chainRoute[100_000] === "N100000",
    "a 100000-flight chain is handled without recursion");

  number++;
  const roundTrip = findItinerary([f("A", "B"), f("B", "A")], "A");
  check(number, roundTrip !== null && sameList(roundTrip, ["A", "B", "A"])
      && findItinerary([f("A", "B"), f("C", "D")], "A") === null,
    "a round trip works; flights that cannot all be used (disconnected) give null");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
