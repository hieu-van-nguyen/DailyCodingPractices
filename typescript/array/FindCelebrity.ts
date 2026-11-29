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

export {};

/**
 * Identifies the celebrity among the people using only the `knows` operation.
 *
 * Each call knows(a, b) rules one of the two out:
 * - if a knows b, a cannot be the celebrity (a celebrity knows nobody);
 * - if a does not know b, b cannot be the celebrity (everyone knows the celebrity).
 *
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
function findCelebrity<T>(people: readonly T[], knows: (a: T, b: T) => boolean): T | null {
  if (people.length === 0) {
    return null;
  }
  let candidate: T = people[0];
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
function findCelebrityByCheckingEveryone<T>(people: readonly T[], knows: (a: T, b: T) => boolean): T | null {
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

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Seeded PRNG (stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

const TWO_POW_32 = 4294967296;

/** A party of people 0..n-1 with a set of (a knows b) pairs; counts the calls made to knows. */
class Party {
  readonly people: number[];
  readonly acquaintances: Set<number>;
  calls = 0;

  constructor(people: number[], acquaintances: Set<number>) {
    this.people = people;
    this.acquaintances = acquaintances;
  }

  knows(a: number, b: number): boolean {
    this.calls++;
    return this.acquaintances.has(pair(a, b));
  }
}

/** Encodes (a, b) as a single number: a * 2^32 + b (people stay far below 2^32, total below 2^53). */
function pair(a: number, b: number): number {
  return a * TWO_POW_32 + b;
}

/**
 * Everyone knows the celebrity (if any), who knows nobody, plus random other acquaintances (only when
 * rng is non-null).
 */
function makeParty(n: number, celebrity: number | null, rng: (() => number) | null): Party {
  const people: number[] = [];
  for (let i = 0; i < n; i++) {
    people.push(i);
  }
  let acquaintances = new Set<number>();
  for (const a of people) {
    for (const b of people) {
      if (a !== b && rng !== null && rng() < 0.5) {
        acquaintances.add(pair(a, b));
      }
    }
  }
  if (celebrity !== null) {
    const kept = new Set<number>();
    for (const entry of acquaintances) {
      if (Math.floor(entry / TWO_POW_32) !== celebrity) {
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

function main(): void {
  const rng = mulberry32(142);

  let party = makeParty(5, 3, rng);
  let p = party;
  check(1, findCelebrity(p.people, (a, b) => p.knows(a, b)) === 3, "a party of five with celebrity 3");

  check(2, findCelebrity<number>([], () => true) === null, "nobody at the party");
  check(3, findCelebrity(["solo"], () => false) === "solo", "a single person is vacuously the celebrity");

  party = makeParty(4, null, null);
  p = party;
  check(4, findCelebrity(p.people, (a, b) => p.knows(a, b)) === null, "nobody knows anybody: no celebrity");

  // everyone knows 2, but 2 also knows 0
  party = new Party([0, 1, 2], new Set([pair(0, 2), pair(1, 2), pair(2, 0)]));
  p = party;
  check(5, findCelebrity(p.people, (a, b) => p.knows(a, b)) === null,
    "someone everyone knows who also knows somebody is not a celebrity");

  let bad = 0;
  let firstBad = "[]";
  let withCelebrity = 0;
  let without = 0;
  for (let round = 0; round < 1500; round++) {
    const n = 1 + nextInt(rng, 8);
    const pick = nextInt(rng, n + 1); // 0 = no celebrity, otherwise person pick - 1
    const celebrity: number | null = pick === 0 ? null : pick - 1;
    party = makeParty(n, celebrity, rng);
    const current = party;
    const result = findCelebrity(current.people, (a, b) => current.knows(a, b));
    const fresh = new Party(current.people, current.acquaintances);
    const expected = findCelebrityByCheckingEveryone(fresh.people, (a, b) => fresh.knows(a, b));
    if (expected !== null) {
      withCelebrity++;
    } else {
      without++;
    }
    if (result !== expected || current.calls > 3 * n) {
      if (bad === 0) {
        firstBad = `(${n}, ${celebrity})`;
      }
      bad++;
    }
  }
  const ok = bad === 0 && withCelebrity > 200 && without > 100;
  check(6, ok, "1500 seeded random parties match the O(N^2) definition check, each using at most 3N calls to knows ("
    + `${withCelebrity} with a celebrity, ${without} without) | Bad: ${firstBad}`);

  const bigN = 100_000;
  const everyone: number[] = [];
  const knownPairs = new Set<number>();
  for (let q = 0; q < bigN; q++) {
    everyone.push(q);
    if (q !== bigN - 7) {
      knownPairs.add(pair(q, bigN - 7));
    }
  }
  const big = new Party(everyone, knownPairs);
  const bigResult = findCelebrity(big.people, (a, b) => big.knows(a, b));
  check(7, bigResult !== null && bigResult === bigN - 7 && big.calls <= 3 * bigN,
    `${bigN} people: found with ${big.calls} calls to knows (3N = ${3 * bigN})`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
