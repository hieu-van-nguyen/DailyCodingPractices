/*
 * This problem was asked by Pinterest.
 *
 * At a party, there is a single person who everyone knows, but who does not
 * know anyone in return (the "celebrity").
 *
 * To help figure out who this is, you have access to an O(1) method called
 * knows(a, b), which returns True if person a knows person b, else False.
 *
 * Given a list of N people and the above operation, find a way to identify
 * the celebrity in O(N) time.
 */

"use strict";

/**
 * Identifies the celebrity among the people using only the `knows` operation.
 *
 * Each call knows(a, b) rules one of the two out:
 *   - if a knows b, a cannot be the celebrity (a celebrity knows nobody);
 *   - if a does not know b, b cannot be the celebrity (everyone knows the celebrity).
 * So keep a single candidate and compare it with each next person: if the candidate knows them, the
 * candidate is out and the newcomer takes over; otherwise the newcomer is out. After N - 1 questions only
 * one person can still be the celebrity. That person is then CHECKED against everybody else (the
 * elimination only says nobody else can be it, not that this person is), costing at most 2(N - 1) more
 * questions: 3N in total, O(N).
 *
 * Returns the celebrity, or null if there is none (the prompt promises one exists, but with bad data
 * this is the honest answer).
 *
 * Time Complexity: O(N) calls to knows
 * Space Complexity: O(1)
 */
function findCelebrity(people, knows) {
  if (people.length === 0) {
    return null;
  }
  let candidate = people[0];
  for (let i = 1; i < people.length; i++) {
    const person = people[i];
    if (knows(candidate, person)) {
      candidate = person;
    }
  }
  for (const person of people) {
    if (person !== candidate && (knows(candidate, person) || !knows(person, candidate))) {
      return null;
    }
  }
  return candidate;
}

/**
 * Independent oracle: test each person against the definition, O(N^2). Returns null if there is none.
 */
function findCelebrityByCheckingEveryone(people, knows) {
  for (const c of people) {
    let celebrity = true;
    for (const p of people) {
      if (!(p === c || (knows(p, c) && !knows(c, p)))) {
        celebrity = false;
        break;
      }
    }
    if (celebrity) {
      return c;
    }
  }
  return null;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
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

/** A party of people 0..n-1 with a set of (a knows b) pairs; counts the calls made to knows. */
class Party {
  constructor(people, acquaintances) {
    this.people = people;
    this.acquaintances = acquaintances;
    this.calls = 0;
  }

  knows(a, b) {
    this.calls++;
    return this.acquaintances.has(pair(a, b));
  }
}

/** Numeric key for "a knows b" (safe: a < 2^21 here, so a * 2^32 + b < 2^53). */
function pair(a, b) {
  return a * 4294967296 + b;
}

/**
 * Everyone knows the celebrity (if any), who knows nobody, plus random other acquaintances (only when
 * rng is non-null).
 */
function makeParty(n, celebrity, rng) {
  const people = [];
  for (let i = 0; i < n; i++) {
    people.push(i);
  }
  let acquaintances = new Set();
  for (const a of people) {
    for (const b of people) {
      if (a !== b && rng !== null && rng.nextDouble() < 0.5) {
        acquaintances.add(pair(a, b));
      }
    }
  }
  if (celebrity !== null) {
    const kept = new Set();
    for (const entry of acquaintances) {
      if (Math.floor(entry / 4294967296) !== celebrity) {
        kept.add(entry);
      }
    }
    acquaintances = kept;
    for (const p of people) {
      if (p !== celebrity) {
        acquaintances.add(pair(p, celebrity));
      }
    }
  }
  return new Party(people, acquaintances);
}

function runTests() {
  const rng = new Random(142);

  let party = makeParty(5, 3, rng);
  check(1, findCelebrity(party.people, (a, b) => party.knows(a, b)) === 3, "a party of five with celebrity 3");

  check(2, findCelebrity([], () => true) === null, "nobody at the party");
  check(3, findCelebrity(["solo"], () => false) === "solo", "a single person is vacuously the celebrity");

  party = makeParty(4, null, null);
  check(4, findCelebrity(party.people, (a, b) => party.knows(a, b)) === null, "nobody knows anybody: no celebrity");

  // everyone knows 2, but 2 also knows 0
  party = new Party([0, 1, 2], new Set([pair(0, 2), pair(1, 2), pair(2, 0)]));
  check(
    5,
    findCelebrity(party.people, (a, b) => party.knows(a, b)) === null,
    "someone everyone knows who also knows somebody is not a celebrity",
  );

  let bad = 0;
  let firstBad = "[]";
  let withCelebrity = 0;
  let without = 0;
  for (let round = 0; round < 1500; round++) {
    const n = 1 + rng.nextInt(8);
    const pick = rng.nextInt(n + 1); // 0 = no celebrity, otherwise person pick - 1
    const celebrity = pick === 0 ? null : pick - 1;
    party = makeParty(n, celebrity, rng);
    const p = party;
    const result = findCelebrity(p.people, (a, b) => p.knows(a, b));
    const fresh = new Party(p.people, p.acquaintances);
    const expected = findCelebrityByCheckingEveryone(fresh.people, (a, b) => fresh.knows(a, b));
    if (expected !== null) {
      withCelebrity++;
    } else {
      without++;
    }
    if (result !== expected || p.calls > 3 * n) {
      if (bad === 0) {
        firstBad = `(${n}, ${celebrity})`;
      }
      bad++;
    }
  }
  const ok = bad === 0 && withCelebrity > 200 && without > 100;
  check(
    6,
    ok,
    `1500 seeded random parties match the O(N^2) definition check, each using at most 3N calls to knows (${withCelebrity} with a celebrity, ${without} without) | Bad: ${firstBad}`,
  );

  const n = 100000;
  const everyone = [];
  const knownPairs = new Set();
  for (let p = 0; p < n; p++) {
    everyone.push(p);
    if (p !== n - 7) {
      knownPairs.add(pair(p, n - 7));
    }
  }
  const big = new Party(everyone, knownPairs);
  const result = findCelebrity(big.people, (a, b) => big.knows(a, b));
  check(
    7,
    result !== null && result === n - 7 && big.calls <= 3 * n,
    `${n} people: found with ${big.calls} calls to knows (3N = ${3 * n})`,
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
