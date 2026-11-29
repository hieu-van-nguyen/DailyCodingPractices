/*
 * This problem was asked by Airbnb.
 *
 * You are given a huge list of airline ticket prices between different cities
 * around the world on a given day. These are all direct flights. Each element
 * in the list has the format (source_city, destination, price).
 *
 * Consider a user who is willing to take up to k connections from their origin
 * city A to their destination B. Find the cheapest fare possible for this
 * journey and print the itinerary for that journey.
 *
 * For example, our traveler wants to go from JFK to LAX with up to 3
 * connections, and our input flights are as follows:
 *
 * [
 *     ('JFK', 'ATL', 150),
 *     ('ATL', 'SFO', 400),
 *     ('ORD', 'LAX', 200),
 *     ('LAX', 'DFW', 80),
 *     ('JFK', 'HKG', 800),
 *     ('ATL', 'ORD', 90),
 *     ('JFK', 'LAX', 500),
 * ]
 *
 * Due to some improbably low flight prices, the cheapest itinerary would be
 * JFK -> ATL -> ORD -> LAX, costing $440.
 *
 * (In TypeScript a flight is {@code new Flight(source, destination, price)}.)
 */

export {};

/**
 * A direct flight (source_city, destination, price). Prices are `number`: every fare and sum here stays far
 * below 2^53, and the sums are overflow-checked (Java used long with Math.addExact).
 */
class Flight {
  readonly source: string;
  readonly destination: string;
  readonly price: number;

  constructor(source: string, destination: string, price: number) {
    this.source = source;
    this.destination = destination;
    this.price = price;
  }
}

/** The cheapest fare and the cities visited, origin first. */
class Itinerary {
  readonly price: number;
  readonly route: string[];

  constructor(price: number, route: string[]) {
    this.price = price;
    this.route = route;
  }

  equals(other: Itinerary | null): boolean {
    return other !== null && this.price === other.price
      && this.route.length === other.route.length && this.route.every((c, i) => c === other.route[i]);
  }

  toString(): string {
    return `Itinerary[price=${this.price}, route=[${this.route.join(", ")}]]`;
  }
}

/** Overflow-checked addition (Math.addExact analogue; stays exact below 2^53). */
function addExact(a: number, b: number): number {
  const sum = a + b;
  if (!Number.isSafeInteger(sum)) {
    throw new RangeError("overflow");
  }
  return sum;
}

/**
 * A journey with at most k connections uses at most k + 1 flights (connections are the stops in between).
 * That makes it a shortest path with a limit on the number of edges, solved by Bellman-Ford run for exactly
 * k + 1 rounds: after round r, best[city] is the cheapest fare to reach that city using at most r flights,
 * and each round extends every route by one more flight, reading from the PREVIOUS round's table so a route
 * never gets an extra flight within a single round. Plain Dijkstra would be wrong here: the cheapest route
 * may exceed the limit, and a pricier one with fewer flights is the correct answer. Each city remembers the
 * flight (and previous city) that produced its best fare so the itinerary can be rebuilt.
 *
 * Prices must not be negative (Error, as for a negative k). Origin =
 * destination is a free trip of zero flights. Returns null if the destination cannot be reached within the
 * limit. If several itineraries tie, one of them is returned. Fares are summed with an overflow-checked add.
 *
 * Time Complexity: O(k * F) for F flights, much better than enumerating routes
 * Space Complexity: O(k * C) to keep each round's predecessors, C cities
 */
function cheapestItinerary(flights: readonly Flight[], origin: string, destination: string, k: number): Itinerary | null {
  if (k < 0) {
    throw new Error("k must not be negative");
  }
  for (const flight of flights) {
    if (flight.price < 0) {
      throw new Error("prices must not be negative");
    }
  }
  if (origin === destination) {
    return new Itinerary(0, [origin]);
  }

  let best = new Map<string, number>();
  best.set(origin, 0);
  // history[r].get(city) = previous city on the best route using r + 1 flights
  const history: Array<Map<string, string>> = [];
  for (let round = 0; round <= k; round++) {
    const updated = new Map<string, number>(best);
    const cameFrom = new Map<string, string>();
    for (const flight of flights) {
      const sourceFare = best.get(flight.source);
      if (sourceFare === undefined) {
        continue;
      }
      const candidate = addExact(sourceFare, flight.price);
      const current = updated.get(flight.destination);
      if (current === undefined || candidate < current) {
        updated.set(flight.destination, candidate);
        cameFrom.set(flight.destination, flight.source);
      }
    }
    best = updated;
    history.push(cameFrom);
  }

  const fare = best.get(destination);
  if (fare === undefined) {
    return null;
  }
  // Rebuild: walk backwards through the rounds, taking the round in which the city's fare last improved.
  const route: string[] = [destination];
  let city = destination;
  let roundIndex = history.length - 1;
  while (city !== origin) {
    while (!history[roundIndex].has(city)) {
      roundIndex--;
    }
    city = history[roundIndex].get(city) as string;
    roundIndex--;
    route.push(city);
  }
  route.reverse();
  return new Itinerary(fare, route);
}

/**
 * Prints the cheapest itinerary and fare, as the prompt asks, through `out` (default: standard output); one
 * line terminated by "\n".
 */
function printItinerary(
  flights: readonly Flight[], origin: string, destination: string, k: number,
  out: (s: string) => void = (s: string): void => {
    process.stdout.write(s);
  },
): void {
  const result = cheapestItinerary(flights, origin, destination, k);
  if (result === null) {
    out(`No journey from ${origin} to ${destination} with at most ${k} connections\n`);
  } else {
    out(`${result.route.join(" -> ")}, costing $${result.price}\n`);
  }
}

/**
 * Independent oracle: depth-first search over every walk of at most k + 1 flights. Returns the cheapest fare,
 * or null when the destination cannot be reached.
 */
function cheapestFareByEnumeration(flights: readonly Flight[], origin: string, destination: string, k: number): number | null {
  if (origin === destination) {
    return 0;
  }
  const outgoing = new Map<string, Flight[]>();
  for (const flight of flights) {
    const list = outgoing.get(flight.source);
    if (list === undefined) {
      outgoing.set(flight.source, [flight]);
    } else {
      list.push(flight);
    }
  }
  const best: Array<number | null> = [null];
  walk(outgoing, destination, k, origin, 0, 0, best);
  return best[0];
}

function walk(
  outgoing: Map<string, Flight[]>, destination: string, k: number, city: string, spent: number,
  flightsUsed: number, best: Array<number | null>,
): void {
  if (city === destination) {
    if (best[0] === null || spent < best[0]) {
      best[0] = spent;
    }
    return;
  }
  if (flightsUsed === k + 1) {
    return;
  }
  for (const flight of outgoing.get(city) ?? []) {
    walk(outgoing, destination, k, flight.destination, spent + flight.price, flightsUsed + 1, best);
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

function f(source: string, destination: string, price: number): Flight {
  return new Flight(source, destination, price);
}

function str(result: Itinerary | null): string {
  return result === null ? "null" : result.toString();
}

function main(): void {
  const flights: Flight[] = [f("JFK", "ATL", 150), f("ATL", "SFO", 400), f("ORD", "LAX", 200), f("LAX", "DFW", 80),
    f("JFK", "HKG", 800), f("ATL", "ORD", 90), f("JFK", "LAX", 500)];
  let result = cheapestItinerary(flights, "JFK", "LAX", 3);
  check(1, new Itinerary(440, ["JFK", "ATL", "ORD", "LAX"]).equals(result),
    `prompt example | Expected: 440 [JFK, ATL, ORD, LAX], Got: ${str(result)}`);

  result = cheapestItinerary(flights, "JFK", "LAX", 1);
  check(2, new Itinerary(500, ["JFK", "LAX"]).equals(result),
    `with only one connection allowed the 2-connection route is out, leaving the direct flight | Got: ${str(result)}`);

  result = cheapestItinerary(flights, "JFK", "LAX", 0);
  check(3, new Itinerary(500, ["JFK", "LAX"]).equals(result), `no connections: the direct flight | Got: ${str(result)}`);

  check(4, new Itinerary(580, ["JFK", "LAX", "DFW"]).equals(cheapestItinerary(flights, "JFK", "DFW", 1))
      && new Itinerary(520, ["JFK", "ATL", "ORD", "LAX", "DFW"]).equals(cheapestItinerary(flights, "JFK", "DFW", 3)),
    "the limit changes the answer: 580 via one connection, 520 with three");
  check(5, cheapestItinerary(flights, "DFW", "JFK", 5) === null && cheapestItinerary(flights, "JFK", "XXX", 5) === null,
    "no route (wrong direction, unknown city)");
  check(6, new Itinerary(0, ["JFK"]).equals(cheapestItinerary(flights, "JFK", "JFK", 0)), "already there");

  let printed = "";
  const capture = (s: string): void => {
    printed += s;
  };
  printItinerary(flights, "JFK", "LAX", 3, capture);
  printItinerary(flights, "LAX", "JFK", 3, capture);
  check(7, printed === "JFK -> ATL -> ORD -> LAX, costing $440\nNo journey from LAX to JFK with at most 3 connections\n",
    `the itinerary is printed in the prompt's style | Got: "${printed.replaceAll("\n", "\\n")}"`);

  let errors = 0;
  try {
    cheapestItinerary(flights, "JFK", "LAX", -1);
    errors++;
  } catch (e: unknown) {
    // expected
  }
  try {
    cheapestItinerary([f("A", "B", -5)], "A", "B", 1);
    errors++;
  } catch (e: unknown) {
    // expected
  }
  check(8, errors === 0, "negative k or negative prices raise IllegalArgumentException");

  const rng = mulberry32(153);
  let bad = 0;
  let reachable = 0;
  let unreachable = 0;
  for (let round = 0; round < 1500; round++) {
    const cityCount = nextInt(rng, 5) + 2;
    const cities: string[] = [];
    for (let i = 0; i < cityCount; i++) {
      cities.push(String.fromCharCode(65 + i));
    }
    const data: Flight[] = [];
    const flightCount = nextInt(rng, 13);
    for (let i = 0; i < flightCount; i++) {
      data.push(f(cities[nextInt(rng, cityCount)], cities[nextInt(rng, cityCount)], nextInt(rng, 21)));
    }
    const origin = cities[nextInt(rng, cityCount)];
    const destination = cities[nextInt(rng, cityCount)];
    const k = nextInt(rng, 5);
    const found = cheapestItinerary(data, origin, destination, k);
    const expected = cheapestFareByEnumeration(data, origin, destination, k);
    if (expected !== null) {
      reachable++;
    } else {
      unreachable++;
    }
    let valid = true;
    if (found !== null) {
      const route = found.route;
      let total = 0;
      let realLegs = true;
      for (let i = 0; i + 1 < route.length; i++) {
        let cheapest = Number.POSITIVE_INFINITY;
        for (const fl of data) {
          if (fl.source === route[i] && fl.destination === route[i + 1]) {
            cheapest = Math.min(cheapest, fl.price);
          }
        }
        if (cheapest === Number.POSITIVE_INFINITY) {
          realLegs = false;
        } else {
          total += cheapest;
        }
      }
      valid = route[0] === origin && route[route.length - 1] === destination
        && route.length - 1 <= k + 1 && realLegs && total === found.price;
    }
    const foundPrice = found === null ? null : found.price;
    if (foundPrice !== expected || !valid) {
      bad++;
    }
  }
  const ok = bad === 0 && reachable > 200 && unreachable > 100;
  check(9, ok, "1500 seeded random networks: the fare equals the exhaustive search, and the itinerary is made of real "
    + `flights within the limit that add up to it (${reachable} reachable, ${unreachable} not) | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
