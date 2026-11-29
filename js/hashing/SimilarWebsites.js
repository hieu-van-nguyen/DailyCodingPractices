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
 * (In JavaScript a (website, user) tuple is a Visit and a returned pair of websites is a Pair.)
 */

"use strict";

/** Natural ordering of site names (numbers numerically, strings by UTF-16 units), like Comparable.compareTo. */
function compareValues(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** One (website, user) row. */
class Visit {
  constructor(site, user) {
    this.site = site;
    this.user = user;
  }
}

/** A pair of websites, always (smaller name, larger name). */
class Pair {
  constructor(first, second) {
    this.first = first;
    this.second = second;
  }

  compareTo(other) {
    const byFirst = compareValues(this.first, other.first);
    return byFirst !== 0 ? byFirst : compareValues(this.second, other.second);
  }

  equals(other) {
    return other instanceof Pair && this.first === other.first && this.second === other.second;
  }

  key() {
    return JSON.stringify([this.first, this.second]);
  }

  toString() {
    return `('${this.first}', '${this.second}')`;
  }
}

function bigGcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b !== 0n) {
    [a, b] = [b, a % b];
  }
  return a;
}

/** Exact non-negative-denominator fraction in lowest terms (plays the role of Python's Fraction). */
class Fraction {
  constructor(numerator, denominator) {
    let n = BigInt(numerator);
    let d = BigInt(denominator);
    const g = bigGcd(n, d);
    if (g !== 0n) {
      n /= g;
      d /= g;
    }
    this.num = n;
    this.den = d;
  }

  static of(numerator, denominator) {
    if (denominator <= 0) {
      throw new RangeError("denominator must be positive");
    }
    return new Fraction(numerator, denominator);
  }

  compareTo(other) {
    const left = this.num * other.den;
    const right = other.num * this.den;
    return left < right ? -1 : left > right ? 1 : 0;
  }

  equals(other) {
    return other instanceof Fraction && this.num === other.num && this.den === other.den;
  }

  toString() {
    return this.den === 1n ? this.num.toString() : `${this.num}/${this.den}`;
  }
}
Fraction.ZERO = new Fraction(0, 1);

/** Jaccard similarity of two user sets: |intersection| / |union| (0 for two empty sets), as an exact Fraction. */
function similarity(usersA, usersB) {
  const union = new Set(usersA);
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

function getOrCreateSet(map, key) {
  let set = map.get(key);
  if (set === undefined) {
    set = new Set();
    map.set(key, set);
  }
  return set;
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
 * (The prompt's sample list has typos: a missing comma after ('c', 5) and ('e', 5) written with a colon.
 * They are read as ('c', 5), ('e', 5).)
 *
 * Time Complexity: O(sum over users of (sites per user)^2 + P log P) for P overlapping pairs
 * Space Complexity: O(P + visits)
 */
function topSimilarWebsites(visits, k) {
  if (k <= 0) {
    return [];
  }

  const usersOf = new Map(); // site -> Set of users
  const sitesOf = new Map(); // user -> Set of sites
  for (const visit of visits) {
    getOrCreateSet(usersOf, visit.site).add(visit.user);
    getOrCreateSet(sitesOf, visit.user).add(visit.site);
  }

  const shared = new Map(); // pair key -> { pair, count }
  for (const siteSet of sitesOf.values()) {
    const sites = Array.from(siteSet).sort(compareValues);
    for (let i = 0; i < sites.length; i++) {
      for (let j = i + 1; j < sites.length; j++) {
        const pair = new Pair(sites[i], sites[j]);
        const key = pair.key();
        const entry = shared.get(key);
        if (entry === undefined) {
          shared.set(key, { pair, count: 1 });
        } else {
          entry.count++;
        }
      }
    }
  }

  const scored = [];
  for (const { pair, count } of shared.values()) {
    const union = usersOf.get(pair.first).size + usersOf.get(pair.second).size - count;
    scored.push({ score: Fraction.of(count, union), pair });
  }
  scored.sort((x, y) => {
    const byScore = y.score.compareTo(x.score);
    return byScore !== 0 ? byScore : x.pair.compareTo(y.pair);
  });
  const result = [];
  for (let i = 0; i < scored.length && i < k; i++) {
    result.push(scored[i].pair);
  }

  if (result.length < k) {
    // fill with zero-overlap pairs, alphabetically
    const names = Array.from(usersOf.keys()).sort(compareValues);
    fill: for (let i = 0; i < names.length; i++) {
      for (let j = i + 1; j < names.length; j++) {
        const pair = new Pair(names[i], names[j]);
        if (!shared.has(pair.key())) {
          result.push(pair);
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
function topSimilarWebsitesBruteForce(visits, k) {
  const usersOf = new Map();
  for (const visit of visits) {
    getOrCreateSet(usersOf, visit.site).add(visit.user);
  }
  const names = Array.from(usersOf.keys()).sort(compareValues);
  const scored = [];
  for (let i = 0; i < names.length; i++) {
    for (let j = i + 1; j < names.length; j++) {
      scored.push([similarity(usersOf.get(names[i]), usersOf.get(names[j])), new Pair(names[i], names[j])]);
    }
  }
  scored.sort((x, y) => {
    const byScore = y[0].compareTo(x[0]);
    return byScore !== 0 ? byScore : x[1].compareTo(y[1]);
  });
  const result = [];
  for (let i = 0; i < scored.length && i < Math.max(k, 0); i++) {
    result.push(scored[i][1]);
  }
  return result;
}

// --- Test Suite ---

/** Seeded PRNG (mulberry32) standing in for java.util.Random(seed). */
class SeededRandom {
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

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Element-wise equality for lists of objects with an equals method. */
function listEquals(a, b) {
  return a.length === b.length && a.every((x, i) => x.equals(b[i]));
}

function listToString(list) {
  return `[${list.map(String).join(", ")}]`;
}

function v(site, user) {
  return new Visit(site, user);
}

function pairs(...names) {
  const result = [];
  for (let i = 0; i < names.length; i += 2) {
    result.push(new Pair(names[i], names[i + 1]));
  }
  return result;
}

function runTests() {
  const visits = [
    v("a", 1), v("a", 3), v("a", 5),
    v("b", 2), v("b", 6),
    v("c", 1), v("c", 2), v("c", 3), v("c", 4), v("c", 5),
    v("d", 4), v("d", 5), v("d", 6), v("d", 7),
    v("e", 1), v("e", 3), v("e", 5), v("e", 6),
  ];

  let result = topSimilarWebsites(visits, 1);
  check(1, listEquals(result, pairs("a", "e")), `prompt example, k = 1 | Expected: [('a', 'e')], Got: ${listToString(result)}`);

  result = topSimilarWebsites(visits, 3);
  check(2, listEquals(result, pairs("a", "e", "a", "c", "c", "e")), `k = 3: a-e (3/4), a-c (3/5), c-e (1/2) | Got: ${listToString(result)}`);

  const users = new Map();
  for (const visit of visits) {
    getOrCreateSet(users, visit.site).add(visit.user);
  }
  const scores = [similarity(users.get("a"), users.get("e")), similarity(users.get("a"), users.get("c")), similarity(users.get("c"), users.get("e"))];
  const wanted = [Fraction.of(3, 4), Fraction.of(3, 5), Fraction.of(1, 2)];
  check(3, listEquals(scores, wanted), `the Jaccard scores worked out by hand | Got: ${listToString(scores)}`);

  result = topSimilarWebsites(visits, 100);
  check(
    4,
    result.length === 10 &&
      new Set(result.map(String)).size === 10 &&
      listEquals(result.slice(0, 3), pairs("a", "e", "a", "c", "c", "e")),
    `k above the number of pairs returns all 10, best first | Got: ${listToString(result)}`
  );

  check(5, topSimilarWebsites(visits, 0).length === 0 && topSimilarWebsites(visits, -2).length === 0, "k <= 0 gives no pairs");
  check(
    6,
    topSimilarWebsites([], 3).length === 0 && topSimilarWebsites([v("a", 1)], 3).length === 0,
    "fewer than two websites gives no pairs"
  );

  result = topSimilarWebsites([v("a", 1), v("b", 1), v("c", 1)], 3);
  check(7, listEquals(result, pairs("a", "b", "a", "c", "b", "c")), `identical audiences tie: alphabetical order | Got: ${listToString(result)}`);

  result = topSimilarWebsites([v("x", 1), v("y", 2), v("z", 3)], 2);
  check(8, listEquals(result, pairs("x", "y", "x", "z")), `no shared users: zero-similarity pairs fill in alphabetically | Got: ${listToString(result)}`);

  result = topSimilarWebsites([v("a", 1), v("a", 1), v("b", 1), v("b", 1), v("a", 2)], 1);
  check(9, listEquals(result, pairs("a", "b")), "repeated (site, user) rows count once");

  const bigAudience = [];
  for (let u = 0; u < 100; u++) {
    bigAudience.push(v("big", u));
  }
  bigAudience.push(v("small", 1), v("small", 2), v("twin1", 500), v("twin1", 501), v("twin2", 500), v("twin2", 501));
  result = topSimilarWebsites(bigAudience, 1);
  check(
    10,
    listEquals(result, pairs("twin1", "twin2")),
    `a small site inside a huge one is less similar than two sites with identical audiences | Got: ${listToString(result)}`
  );

  const rng = new SeededRandom(109);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const siteCount = rng.nextInt(6) + 1;
    const rows = rng.nextInt(21);
    const data = [];
    for (let i = 0; i < rows; i++) {
      data.push(v(String.fromCharCode(97 + rng.nextInt(siteCount)), rng.nextInt(8) + 1));
    }
    const k = rng.nextInt(18) - 1;
    if (!listEquals(topSimilarWebsites(data, k), topSimilarWebsitesBruteForce(data, k))) {
      bad++;
    }
  }
  check(11, bad === 0, `500 seeded random visit logs match scoring every pair directly | Bad: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
