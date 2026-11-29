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

export {};

type Drink = number | string;

function compareDrinks<D extends Drink>(a: D, b: D): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Sorted, de-duplicated copy (what Java's TreeSet gives). */
function sortedUnique<D extends Drink>(items: Iterable<D>): D[] {
  return [...new Set(items)].sort(compareDrinks);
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
 * Returns the chosen drinks as an array sorted by their natural order (one optimal choice; its size is the
 * answer). With no customers it is the empty array. Throws Error if some customer likes no drink at all,
 * since nobody can satisfy them. Customers may be any type with a sensible String() form (it breaks ties
 * between equally picky customers); drinks must be numbers or strings.
 *
 * Time Complexity: exponential in the worst case, O(d^k) for answer size k
 * Space Complexity: O(customers + drinks)
 */
function fewestDrinks<C, D extends Drink>(preferences: ReadonlyMap<C, readonly D[]>): D[] {
  const unsorted = new Map<D, Set<C>>();
  for (const [customer, liked] of preferences) {
    if (liked.length === 0) {
      throw new Error(`customer ${String(customer)} has no favorite drinks`);
    }
    for (const drink of liked) {
      let customers = unsorted.get(drink);
      if (customers === undefined) {
        customers = new Set<C>();
        unsorted.set(drink, customers);
      }
      customers.add(customer);
    }
  }
  // Like Java's TreeMap: iterate drinks in sorted order.
  const customersOf = new Map<D, Set<C>>();
  for (const drink of [...unsorted.keys()].sort(compareDrinks)) {
    customersOf.set(drink, unsorted.get(drink)!);
  }
  let mostCoverage = 1;
  for (const customers of customersOf.values()) {
    mostCoverage = Math.max(mostCoverage, customers.size);
  }

  const search = new Search<C, D>(preferences, customersOf, mostCoverage, greedy(preferences, customersOf));
  search.run(new Set(preferences.keys()), []);
  return [...search.best].sort(compareDrinks);
}

function greedy<C, D extends Drink>(preferences: ReadonlyMap<C, readonly D[]>, customersOf: ReadonlyMap<D, Set<C>>): D[] {
  const remaining = new Set<C>(preferences.keys());
  const chosen: D[] = [];
  while (remaining.size > 0) {
    let bestDrink: D | undefined;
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
    chosen.push(bestDrink as D);
    for (const customer of customersOf.get(bestDrink as D)!) {
      remaining.delete(customer);
    }
  }
  return chosen;
}

class Search<C, D extends Drink> {
  private readonly preferences: ReadonlyMap<C, readonly D[]>;
  private readonly customersOf: ReadonlyMap<D, Set<C>>;
  private readonly mostCoverage: number;
  best: D[];

  constructor(
    preferences: ReadonlyMap<C, readonly D[]>,
    customersOf: ReadonlyMap<D, Set<C>>,
    mostCoverage: number,
    initialBest: D[],
  ) {
    this.preferences = preferences;
    this.customersOf = customersOf;
    this.mostCoverage = mostCoverage;
    this.best = initialBest;
  }

  run(uncovered: Set<C>, chosen: D[]): void {
    if (uncovered.size === 0) {
      if (chosen.length < this.best.length) {
        this.best = [...chosen];
      }
      return;
    }
    const neededMore = Math.trunc((uncovered.size + this.mostCoverage - 1) / this.mostCoverage);
    if (chosen.length + neededMore >= this.best.length) {
      return;
    }
    // Pivot: fewest liked drinks, ties broken by String(customer).
    let pivot: C | undefined;
    let pivotSize = Infinity;
    let pivotName = "";
    let first = true;
    for (const customer of uncovered) {
      const size = this.preferences.get(customer)!.length;
      const name = String(customer);
      if (first || size < pivotSize || (size === pivotSize && name < pivotName)) {
        pivot = customer;
        pivotSize = size;
        pivotName = name;
        first = false;
      }
    }
    for (const drink of sortedUnique(this.preferences.get(pivot as C)!)) {
      chosen.push(drink);
      const stillUncovered = new Set(uncovered);
      for (const customer of this.customersOf.get(drink)!) {
        stillUncovered.delete(customer);
      }
      this.run(stillUncovered, chosen);
      chosen.pop();
    }
  }
}

/** Independent oracle: try every group of drinks, smallest size first; returns the size of the first that works. */
function fewestDrinksByCombinations<C, D extends Drink>(preferences: ReadonlyMap<C, readonly D[]>): number {
  const all = new Set<D>();
  for (const liked of preferences.values()) {
    for (const drink of liked) {
      all.add(drink);
    }
  }
  const drinks = sortedUnique(all);
  for (let size = 0; size <= drinks.length; size++) {
    if (anyGroupWorks(preferences, drinks, size, 0, new Set<D>())) {
      return size;
    }
  }
  throw new Error("unsatisfiable");
}

function anyGroupWorks<C, D>(
  preferences: ReadonlyMap<C, readonly D[]>,
  drinks: readonly D[],
  size: number,
  from: number,
  chosen: Set<D>,
): boolean {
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
    const drink = drinks[i] as D;
    chosen.add(drink);
    const works = anyGroupWorks(preferences, drinks, size, i + 1, chosen);
    chosen.delete(drink);
    if (works) {
      return true;
    }
  }
  return false;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java List.toString() style: [a, b]. */
function fmt(list: readonly unknown[]): string {
  return `[${list.join(", ")}]`;
}

/** Java Map.toString() style: {0=[1, 2], 1=[3]}. */
function fmtMap(map: ReadonlyMap<number, readonly number[]>): string {
  return `{${[...map].map(([k, v]) => `${k}=${fmt(v)}`).join(", ")}}`;
}

function sameList<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function satisfiesAll<C, D>(preferences: ReadonlyMap<C, readonly D[]>, chosen: readonly D[]): boolean {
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

/** Seeded PRNG returning floats in [0, 1) (the stream differs from Java's Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function main(): void {
  const preferences = new Map<number, number[]>([
    [0, [0, 1, 3, 6]],
    [1, [1, 4, 7]],
    [2, [2, 4, 7, 5]],
    [3, [3, 2, 5]],
    [4, [5, 8]],
  ]);
  let result = fewestDrinks(preferences);
  check(1, result.length === 2, `prompt example: two drinks suffice | Expected: 2 drinks, Got: ${fmt(result)}`);

  check(2, satisfiesAll(preferences, result) && sameList(result, [1, 5]),
    `the chosen drinks satisfy everyone (the prompt's pair 1 and 5) | Got: ${fmt(result)}`);

  check(3, fewestDrinks(new Map<number, number[]>()).length === 0, "no customers, no drinks to learn");
  check(4, fewestDrinks(new Map<number, number[]>([[0, [4]], [1, [4]], [2, [4, 9]]])).length === 1,
    "one drink everyone likes");
  check(5, fewestDrinks(new Map<number, number[]>([[0, [1]], [1, [2]], [2, [3]]])).length === 3,
    "nobody shares a favorite");

  // Drinks A = {1,2,3,4}, B = {1,3,5}, C = {2,4,6} (customers 1-6). Greedy-by-coverage takes A first and then
  // needs both B and C (3 drinks); the optimum is B + C (2 drinks).
  const tricky = new Map<number, string[]>([
    [1, ["A", "B"]], [2, ["A", "C"]], [3, ["A", "B"]], [4, ["A", "C"]], [5, ["B"]], [6, ["C"]],
  ]);
  const trickyResult = fewestDrinks(tricky);
  check(6, sameList(trickyResult, ["B", "C"]) && fewestDrinksByCombinations(tricky) === 2,
    `a case where the greedy choice (A first) is not optimal | Got: ${fmt(trickyResult)}`);

  let raised = false;
  try {
    const hopeless = new Map<number, number[]>();
    hopeless.set(0, [1]);
    hopeless.set(1, []);
    fewestDrinks(hopeless);
  } catch (e: unknown) {
    raised = e instanceof Error;
  }
  check(7, raised, "a customer with no favorite drinks raises an Error");

  const named = fewestDrinks(new Map<string, string[]>([["ann", ["tea", "milk"]], ["bob", ["milk"]], ["cy", ["tea"]]]));
  check(8, sameList(named, ["milk", "tea"]), `string names | Got: ${fmt(named)}`);

  const rng = mulberry32(115);
  const nextInt = (n: number): number => Math.floor(rng() * n);
  const bad: string[] = [];
  const sizes = new Set<number>();
  for (let round = 0; round < 600; round++) {
    const drinks = 1 + nextInt(8);
    const customers = nextInt(9);
    const data = new Map<number, number[]>();
    for (let c = 0; c < customers; c++) {
      const pool: number[] = [];
      for (let d = 0; d < drinks; d++) {
        pool.push(d);
      }
      for (let i = pool.length - 1; i > 0; i--) { // Fisher-Yates shuffle
        const j = nextInt(i + 1);
        const tmp = pool[i] as number;
        pool[i] = pool[j] as number;
        pool[j] = tmp;
      }
      const count = 1 + nextInt(Math.min(drinks, 4));
      data.set(c, pool.slice(0, count));
    }
    const chosen = fewestDrinks(data);
    sizes.add(chosen.length);
    if (chosen.length !== fewestDrinksByCombinations(data) || !satisfiesAll(data, chosen)) {
      bad.push(fmtMap(data));
    }
  }
  const ok = bad.length === 0 && sizes.size >= 3;
  check(9, ok, "600 seeded random bars: the answer is optimal (equals trying every group) and satisfies "
    + `everyone; answer sizes seen: ${fmt([...sizes].sort((a, b) => a - b))} | Bad: ${fmt(bad.slice(0, 1))}`);

  const bar = new Map<number, number[]>();
  for (let c = 0; c < 60; c++) {
    bar.set(c, [c % 12, (c * 5 + 3) % 12, (c * 7 + 1) % 12]);
  }
  result = fewestDrinks(bar);
  check(10, result.length === fewestDrinksByCombinations(bar) && satisfiesAll(bar, result),
    `a 60-customer, 12-drink bar is still solved exactly | Got: ${fmt(result)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
