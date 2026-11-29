/*
 * This problem was asked by Amazon.
 *
 * The stable marriage problem is defined as follows:
 *
 * Suppose you have N men and N women, and each person has ranked their
 * prospective opposite-sex partners in order of preference.
 *
 * For example, if N = 3, the input could be something like this (in
 * JavaScript, a Map from each person's name to the array of names they rank,
 * best first):
 *
 * guyPreferences = {
 *     "andrew":  ["caroline", "abigail", "betty"],
 *     "bill":    ["caroline", "betty", "abigail"],
 *     "chester": ["betty", "caroline", "abigail"],
 * }
 *
 * galPreferences = {
 *     "abigail":  ["andrew", "bill", "chester"],
 *     "betty":    ["bill", "andrew", "chester"],
 *     "caroline": ["bill", "chester", "andrew"]
 * }
 *
 * Write an algorithm that pairs the men and women together in such a way that
 * no two people of opposite sex would both rather be with each other than
 * with their current partners.
 */

"use strict";

/** Thrown when a man is missing from a matching (Java's NoSuchElementException). */
class NoSuchElementError extends Error {
  constructor(message) {
    super(message);
    this.name = "NoSuchElementError";
  }
}

/** A (man, woman) pair. */
class Pair {
  constructor(man, woman) {
    this.man = man;
    this.woman = woman;
  }
}

function setEqualsKeys(list, keys) {
  const s = new Set(list);
  if (s.size !== keys.size) return false;
  for (const k of s) {
    if (!keys.has(k)) return false;
  }
  return true;
}

function validate(guyPreferences, galPreferences) {
  const guys = new Set(guyPreferences.keys());
  const gals = new Set(galPreferences.keys());
  if (guys.size !== gals.size) {
    throw new RangeError("there must be as many men as women");
  }
  for (const prefs of guyPreferences.values()) {
    if (prefs.length !== gals.size || !setEqualsKeys(prefs, gals)) {
      throw new RangeError("each man must rank every woman exactly once");
    }
  }
  for (const prefs of galPreferences.values()) {
    if (prefs.length !== guys.size || !setEqualsKeys(prefs, guys)) {
      throw new RangeError("each woman must rank every man exactly once");
    }
  }
}

/**
 * The Gale-Shapley algorithm. Every free man proposes to the woman he likes best among those he has not yet
 * proposed to. A woman who is free accepts; one who is engaged keeps whichever of her current partner and the
 * new proposer she ranks higher and releases the other, who becomes free and proposes to his next choice.
 * Women only ever trade up, men only ever work down their lists, and nobody proposes to the same woman twice,
 * so it ends after at most N^2 proposals with everyone paired.
 *
 * The result is stable: a man m and woman w who prefer each other to their partners cannot exist, because
 * m must have proposed to w before reaching his partner, and w would only have turned him down (or later
 * dropped him) for someone she likes better than m. It is also the best stable outcome for the proposing
 * side: every man gets the best partner he could have in ANY stable matching (and every woman the worst she
 * could).
 *
 * Both preference maps must be complete: N men, N women, and each list a ranking of the whole other side
 * (RangeError otherwise). Free men are processed in the iteration order of the map.
 *
 * Returns a Map {man to woman}.
 *
 * Time Complexity: O(N^2)
 * Space Complexity: O(N^2) for the rank tables
 */
function stableMatching(guyPreferences, galPreferences) {
  validate(guyPreferences, galPreferences);
  const rank = new Map();
  for (const [gal, prefs] of galPreferences) {
    const positions = new Map();
    for (let position = 0; position < prefs.length; position++) {
      positions.set(prefs[position], position);
    }
    rank.set(gal, positions);
  }
  const nextProposal = new Map();
  for (const guy of guyPreferences.keys()) {
    nextProposal.set(guy, 0);
  }
  const fiance = new Map(); // woman -> man she is engaged to
  // Deque as an array plus head index (no shift()); men re-enter at the back.
  const free = Array.from(guyPreferences.keys());
  let head = 0;
  while (head < free.length) {
    const guy = free[head++];
    const next = nextProposal.get(guy);
    const gal = guyPreferences.get(guy)[next];
    nextProposal.set(guy, next + 1);
    if (!fiance.has(gal)) {
      fiance.set(gal, guy);
    } else if (rank.get(gal).get(guy) < rank.get(gal).get(fiance.get(gal))) {
      free.push(fiance.get(gal));
      fiance.set(gal, guy);
    } else {
      free.push(guy);
    }
  }
  const result = new Map();
  for (const [gal, guy] of fiance) {
    result.set(guy, gal);
  }
  return result;
}

/**
 * Every (man, woman) pair who are NOT matched but each prefer the other to their own partner. A matching is
 * stable exactly when there are none. A man missing from the matching raises NoSuchElementError.
 */
function blockingPairs(matching, guyPreferences, galPreferences) {
  const partnerOfGal = new Map();
  for (const [guy, gal] of matching) {
    partnerOfGal.set(gal, guy);
  }
  const pairs = [];
  for (const [guy, prefs] of guyPreferences) {
    const partner = matching.get(guy);
    if (partner === undefined || partner === null) {
      throw new NoSuchElementError(`no partner for ${guy}`);
    }
    const partnerIndex = prefs.indexOf(partner);
    if (partnerIndex < 0) {
      throw new RangeError(`${partner} is not ranked by ${guy}`);
    }
    for (const gal of prefs.slice(0, partnerIndex)) { // women he likes better than his partner
      const herPrefs = galPreferences.get(gal);
      if (herPrefs.indexOf(guy) < herPrefs.indexOf(partnerOfGal.get(gal))) {
        pairs.push(new Pair(guy, gal));
      }
    }
  }
  return pairs;
}

/** Independent oracle: try every one-to-one assignment (small N only) and keep those with no blocking pair. */
function allStableMatchings(guyPreferences, galPreferences) {
  const guys = Array.from(guyPreferences.keys());
  const gals = Array.from(galPreferences.keys());
  const result = [];
  permute(guys, gals, [], new Array(gals.length).fill(false), guyPreferences, galPreferences, result);
  return result;
}

function permute(guys, gals, order, used, guyPreferences, galPreferences, result) {
  if (order.length === gals.length) {
    const matching = new Map();
    for (let i = 0; i < guys.length; i++) {
      matching.set(guys[i], order[i]);
    }
    if (blockingPairs(matching, guyPreferences, galPreferences).length === 0) {
      result.push(matching);
    }
    return;
  }
  for (let i = 0; i < gals.length; i++) {
    if (!used[i]) {
      used[i] = true;
      order.push(gals[i]);
      permute(guys, gals, order, used, guyPreferences, galPreferences, result);
      order.pop();
      used[i] = false;
    }
  }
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

/** Seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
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

function mapEquals(a, b) {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) {
    if (!b.has(k) || b.get(k) !== v) return false;
  }
  return true;
}

function show(map) {
  return "{" + Array.from(map, ([k, v]) => `${k}=${v}`).join(", ") + "}";
}

/** Builds a preference map from rows of the form [name, best, ..., worst]. */
function prefs(...rows) {
  const map = new Map();
  for (const row of rows) {
    map.set(row[0], row.slice(1));
  }
  return map;
}

function invert(map) {
  const inverse = new Map();
  for (const [k, v] of map) {
    inverse.set(v, k);
  }
  return inverse;
}

function randomPreferences(owners, others, rng) {
  const map = new Map();
  for (const owner of owners) {
    const shuffled = others.slice();
    // Collections.shuffle: for i from size down to 2, swap(i - 1, rng.nextInt(i))
    for (let i = shuffled.length; i > 1; i--) {
      const j = rng.nextInt(i);
      [shuffled[i - 1], shuffled[j]] = [shuffled[j], shuffled[i - 1]];
    }
    map.set(owner, shuffled);
  }
  return map;
}

function runTests() {
  const guys = prefs(
    ["andrew", "caroline", "abigail", "betty"],
    ["bill", "caroline", "betty", "abigail"],
    ["chester", "betty", "caroline", "abigail"]);
  const gals = prefs(
    ["abigail", "andrew", "bill", "chester"],
    ["betty", "bill", "andrew", "chester"],
    ["caroline", "bill", "chester", "andrew"]);

  const result = stableMatching(guys, gals);
  const expected = new Map([["andrew", "abigail"], ["bill", "caroline"], ["chester", "betty"]]);
  check(1, mapEquals(result, expected),
    `prompt example (Caroline prefers Bill to Andrew, so Andrew falls back to Abigail) | Expected: ${show(expected)}, Got: ${show(result)}`);

  const stable = allStableMatchings(guys, gals);
  check(2, blockingPairs(result, guys, gals).length === 0 && stable.some((m) => mapEquals(m, result)),
    `no pair prefers each other to their partners, and exhaustive search agrees it is stable (${stable.length} stable matching(s) exist)`);

  // A classic instance with two stable matchings: each side's favourites differ.
  const guys2 = prefs(["a", "x", "y"], ["b", "y", "x"]);
  const gals2 = prefs(["x", "b", "a"], ["y", "a", "b"]);
  const menFirst = stableMatching(guys2, gals2);
  const womenFirst = invert(stableMatching(gals2, guys2));
  const expectedMen = new Map([["a", "x"], ["b", "y"]]);
  const expectedWomen = new Map([["a", "y"], ["b", "x"]]);
  check(3, mapEquals(menFirst, expectedMen) && mapEquals(womenFirst, expectedWomen)
      && allStableMatchings(guys2, gals2).length === 2,
    `with two stable matchings the proposing side gets its favourites (swap the roles to favour the women) | Men propose: ${show(menFirst)}, women propose: ${show(womenFirst)}`);

  check(4, stableMatching(new Map(), new Map()).size === 0, "nobody to pair");
  check(5, mapEquals(stableMatching(prefs(["a", "x"]), prefs(["x", "a"])), new Map([["a", "x"]])), "a single couple");

  const badCases = [
    [[["a", "x", "y"], ["b", "x", "y"]], [["x", "a", "b"]]], // unequal sizes
    [[["a", "x"]], [["x", "a"], ["y", "a"]]],
    [[["a", "x"], ["b", "x", "y"]], [["x", "a", "b"], ["y", "a", "b"]]], // a man ranks only one woman
    [[["a", "x", "x"], ["b", "y", "x"]], [["x", "a", "b"], ["y", "a", "b"]]], // a repeated name
    [[["a", "x", "z"], ["b", "y", "x"]], [["x", "a", "b"], ["y", "a", "b"]]], // an unknown woman
    [[["a", "x", "y"], ["b", "y", "x"]], [["x", "a", "a"], ["y", "a", "b"]]],
  ];
  let accepted = 0;
  for (const badCase of badCases) {
    if (!throwsError(() => stableMatching(prefs(...badCase[0]), prefs(...badCase[1])), RangeError)) {
      accepted++;
    }
  }
  check(6, accepted === 0,
    `incomplete, mismatched or inconsistent preference lists raise RangeError | Accepted: ${accepted}`);

  const rng = new Random(140);
  let bad = 0;
  let multiple = 0;
  for (let round = 0; round < 400; round++) {
    const n = 1 + rng.nextInt(6);
    const men = [];
    const women = [];
    for (let i = 0; i < n; i++) {
      men.push("m" + i);
      women.push("w" + i);
    }
    const g = randomPreferences(men, women, rng);
    const w = randomPreferences(women, men, rng);
    const matching = stableMatching(g, w);
    const every = allStableMatchings(g, w);
    if (every.length > 1) {
      multiple++;
    }
    const womanToMan = invert(matching);
    let manOptimal = true;
    let womanPessimal = true;
    for (const other of every) {
      const otherWomanToMan = invert(other);
      for (const m of men) {
        manOptimal = manOptimal && g.get(m).indexOf(matching.get(m)) <= g.get(m).indexOf(other.get(m));
      }
      for (const x of women) {
        womanPessimal = womanPessimal && w.get(x).indexOf(womanToMan.get(x)) >= w.get(x).indexOf(otherWomanToMan.get(x));
      }
    }
    if (!setEqualsKeys(Array.from(matching.keys()), new Set(men))
        || !setEqualsKeys(Array.from(matching.values()), new Set(women))
        || blockingPairs(matching, g, w).length !== 0 || !every.some((m) => mapEquals(m, matching))
        || !manOptimal || !womanPessimal) {
      bad++;
    }
  }
  check(7, bad === 0 && multiple > 30,
    `400 seeded random markets (N up to 6): a complete matching, no blocking pair, in the exhaustive list, best possible for every man and worst for every woman (${multiple} markets have several stable matchings) | Bad: ${bad}`);

  const n = 300;
  const men = [];
  const women = [];
  for (let i = 0; i < n; i++) {
    men.push("m" + i);
    women.push("w" + i);
  }
  const g = randomPreferences(men, women, rng);
  const w = randomPreferences(women, men, rng);
  const big = stableMatching(g, w);
  check(8, big.size === n && blockingPairs(big, g, w).length === 0,
    "300 men and 300 women: a stable matching of everyone in O(N^2)");

  const worstG = new Map();
  const worstW = new Map();
  for (let i = 0; i < n; i++) {
    const guyList = [];
    const galList = [];
    for (let j = 0; j < n; j++) {
      guyList.push("w" + ((i + j) % n));
      galList.push("m" + ((((i - j) % n) + n) % n));
    }
    worstG.set("m" + i, guyList);
    worstW.set("w" + i, galList);
  }
  const cyclic = stableMatching(worstG, worstW);
  check(9, cyclic.size === n && blockingPairs(cyclic, worstG, worstW).length === 0,
    "cyclic preferences (many proposals needed) are still resolved and stable");

  if (failures > 0) process.exitCode = 1;
}

runTests();
