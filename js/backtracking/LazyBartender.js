/*
 * This problem was asked by Amazon.
 *
 * At a popular bar, each customer has a set of favorite drinks, and will
 * happily accept any drink among this set. For example, in the following
 * situation, customer 0 will be satisfied with drinks 0, 1, 3, or 6.
 *
 * preferences = {
 *     0: [0, 1, 3, 6],
 *     1: [1, 4, 7],
 *     2: [2, 4, 7, 5],
 *     3: [3, 2, 5],
 *     4: [5, 8]
 * }
 *
 * A lazy bartender working at this bar is trying to reduce his effort by
 * limiting the drink recipes he must memorize. Given a dictionary input such
 * as the one above, return the fewest number of drinks he must learn in order
 * to satisfy all customers.
 *
 * For the input above, the answer would be 2, as drinks 1 and 5 will satisfy
 * everyone.
 */

"use strict";

/** Natural ordering for drinks (numbers or strings). */
function compare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Minimum set cover: choose the fewest drinks so every customer likes at least one chosen drink. The problem
 * is NP-hard in general, so this is an exact branch-and-bound search that is fast on realistic bar sizes.
 * - Take the uncovered customer with the FEWEST liked drinks: some drink they like must be chosen, so
 *   branch over exactly those drinks (a small branching factor). Choosing one covers every customer who likes
 *   it.
 * - Prune a branch when it cannot beat the best answer found so far: even if every further drink covered as
 *   many customers as the best single drink can, the customers still uncovered would need at least
 *   ceil(uncovered / best single coverage) more drinks.
 * - The search starts from a greedy cover, which supplies a good bound immediately.
 *
 * `preferences` is a Map {customer -> iterable of drinks}. Returns the chosen drinks as an array sorted by their
 * natural order (one optimal choice; its size is the answer). With no customers it is the empty array. Throws
 * RangeError if some customer likes no drink at all, since nobody can satisfy them. Customers may be any value
 * with a sensible String() form (it breaks ties between equally picky customers); drinks must be mutually
 * comparable with < and >.
 *
 * Time Complexity: exponential in the worst case, O(d^k) for answer size k
 * Space Complexity: O(customers + drinks)
 */
function fewestDrinks(preferences) {
  const prefs = new Map();
  const unsortedCustomersOf = new Map();
  for (const [customer, value] of preferences) {
    const liked = Array.from(value);
    if (liked.length === 0) {
      throw new RangeError(`customer ${customer} has no favorite drinks`);
    }
    prefs.set(customer, liked);
    for (const drink of liked) {
      let set = unsortedCustomersOf.get(drink);
      if (set === undefined) {
        set = new Set();
        unsortedCustomersOf.set(drink, set);
      }
      set.add(customer);
    }
  }
  // TreeMap equivalent: entries ordered by the drinks' natural order.
  const customersOf = new Map(Array.from(unsortedCustomersOf).sort((x, y) => compare(x[0], y[0])));

  let mostCoverage = 1;
  for (const customers of customersOf.values()) {
    mostCoverage = Math.max(mostCoverage, customers.size);
  }

  const search = new Search(prefs, customersOf, mostCoverage);
  search.best = greedy(prefs, customersOf);
  search.run(new Set(prefs.keys()), []);
  return search.best.slice().sort(compare);
}

function greedy(preferences, customersOf) {
  const remaining = new Set(preferences.keys());
  const chosen = [];
  while (remaining.size > 0) {
    let bestDrink = null;
    let bestCount = -1;
    for (const [drink, customers] of customersOf) { // sorted drinks; first maximum wins
      let count = 0;
      for (const customer of customers) {
        if (remaining.has(customer)) {
          count++;
        }
      }
      if (count > bestCount) {
        bestCount = count;
        bestDrink = drink;
      }
    }
    chosen.push(bestDrink);
    for (const customer of customersOf.get(bestDrink)) {
      remaining.delete(customer);
    }
  }
  return chosen;
}

class Search {
  constructor(preferences, customersOf, mostCoverage) {
    this.preferences = preferences;
    this.customersOf = customersOf;
    this.mostCoverage = mostCoverage;
    this.best = [];
  }

  run(uncovered, chosen) {
    if (uncovered.size === 0) {
      if (chosen.length < this.best.length) {
        this.best = chosen.slice();
      }
      return;
    }
    const neededMore = Math.trunc((uncovered.size + this.mostCoverage - 1) / this.mostCoverage);
    if (chosen.length + neededMore >= this.best.length) {
      return;
    }
    // Pivot: fewest liked drinks, ties broken by String(customer).
    let pivot = null;
    let pivotSize = 0;
    let pivotName = "";
    let first = true;
    for (const customer of uncovered) {
      const size = this.preferences.get(customer).length;
      const name = String(customer);
      if (first || size < pivotSize || (size === pivotSize && compare(name, pivotName) < 0)) {
        pivot = customer;
        pivotSize = size;
        pivotName = name;
        first = false;
      }
    }
    const options = Array.from(new Set(this.preferences.get(pivot))).sort(compare);
    for (const drink of options) {
      chosen.push(drink);
      const stillUncovered = new Set(uncovered);
      for (const customer of this.customersOf.get(drink)) {
        stillUncovered.delete(customer);
      }
      this.run(stillUncovered, chosen);
      chosen.pop();
    }
  }
}

/** Independent oracle: try every group of drinks, smallest size first; returns the size of the first that works. */
function fewestDrinksByCombinations(preferences) {
  const all = new Set();
  for (const liked of preferences.values()) {
    for (const drink of liked) {
      all.add(drink);
    }
  }
  const drinks = Array.from(all).sort(compare);
  for (let size = 0; size <= drinks.length; size++) {
    if (anyGroupWorks(preferences, drinks, size, 0, new Set())) {
      return size;
    }
  }
  throw new RangeError("unsatisfiable");
}

function anyGroupWorks(preferences, drinks, size, from, chosen) {
  if (chosen.size === size) {
    for (const liked of preferences.values()) {
      let hit = false;
      for (const drink of liked) {
        if (chosen.has(drink)) {
          hit = true;
          break;
        }
      }
      if (!hit) {
        return false;
      }
    }
    return true;
  }
  for (let i = from; i < drinks.length; i++) {
    chosen.add(drinks[i]);
    const works = anyGroupWorks(preferences, drinks, size, i + 1, chosen);
    chosen.delete(drinks[i]);
    if (works) {
      return true;
    }
  }
  return false;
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
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

/** Seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

/** Same algorithm as Java's Collections.shuffle(list, rnd). */
function shuffle(list, rng) {
  for (let i = list.length; i > 1; i--) {
    const j = rng.nextInt(i);
    const tmp = list[i - 1];
    list[i - 1] = list[j];
    list[j] = tmp;
  }
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function fmtList(list) {
  return `[${list.join(", ")}]`;
}

function fmtPreferences(data) {
  return `{${Array.from(data, ([k, v]) => `${k}=${fmtList(v)}`).join(", ")}}`;
}

function satisfiesAll(preferences, chosen) {
  for (const liked of preferences.values()) {
    let hit = false;
    for (const drink of liked) {
      if (chosen.includes(drink)) {
        hit = true;
        break;
      }
    }
    if (!hit) {
      return false;
    }
  }
  return true;
}

function runTests() {
  const preferences = new Map();
  preferences.set(0, [0, 1, 3, 6]);
  preferences.set(1, [1, 4, 7]);
  preferences.set(2, [2, 4, 7, 5]);
  preferences.set(3, [3, 2, 5]);
  preferences.set(4, [5, 8]);
  let result = fewestDrinks(preferences);
  check(1, result.length === 2, `prompt example: two drinks suffice | Expected: 2 drinks, Got: ${fmtList(result)}`);

  check(2, satisfiesAll(preferences, result) && arraysEqual(result, [1, 5]),
    `the chosen drinks satisfy everyone (the prompt's pair 1 and 5) | Got: ${fmtList(result)}`);

  check(3, fewestDrinks(new Map()).length === 0, "no customers, no drinks to learn");
  check(4, fewestDrinks(new Map([[0, [4]], [1, [4]], [2, [4, 9]]])).length === 1, "one drink everyone likes");
  check(5, fewestDrinks(new Map([[0, [1]], [1, [2]], [2, [3]]])).length === 3, "nobody shares a favorite");

  // Drinks A = {1,2,3,4}, B = {1,3,5}, C = {2,4,6} (customers 1-6). Greedy-by-coverage takes A first and then
  // needs both B and C (3 drinks); the optimum is B + C (2 drinks).
  const tricky = new Map([[1, ["A", "B"]], [2, ["A", "C"]], [3, ["A", "B"]], [4, ["A", "C"]], [5, ["B"]], [6, ["C"]]]);
  const trickyResult = fewestDrinks(tricky);
  check(6, arraysEqual(trickyResult, ["B", "C"]) && fewestDrinksByCombinations(tricky) === 2,
    `a case where the greedy choice (A first) is not optimal | Got: ${fmtList(trickyResult)}`);

  const hopeless = new Map();
  hopeless.set(0, [1]);
  hopeless.set(1, []);
  const raised = throwsError(() => fewestDrinks(hopeless), RangeError);
  check(7, raised, "a customer with no favorite drinks raises RangeError");

  const named = fewestDrinks(new Map([["ann", ["tea", "milk"]], ["bob", ["milk"]], ["cy", ["tea"]]]));
  check(8, arraysEqual(named, ["milk", "tea"]), `string names | Got: ${fmtList(named)}`);

  const rng = new Random(115);
  const bad = [];
  const sizes = new Set();
  for (let round = 0; round < 600; round++) {
    const drinks = 1 + rng.nextInt(8);
    const customers = rng.nextInt(9);
    const data = new Map();
    for (let c = 0; c < customers; c++) {
      const pool = [];
      for (let d = 0; d < drinks; d++) {
        pool.push(d);
      }
      shuffle(pool, rng);
      const count = 1 + rng.nextInt(Math.min(drinks, 4));
      data.set(c, pool.slice(0, count));
    }
    const chosen = fewestDrinks(data);
    sizes.add(chosen.length);
    if (chosen.length !== fewestDrinksByCombinations(data) || !satisfiesAll(data, chosen)) {
      bad.push(fmtPreferences(data));
    }
  }
  const ok = bad.length === 0 && sizes.size >= 3;
  check(9, ok, "600 seeded random bars: the answer is optimal (equals trying every group) and satisfies "
    + `everyone; answer sizes seen: ${fmtList(Array.from(sizes).sort((x, y) => x - y))} | Bad: ${fmtList(bad.slice(0, 1))}`);

  const bar = new Map();
  for (let c = 0; c < 60; c++) {
    bar.set(c, [c % 12, (c * 5 + 3) % 12, (c * 7 + 1) % 12]);
  }
  result = fewestDrinks(bar);
  check(10, result.length === fewestDrinksByCombinations(bar) && satisfiesAll(bar, result),
    `a 60-customer, 12-drink bar is still solved exactly | Got: ${fmtList(result)}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
