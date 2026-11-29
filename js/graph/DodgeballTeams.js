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
 * (In JavaScript the students are a Map from each student to the Array of their enemies, and "False" is
 * represented by returning null from splitIntoTeams.)
 */

"use strict";

/** The two teams of a valid split (each a Set, iterated in ascending order). */
class Teams {
  constructor(teamA, teamB) {
    this.teamA = teamA;
    this.teamB = teamB;
  }

  equals(other) {
    return other instanceof Teams && setsEqual(this.teamA, other.teamA) && setsEqual(this.teamB, other.teamB);
  }

  toString() {
    return "(" + setToString(this.teamA) + ", " + setToString(this.teamB) + ")";
  }
}

function compare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function setsEqual(a, b) {
  if (a.size !== b.size) return false;
  for (const x of a) {
    if (!b.has(x)) return false;
  }
  return true;
}

function setToString(set) {
  return "[" + Array.from(set).join(", ") + "]";
}

function sortedSet(items) {
  return new Set(Array.from(items).sort(compare));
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
 *
 * @param {Map<any, any[]>} students each student mapped to the Array of their enemies
 */
function splitIntoTeams(students) {
  const unsorted = new Map();
  for (const [student, listed] of students) {
    if (!unsorted.has(student)) unsorted.set(student, new Set());
    for (const enemy of listed) {
      if (!unsorted.has(enemy)) unsorted.set(enemy, new Set());
      unsorted.get(student).add(enemy);
      unsorted.get(enemy).add(student);
    }
  }
  // Sorted view (TreeMap of TreeSets in Java): ascending students, ascending enemies.
  const names = Array.from(unsorted.keys()).sort(compare);
  const enemies = new Map();
  for (const name of names) {
    enemies.set(name, Array.from(unsorted.get(name)).sort(compare));
  }

  const team = new Map();
  for (const start of names) {
    if (team.has(start)) {
      continue;
    }
    team.set(start, 0);
    const queue = [start];
    let head = 0;
    while (head < queue.length) {
      const current = queue[head++];
      for (const enemy of enemies.get(current)) {
        const side = team.get(enemy);
        if (side === undefined) {
          team.set(enemy, 1 - team.get(current));
          queue.push(enemy);
        } else if (side === team.get(current)) {
          return null;
        }
      }
    }
  }
  const teamA = [];
  const teamB = [];
  for (const [student, side] of team) {
    (side === 0 ? teamA : teamB).push(student);
  }
  return new Teams(sortedSet(teamA), sortedSet(teamB));
}

function everyone(students) {
  const names = new Set(students.keys());
  for (const listed of students.values()) {
    for (const x of listed) names.add(x);
  }
  return sortedSet(names);
}

/** Independent oracle: try every assignment of students to two teams. */
function teamsExistByBruteForce(students) {
  const names = Array.from(everyone(students));
  const index = new Map();
  for (let i = 0; i < names.length; i++) {
    index.set(names[i], i);
  }
  const pairs = [];
  for (const [student, listed] of students) {
    for (const enemy of listed) {
      pairs.push([index.get(student), index.get(enemy)]);
    }
  }
  const total = 2 ** names.length; // names.length is small in the tests (< 32), so 32-bit masks are exact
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
function isValidSplit(students, teams) {
  const teamA = teams.teamA;
  const teamB = teams.teamB;
  const all = everyone(students);
  for (const s of teamA) {
    if (teamB.has(s)) {
      return false;
    }
  }
  const union = new Set([...teamA, ...teamB]);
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
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Small seeded PRNG (mulberry32); Java's Random streams cannot be reproduced. */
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

function graph(adjacency) {
  const g = new Map();
  for (let i = 0; i < adjacency.length; i++) {
    g.set(i, adjacency[i].slice());
  }
  return g;
}

function mapToString(map) {
  return "{" + Array.from(map, ([k, v]) => k + "=[" + v.join(", ") + "]").join(", ") + "}";
}

function runTests() {
  const students = graph([[3], [2], [1, 4], [0, 4, 5], [2, 3], [3]]);
  let result = splitIntoTeams(students);
  check(1, new Teams(new Set([0, 1, 4, 5]), new Set([2, 3])).equals(result),
    "prompt example | Expected: ({0, 1, 4, 5}, {2, 3}), Got: " + result);

  const impossible = graph([[3], [2], [1, 3, 4], [0, 2, 4, 5], [2, 3], [3]]);
  result = splitIntoTeams(impossible);
  check(2, result === null, "prompt example with the 2-3-4 triangle | Expected: False, Got: " + result);

  result = splitIntoTeams(new Map());
  check(3, new Teams(new Set(), new Set()).equals(result), "empty class | Got: " + result);

  result = splitIntoTeams(graph([[], [], []]));
  check(4, new Teams(new Set([0, 1, 2]), new Set()).equals(result), "nobody has enemies: all on team A | Got: " + result);

  const oneWay = new Map();
  oneWay.set(0, [1]);
  result = splitIntoTeams(oneWay);
  check(5, new Teams(new Set([0]), new Set([1])).equals(result), "an enemy listed one way only still separates them | Got: " + result);

  const self = new Map();
  self.set(0, [0]);
  result = splitIntoTeams(self);
  check(6, result === null, "a student who is their own enemy cannot be placed | Got: " + result);

  result = splitIntoTeams(graph([[1], [2], [3], [0]]));
  check(7, new Teams(new Set([0, 2]), new Set([1, 3])).equals(result), "an even cycle splits | Got: " + result);

  result = splitIntoTeams(graph([[1], [2], [0]]));
  check(8, result === null, "an odd cycle cannot | Got: " + result);

  const named = new Map();
  named.set("ann", ["bob"]);
  named.set("cy", ["dee"]);
  named.set("dee", ["eve"]);
  const namedResult = splitIntoTeams(named);
  check(9, new Teams(new Set(["ann", "cy", "eve"]), new Set(["bob", "dee"])).equals(namedResult),
    "two separate groups, string names | Got: " + namedResult);

  const rng = new Random(112);
  const bad = [];
  let possible = 0;
  let impossibleCount = 0;
  for (let round = 0; round < 1000; round++) {
    const n = rng.nextInt(9);
    const data = new Map();
    for (let i = 0; i < n; i++) {
      const listed = [];
      const count = rng.nextInt(3);
      for (let k = 0; k < count; k++) {
        listed.push(rng.nextInt(n));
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
  check(10, ok, "1000 seeded random classes: a split is found exactly when one exists, and it is valid (" + possible
    + " possible, " + impossibleCount + " not) | Bad: " + (bad.length === 0 ? "[]" : mapToString(bad[0])));

  if (failures > 0) process.exitCode = 1;
}

runTests();
