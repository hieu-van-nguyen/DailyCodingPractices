/*
 * This problem was asked by Twitter.
 *
 * A teacher must divide a class of students into two teams to play dodgeball.
 * Unfortunately, not all the kids get along, and several refuse to be put on
 * the same team as that of their enemies.
 *
 * Given an adjacency list of students and their enemies, write an algorithm
 * that finds a satisfactory pair of teams, or returns False if none exists.
 *
 * For example, given the following enemy graph you should return the teams
 * {0, 1, 4, 5} and {2, 3}.
 *
 * students = {
 *     0: [3],
 *     1: [2],
 *     2: [1, 4],
 *     3: [0, 4, 5],
 *     4: [2, 3],
 *     5: [3]
 * }
 *
 * On the other hand, given the input below, you should return False.
 *
 * students = {
 *     0: [3],
 *     1: [2],
 *     2: [1, 3, 4],
 *     3: [0, 2, 4, 5],
 *     4: [2, 3],
 *     5: [3]
 * }
 *
 * (In TypeScript the students are a Map from each student to the array of their enemies, and "False" is
 * represented by returning null from splitIntoTeams.)
 */

export {};

type Name = number | string;

function cmp<T extends Name>(a: T, b: T): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** A set whose iteration order is sorted (like a Java TreeSet). */
function sortedSet<T extends Name>(items: Iterable<T>): Set<T> {
  return new Set([...new Set(items)].sort(cmp));
}

function setsEqual<T>(a: Set<T>, b: Set<T>): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const x of a) {
    if (!b.has(x)) {
      return false;
    }
  }
  return true;
}

function fmtSet<T>(s: Set<T>): string {
  return `[${[...s].join(", ")}]`;
}

/** The two teams of a valid split. */
class Teams<T extends Name> {
  readonly teamA: Set<T>;
  readonly teamB: Set<T>;

  constructor(teamA: Set<T>, teamB: Set<T>) {
    this.teamA = teamA;
    this.teamB = teamB;
  }

  equals(other: Teams<T> | null): boolean {
    return other !== null && setsEqual(this.teamA, other.teamA) && setsEqual(this.teamB, other.teamB);
  }

  toString(): string {
    return `(${fmtSet(this.teamA)}, ${fmtSet(this.teamB)})`;
  }
}

/**
 * Two teams with no enemies inside a team exist exactly when the enemy graph is bipartite. Colour it with a
 * breadth-first search: put the first student of each connected group on team A, every enemy of a team-A
 * student on team B and vice versa; if some enemy turns out to be on the same team already, there is an odd
 * cycle and no valid split.
 *
 * Enmity is treated as mutual even if only one side lists the other (a student who appears only inside
 * someone's list is included). Groups are started from the smallest student first, and the first student of
 * each group goes to team A, so the result is deterministic; for the prompt's first graph it is
 * ({0, 1, 4, 5}, {2, 3}). A student listed as their own enemy can never satisfy the condition: null. A
 * student with no enemies is placed on team A. An empty class gives two empty teams.
 *
 * Returns the two teams (sorted sets), or null when no split exists.
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
function splitIntoTeams<T extends Name>(students: Map<T, T[]>): Teams<T> | null {
  const enemies = new Map<T, Set<T>>();
  const ensure = (s: T): Set<T> => {
    let set = enemies.get(s);
    if (set === undefined) {
      set = new Set<T>();
      enemies.set(s, set);
    }
    return set;
  };
  for (const [student, listed] of students) {
    ensure(student);
    for (const enemy of listed) {
      ensure(enemy);
      ensure(student).add(enemy);
      ensure(enemy).add(student);
    }
  }

  const team = new Map<T, number>();
  for (const start of [...enemies.keys()].sort(cmp)) {
    if (team.has(start)) {
      continue;
    }
    team.set(start, 0);
    const queue: T[] = [start];
    let head = 0;
    while (head < queue.length) {
      const current = queue[head++];
      const currentSide = team.get(current) as number;
      for (const enemy of [...(enemies.get(current) as Set<T>)].sort(cmp)) {
        const side = team.get(enemy);
        if (side === undefined) {
          team.set(enemy, 1 - currentSide);
          queue.push(enemy);
        } else if (side === currentSide) {
          return null;
        }
      }
    }
  }
  const teamA: T[] = [];
  const teamB: T[] = [];
  for (const [student, side] of team) {
    (side === 0 ? teamA : teamB).push(student);
  }
  return new Teams(sortedSet(teamA), sortedSet(teamB));
}

function everyone<T extends Name>(students: Map<T, T[]>): Set<T> {
  const names: T[] = [...students.keys()];
  for (const listed of students.values()) {
    names.push(...listed);
  }
  return sortedSet(names);
}

/** Independent oracle: try every assignment of students to two teams. */
function teamsExistByBruteForce<T extends Name>(students: Map<T, T[]>): boolean {
  const names = [...everyone(students)];
  const index = new Map<T, number>();
  names.forEach((name, i) => index.set(name, i));
  const pairs: [number, number][] = [];
  for (const [student, listed] of students) {
    for (const enemy of listed) {
      pairs.push([index.get(student) as number, index.get(enemy) as number]);
    }
  }
  // Masks stay far below 2^31 (the tests use at most 8 students), so 32-bit bit operations are safe.
  const total = 2 ** names.length;
  for (let mask = 0; mask < total; mask++) {
    let ok = true;
    for (const pair of pairs) {
      if (((mask >> pair[0]) & 1) === ((mask >> pair[1]) & 1)) {
        ok = false;
        break;
      }
    }
    if (ok) {
      return true;
    }
  }
  return false;
}

/** True if the teams partition every student and no enemy pair shares a team. */
function isValidSplit<T extends Name>(students: Map<T, T[]>, teams: Teams<T>): boolean {
  const teamA = teams.teamA;
  const teamB = teams.teamB;
  const all = everyone(students);
  for (const s of teamA) {
    if (teamB.has(s)) {
      return false;
    }
  }
  const union = sortedSet([...teamA, ...teamB]);
  if (!setsEqual(union, all)) {
    return false;
  }
  for (const [s, listed] of students) {
    for (const e of listed) {
      if ((teamA.has(s) && teamA.has(e)) || (teamB.has(s) && teamB.has(e))) {
        return false;
      }
    }
  }
  return true;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function graph(adjacency: number[][]): Map<number, number[]> {
  const g = new Map<number, number[]>();
  adjacency.forEach((list, i) => g.set(i, [...list]));
  return g;
}

function fmtGraph<T>(g: Map<T, T[]>): string {
  return `{${[...g].map(([k, v]) => `${k}=[${v.join(", ")}]`).join(", ")}}`;
}

function fmtResult<T extends Name>(t: Teams<T> | null): string {
  return t === null ? "null" : t.toString();
}

function main(): void {
  const students = graph([[3], [2], [1, 4], [0, 4, 5], [2, 3], [3]]);
  let result = splitIntoTeams(students);
  check(1, new Teams(new Set([0, 1, 4, 5]), new Set([2, 3])).equals(result),
    `prompt example | Expected: ({0, 1, 4, 5}, {2, 3}), Got: ${fmtResult(result)}`);

  const impossible = graph([[3], [2], [1, 3, 4], [0, 2, 4, 5], [2, 3], [3]]);
  result = splitIntoTeams(impossible);
  check(2, result === null, `prompt example with the 2-3-4 triangle | Expected: False, Got: ${fmtResult(result)}`);

  result = splitIntoTeams(new Map<number, number[]>());
  check(3, new Teams<number>(new Set(), new Set()).equals(result), `empty class | Got: ${fmtResult(result)}`);

  result = splitIntoTeams(graph([[], [], []]));
  check(4, new Teams(new Set([0, 1, 2]), new Set<number>()).equals(result),
    `nobody has enemies: all on team A | Got: ${fmtResult(result)}`);

  const oneWay = new Map<number, number[]>();
  oneWay.set(0, [1]);
  result = splitIntoTeams(oneWay);
  check(5, new Teams(new Set([0]), new Set([1])).equals(result),
    `an enemy listed one way only still separates them | Got: ${fmtResult(result)}`);

  const self = new Map<number, number[]>();
  self.set(0, [0]);
  result = splitIntoTeams(self);
  check(6, result === null, `a student who is their own enemy cannot be placed | Got: ${fmtResult(result)}`);

  result = splitIntoTeams(graph([[1], [2], [3], [0]]));
  check(7, new Teams(new Set([0, 2]), new Set([1, 3])).equals(result), `an even cycle splits | Got: ${fmtResult(result)}`);

  result = splitIntoTeams(graph([[1], [2], [0]]));
  check(8, result === null, `an odd cycle cannot | Got: ${fmtResult(result)}`);

  const named = new Map<string, string[]>();
  named.set("ann", ["bob"]);
  named.set("cy", ["dee"]);
  named.set("dee", ["eve"]);
  const namedResult = splitIntoTeams(named);
  check(9, new Teams(new Set(["ann", "cy", "eve"]), new Set(["bob", "dee"])).equals(namedResult),
    `two separate groups, string names | Got: ${fmtResult(namedResult)}`);

  const rand = mulberry32(112);
  const nextInt = (n: number): number => Math.floor(rand() * n);
  const bad: Map<number, number[]>[] = [];
  let possible = 0;
  let impossibleCount = 0;
  for (let round = 0; round < 1000; round++) {
    const n = nextInt(9);
    const data = new Map<number, number[]>();
    for (let i = 0; i < n; i++) {
      const listed: number[] = [];
      const count = nextInt(3);
      for (let k = 0; k < count; k++) {
        listed.push(nextInt(n));
      }
      data.set(i, listed);
    }
    const split = splitIntoTeams(data);
    const exists = teamsExistByBruteForce(data);
    if (exists) {
      possible++;
    } else {
      impossibleCount++;
    }
    if ((split !== null) !== exists || (split !== null && !isValidSplit(data, split))) {
      bad.push(data);
    }
  }
  const ok = bad.length === 0 && possible > 100 && impossibleCount > 100;
  check(10, ok, `1000 seeded random classes: a split is found exactly when one exists, and it is valid (${possible}`
    + ` possible, ${impossibleCount} not) | Bad: ${bad.length === 0 ? "[]" : fmtGraph(bad[0])}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
