/*
 * This problem was asked by Quora.
 *
 * You are given a list of (website, user) pairs that represent users visiting
 * websites. Come up with a program that identifies the top k pairs of
 * websites with the greatest similarity.
 *
 * For example, suppose k = 1, and the list of tuples is:
 *
 * [('a', 1), ('a', 3), ('a', 5),
 *  ('b', 2), ('b', 6),
 *  ('c', 1), ('c', 2), ('c', 3), ('c', 4), ('c', 5)
 *  ('d', 4), ('d', 5), ('d', 6), ('d', 7),
 *  ('e', 1), ('e', 3), ('e': 5), ('e', 6)]
 * Then a reasonable similarity metric would most likely conclude that a and e
 * are the most similar, so your program should return [('a', 'e')]
 *
 * (In TypeScript a (website, user) tuple is a Visit and a returned pair of websites is a Pair.)
 */

export {};

/** One (website, user) row. */
interface Visit<S, U> {
  readonly site: S;
  readonly user: U;
}

/** Site names must be comparable: strings or numbers (Java: Comparable). */
type Site = string | number;

function compareSites<S extends Site>(a: S, b: S): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** A pair of websites, always (smaller name, larger name). */
class Pair<S extends Site> {
  readonly first: S;
  readonly second: S;

  constructor(first: S, second: S) {
    this.first = first;
    this.second = second;
  }

  compareTo(other: Pair<S>): number {
    const byFirst = compareSites(this.first, other.first);
    return byFirst !== 0 ? byFirst : compareSites(this.second, other.second);
  }

  equals(other: Pair<S>): boolean {
    return this.first === other.first && this.second === other.second;
  }

  toString(): string {
    return `('${this.first}', '${this.second}')`;
  }
}

function bigGcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    [x, y] = [y, x % y];
  }
  return x;
}

/** Exact non-negative-denominator fraction in lowest terms (plays the role of Python's Fraction). */
class Fraction {
  static readonly ZERO: Fraction = new Fraction(0n, 1n);

  private readonly num: bigint;
  private readonly den: bigint;

  private constructor(numerator: bigint, denominator: bigint) {
    let n = numerator;
    let d = denominator;
    const g = bigGcd(n, d);
    if (g !== 0n) {
      n /= g;
      d /= g;
    }
    this.num = n;
    this.den = d;
  }

  static of(numerator: number, denominator: number): Fraction {
    if (denominator <= 0) {
      throw new RangeError("denominator must be positive");
    }
    return new Fraction(BigInt(numerator), BigInt(denominator));
  }

  compareTo(other: Fraction): number {
    const left = this.num * other.den;
    const right = other.num * this.den;
    return left < right ? -1 : left > right ? 1 : 0;
  }

  equals(other: Fraction): boolean {
    return this.num === other.num && this.den === other.den;
  }

  toString(): string {
    return this.den === 1n ? this.num.toString() : `${this.num}/${this.den}`;
  }
}

/** Jaccard similarity of two user sets: |intersection| / |union| (0 for two empty sets), as an exact Fraction. */
function similarity<U>(usersA: Set<U>, usersB: Set<U>): Fraction {
  const union = new Set<U>(usersA);
  for (const user of usersB) {
    union.add(user);
  }
  if (union.size === 0) {
    return Fraction.ZERO;
  }
  let intersection = 0;
  for (const user of usersA) {
    if (usersB.has(user)) {
      intersection++;
    }
  }
  return Fraction.of(intersection, union.size);
}

/** Group visits into site -> set of users. */
function usersBySite<S extends Site, U>(visits: Visit<S, U>[]): Map<S, Set<U>> {
  const usersOf = new Map<S, Set<U>>();
  for (const visit of visits) {
    let users = usersOf.get(visit.site);
    if (users === undefined) {
      users = new Set<U>();
      usersOf.set(visit.site, users);
    }
    users.add(visit.user);
  }
  return usersOf;
}

/**
 * The chosen metric is Jaccard similarity of the websites' sets of users: shared users divided by all users
 * of either site. It rewards overlap but not sheer size (a huge site that merely contains a small one's
 * users is not "the same"), and it gives a and e 3/4 in the prompt's example, the top pair, as the prompt
 * expects. Ratios are exact fractions, so ties are exact, never decided by rounding.
 *
 * To avoid comparing every pair of sites, build user -> sites and, for each user, count one shared
 * visit for every pair of sites that user visited. That yields |intersection| for every pair that overlaps
 * at all, and |union| = |A| + |B| - |intersection|. Pairs with no shared user have similarity 0 and are
 * only used, in alphabetical order, if fewer than k overlapping pairs exist.
 *
 * Ranking: highest similarity first; ties go to the alphabetically smaller pair. Each pair is returned as
 * (smaller name, larger name). Repeated (website, user) rows count once. k <= 0 returns an empty list, and
 * k larger than the number of pairs returns all of them. Site names must be comparable.
 *
 * (The prompt's sample list has typos: a missing comma after ('c', 5) and ('e': 5) written with a colon.
 * They are read as ('c', 5), ('e', 5).)
 *
 * Time Complexity: O(sum over users of (sites per user)^2 + P log P) for P overlapping pairs
 * Space Complexity: O(P + visits)
 */
function topSimilarWebsites<S extends Site, U>(visits: Visit<S, U>[], k: number): Pair<S>[] {
  if (k <= 0) {
    return [];
  }

  const usersOf = usersBySite(visits);
  const sitesOf = new Map<U, Set<S>>();
  for (const visit of visits) {
    let sites = sitesOf.get(visit.user);
    if (sites === undefined) {
      sites = new Set<S>();
      sitesOf.set(visit.user, sites);
    }
    sites.add(visit.site);
  }

  // shared.get(a)?.get(b) = number of users who visited both a and b, for a < b (stands in for Map<Pair, Integer>)
  const shared = new Map<S, Map<S, number>>();
  for (const siteSet of sitesOf.values()) {
    const sites = [...siteSet].sort(compareSites);
    for (let i = 0; i < sites.length; i++) {
      for (let j = i + 1; j < sites.length; j++) {
        let inner = shared.get(sites[i]);
        if (inner === undefined) {
          inner = new Map<S, number>();
          shared.set(sites[i], inner);
        }
        inner.set(sites[j], (inner.get(sites[j]) ?? 0) + 1);
      }
    }
  }

  interface Scored {
    readonly score: Fraction;
    readonly pair: Pair<S>;
  }
  const scored: Scored[] = [];
  for (const [first, inner] of shared) {
    for (const [second, count] of inner) {
      const union = (usersOf.get(first) as Set<U>).size + (usersOf.get(second) as Set<U>).size - count;
      scored.push({ score: Fraction.of(count, union), pair: new Pair<S>(first, second) });
    }
  }
  scored.sort((x, y) => {
    const byScore = y.score.compareTo(x.score);
    return byScore !== 0 ? byScore : x.pair.compareTo(y.pair);
  });
  const result: Pair<S>[] = [];
  for (let i = 0; i < scored.length && i < k; i++) {
    result.push(scored[i].pair);
  }

  if (result.length < k) {                                   // fill with zero-overlap pairs, alphabetically
    const names = [...usersOf.keys()].sort(compareSites);    // Java's TreeMap keys are already sorted
    fill:
    for (let i = 0; i < names.length; i++) {
      for (let j = i + 1; j < names.length; j++) {
        if (!(shared.get(names[i])?.has(names[j]) ?? false)) {
          result.push(new Pair<S>(names[i], names[j]));
          if (result.length === k) {
            break fill;
          }
        }
      }
    }
  }
  return result;
}

/** Independent oracle: score every pair of sites with plain set operations and sort. */
function topSimilarWebsitesBruteForce<S extends Site, U>(visits: Visit<S, U>[], k: number): Pair<S>[] {
  const usersOf = usersBySite(visits);
  const names = [...usersOf.keys()].sort(compareSites);
  const scored: { score: Fraction; pair: Pair<S> }[] = [];
  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      scored.push({
        score: similarity(usersOf.get(names[i]) as Set<U>, usersOf.get(names[j]) as Set<U>),
        pair: new Pair<S>(names[i], names[j]),
      });
    }
  }
  scored.sort((x, y) => {
    const byScore = y.score.compareTo(x.score);
    return byScore !== 0 ? byScore : x.pair.compareTo(y.pair);
  });
  const result: Pair<S>[] = [];
  for (let i = 0; i < scored.length && i < Math.max(k, 0); i++) {
    result.push(scored[i].pair);
  }
  return result;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** mulberry32 seeded PRNG returning values in [0, 1). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function v(site: string, user: number): Visit<string, number> {
  return { site, user };
}

function pairs(...names: string[]): Pair<string>[] {
  const result: Pair<string>[] = [];
  for (let i = 0; i < names.length; i += 2) {
    result.push(new Pair<string>(names[i], names[i + 1]));
  }
  return result;
}

function pairListsEqual(x: Pair<string>[], y: Pair<string>[]): boolean {
  return x.length === y.length && x.every((p, i) => p.equals(y[i]));
}

/** Java List.toString() style: [a, b]. */
function fmt(items: { toString(): string }[]): string {
  return `[${items.map((item) => item.toString()).join(", ")}]`;
}

function main(): void {
  const visits: Visit<string, number>[] = [v("a", 1), v("a", 3), v("a", 5),
    v("b", 2), v("b", 6),
    v("c", 1), v("c", 2), v("c", 3), v("c", 4), v("c", 5),
    v("d", 4), v("d", 5), v("d", 6), v("d", 7),
    v("e", 1), v("e", 3), v("e", 5), v("e", 6)];

  let result = topSimilarWebsites(visits, 1);
  check(1, pairListsEqual(result, pairs("a", "e")), `prompt example, k = 1 | Expected: [('a', 'e')], Got: ${fmt(result)}`);

  result = topSimilarWebsites(visits, 3);
  check(2, pairListsEqual(result, pairs("a", "e", "a", "c", "c", "e")), `k = 3: a-e (3/4), a-c (3/5), c-e (1/2) | Got: ${fmt(result)}`);

  const users = usersBySite(visits);
  const siteUsers = (name: string): Set<number> => users.get(name) as Set<number>;
  const scores = [similarity(siteUsers("a"), siteUsers("e")), similarity(siteUsers("a"), siteUsers("c")),
    similarity(siteUsers("c"), siteUsers("e"))];
  const wanted = [Fraction.of(3, 4), Fraction.of(3, 5), Fraction.of(1, 2)];
  check(3, scores.length === wanted.length && scores.every((s, i) => s.equals(wanted[i])),
    `the Jaccard scores worked out by hand | Got: ${fmt(scores)}`);

  result = topSimilarWebsites(visits, 100);
  check(4, result.length === 10 && new Set(result.map((p) => p.toString())).size === 10
      && pairListsEqual(result.slice(0, 3), pairs("a", "e", "a", "c", "c", "e")),
    `k above the number of pairs returns all 10, best first | Got: ${fmt(result)}`);

  check(5, topSimilarWebsites(visits, 0).length === 0 && topSimilarWebsites(visits, -2).length === 0, "k <= 0 gives no pairs");
  check(6, topSimilarWebsites<string, number>([], 3).length === 0
      && topSimilarWebsites([v("a", 1)], 3).length === 0,
    "fewer than two websites gives no pairs");

  result = topSimilarWebsites([v("a", 1), v("b", 1), v("c", 1)], 3);
  check(7, pairListsEqual(result, pairs("a", "b", "a", "c", "b", "c")), `identical audiences tie: alphabetical order | Got: ${fmt(result)}`);

  result = topSimilarWebsites([v("x", 1), v("y", 2), v("z", 3)], 2);
  check(8, pairListsEqual(result, pairs("x", "y", "x", "z")), `no shared users: zero-similarity pairs fill in alphabetically | Got: ${fmt(result)}`);

  result = topSimilarWebsites([v("a", 1), v("a", 1), v("b", 1), v("b", 1), v("a", 2)], 1);
  check(9, pairListsEqual(result, pairs("a", "b")), "repeated (site, user) rows count once");

  const bigAudience: Visit<string, number>[] = [];
  for (let u = 0; u < 100; u++) {
    bigAudience.push(v("big", u));
  }
  bigAudience.push(v("small", 1), v("small", 2), v("twin1", 500), v("twin1", 501), v("twin2", 500), v("twin2", 501));
  result = topSimilarWebsites(bigAudience, 1);
  check(10, pairListsEqual(result, pairs("twin1", "twin2")),
    `a small site inside a huge one is less similar than two sites with identical audiences | Got: ${fmt(result)}`);

  const rand = mulberry32(109);
  const nextInt = (n: number): number => Math.floor(rand() * n);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const siteCount = nextInt(6) + 1;
    const rows = nextInt(21);
    const data: Visit<string, number>[] = [];
    for (let i = 0; i < rows; i++) {
      data.push(v(String.fromCharCode("a".charCodeAt(0) + nextInt(siteCount)), nextInt(8) + 1));
    }
    const k = nextInt(18) - 1;
    if (!pairListsEqual(topSimilarWebsites(data, k), topSimilarWebsitesBruteForce(data, k))) {
      bad++;
    }
  }
  check(11, bad === 0, `500 seeded random visit logs match scoring every pair directly | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
