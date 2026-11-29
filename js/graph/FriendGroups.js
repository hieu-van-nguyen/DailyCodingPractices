/*
 * This problem was asked by Twitter.
 *
 * A classroom consists of N students, whose friendships can be represented in
 * an adjacency list. For example, the following descibes a situation where 0
 * is friends with 1 and 2, 3 is friends with 6, and so on.
 *
 * {0: [1, 2],
 *  1: [0, 5],
 *  2: [0],
 *  3: [6],
 *  4: [],
 *  5: [1],
 *  6: [3]}
 *
 * Each student can be placed in a friend group, which can be defined as the
 * transitive closure of that student's friendship relations. In other words,
 * this is the smallest set such that no student in the group has any friends
 * outside this group. For the example above, the friend groups would be {0,
 * 1, 2, 5}, {3, 6}, {4}.
 *
 * Given a friendship list such as the one above, determine the number of
 * friend groups in the class.
 *
 * (In JavaScript the adjacency list is a Map from student to an Array of friends.)
 */

"use strict";

function compare(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function sortedSet(items) {
  return new Set(Array.from(items).sort(compare));
}

/**
 * The groups are the connected components of the friendship graph, found with an iterative depth-first search
 * from each student not yet placed. Friendship is treated as mutual even if only one side lists it (a student who
 * appears only inside someone else's list is still a student and is included).
 *
 * Returns an Array of Sets (each iterated in ascending order), ordered by their smallest member.
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
function friendGroups(friendships) {
  const neighbours = new Map();
  for (const [student, friends] of friendships) {
    if (!neighbours.has(student)) neighbours.set(student, new Set());
    for (const friend of friends) {
      if (!neighbours.has(friend)) neighbours.set(friend, new Set());
      neighbours.get(student).add(friend);
      neighbours.get(friend).add(student);
    }
  }

  const groups = [];
  const placed = new Set();
  for (const start of Array.from(neighbours.keys()).sort(compare)) { // sorted order
    if (placed.has(start)) {
      continue;
    }
    const group = [start];
    const stack = [start];
    placed.add(start);
    while (stack.length > 0) {
      for (const friend of neighbours.get(stack.pop())) {
        if (!placed.has(friend)) {
          placed.add(friend);
          group.push(friend);
          stack.push(friend);
        }
      }
    }
    groups.push(sortedSet(group));
  }
  return groups;
}

/** The number the prompt asks for. */
function countFriendGroups(friendships) {
  return friendGroups(friendships).length;
}

/** Independent oracle: Warshall's transitive closure on a boolean matrix; a group is a set of mutually reachable students. */
function friendGroupsByClosure(friendships) {
  const studentSet = new Set(friendships.keys());
  for (const friends of friendships.values()) {
    for (const f of friends) studentSet.add(f);
  }
  const students = Array.from(studentSet).sort(compare);
  const index = new Map();
  for (let i = 0; i < students.length; i++) {
    index.set(students[i], i);
  }
  const n = students.length;
  const reach = Array.from({ length: n }, () => new Array(n).fill(false));
  for (let i = 0; i < n; i++) {
    reach[i][i] = true;
  }
  for (const [student, friends] of friendships) {
    for (const f of friends) {
      const s = index.get(student);
      const t = index.get(f);
      reach[s][t] = true;
      reach[t][s] = true;
    }
  }
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) {
      if (reach[i][k]) {
        for (let j = 0; j < n; j++) {
          if (reach[k][j]) {
            reach[i][j] = true;
          }
        }
      }
    }
  }
  const distinct = new Map(); // structural key -> group
  for (let i = 0; i < n; i++) {
    const group = [];
    for (let j = 0; j < n; j++) {
      if (reach[i][j]) {
        group.push(students[j]);
      }
    }
    distinct.set(JSON.stringify(group), group);
  }
  const groups = Array.from(distinct.values());
  groups.sort((a, b) => compare(a[0], b[0]));
  return groups.map((g) => new Set(g));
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

function setsEqual(a, b) {
  if (a.size !== b.size) return false;
  for (const x of a) {
    if (!b.has(x)) return false;
  }
  return true;
}

function groupListsEqual(a, b) {
  return a.length === b.length && a.every((s, i) => setsEqual(s, b[i]));
}

function groupsToString(groups) {
  return "[" + groups.map((s) => "{" + Array.from(s).join(", ") + "}").join(", ") + "]";
}

function mapToString(map) {
  return "{" + Array.from(map, ([k, v]) => k + "=[" + v.join(", ") + "]").join(", ") + "}";
}

function runTests() {
  const classroom = new Map();
  classroom.set(0, [1, 2]);
  classroom.set(1, [0, 5]);
  classroom.set(2, [0]);
  classroom.set(3, [6]);
  classroom.set(4, []);
  classroom.set(5, [1]);
  classroom.set(6, [3]);
  let result = friendGroups(classroom);
  check(1, groupListsEqual(result, [new Set([0, 1, 2, 5]), new Set([3, 6]), new Set([4])]),
    "prompt example | Expected: [{0, 1, 2, 5}, {3, 6}, {4}], Got: " + groupsToString(result));
  check(2, countFriendGroups(classroom) === 3, "the prompt example has 3 groups");

  const empty = new Map();
  check(3, friendGroups(empty).length === 0 && countFriendGroups(empty) === 0, "empty class");

  const alone = new Map();
  alone.set(0, []);
  alone.set(1, []);
  alone.set(2, []);
  check(4, countFriendGroups(alone) === 3, "nobody has friends: every student is alone");

  const smallChain = new Map();
  smallChain.set(0, [1]);
  smallChain.set(1, [2]);
  smallChain.set(2, [3]);
  smallChain.set(3, [4]);
  smallChain.set(4, []);
  check(5, countFriendGroups(smallChain) === 1, "a chain, each friendship listed one way only");

  const onlyFriend = new Map();
  onlyFriend.set(0, [9]);
  result = friendGroups(onlyFriend);
  check(6, groupListsEqual(result, [new Set([0, 9])]),
    "a student who appears only as someone's friend is included | Got: " + groupsToString(result));

  const names = new Map();
  names.set("a", ["b"]);
  names.set("b", ["a"]);
  names.set("c", ["c"]);
  const named = friendGroups(names);
  check(7, groupListsEqual(named, [new Set(["a", "b"]), new Set(["c"])]),
    "string names, and a student listed as their own friend | Got: " + groupsToString(named));

  const rng = new Random(102);
  let firstBad = null;
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const n = rng.nextInt(10);
    const friendships = new Map();
    for (let i = 0; i < n; i++) {
      const friends = [];
      const count = rng.nextInt(3);
      for (let k = 0; k < count; k++) {
        friends.push(rng.nextInt(n));
      }
      friendships.set(i, friends);
    }
    if (!groupListsEqual(friendGroups(friendships), friendGroupsByClosure(friendships))) {
      bad++;
      if (firstBad === null) {
        firstBad = friendships;
      }
    }
  }
  check(8, bad === 0, "500 seeded random classes match the transitive-closure oracle | Bad: " + (firstBad === null ? "null" : mapToString(firstBad)));

  const chain = new Map();
  for (let i = 0; i < 50000; i++) {
    chain.set(i, [i + 1]);
  }
  check(9, countFriendGroups(chain) === 1, "a 50000-student chain (no recursion)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
