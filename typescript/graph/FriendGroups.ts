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
 * (In TypeScript the adjacency list is a Map from student to an array of friends.)
 */

export {};

type Student = number | string;

function cmp<T extends Student>(a: T, b: T): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** A set whose iteration order is sorted (like a Java TreeSet). */
function sortedSet<T extends Student>(items: Iterable<T>): Set<T> {
  return new Set([...new Set(items)].sort(cmp));
}

/**
 * The groups are the connected components of the friendship graph, found with an iterative depth-first search
 * from each student not yet placed. Friendship is treated as mutual even if only one side lists it (a student who
 * appears only inside someone else's list is still a student and is included).
 *
 * Returns an array of sets, ordered by their smallest member.
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
function friendGroups<T extends Student>(friendships: Map<T, readonly T[]>): Set<T>[] {
  const neighbours = new Map<T, Set<T>>();
  const ensure = (s: T): Set<T> => {
    let set = neighbours.get(s);
    if (set === undefined) {
      set = new Set<T>();
      neighbours.set(s, set);
    }
    return set;
  };
  for (const [student, friends] of friendships) {
    ensure(student);
    for (const friend of friends) {
      ensure(friend);
      ensure(student).add(friend);
      ensure(friend).add(student);
    }
  }

  const groups: Set<T>[] = [];
  const placed = new Set<T>();
  for (const start of [...neighbours.keys()].sort(cmp)) { // sorted order
    if (placed.has(start)) {
      continue;
    }
    const group: T[] = [start];
    const stack: T[] = [start];
    placed.add(start);
    while (stack.length > 0) {
      for (const friend of neighbours.get(stack.pop() as T) as Set<T>) {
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
function countFriendGroups<T extends Student>(friendships: Map<T, readonly T[]>): number {
  return friendGroups(friendships).length;
}

/** Independent oracle: Warshall's transitive closure on a boolean matrix; a group is a set of mutually reachable students. */
function friendGroupsByClosure<T extends Student>(friendships: Map<T, readonly T[]>): Set<T>[] {
  const all: T[] = [...friendships.keys()];
  for (const friends of friendships.values()) {
    all.push(...friends);
  }
  const students = [...sortedSet(all)];
  const index = new Map<T, number>();
  students.forEach((s, i) => index.set(s, i));
  const n = students.length;
  const reach: boolean[][] = [];
  for (let i = 0; i < n; i++) {
    reach.push(new Array<boolean>(n).fill(false));
    reach[i][i] = true;
  }
  for (const [student, friends] of friendships) {
    for (const f of friends) {
      const s = index.get(student) as number;
      const t = index.get(f) as number;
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
  const distinct = new Map<string, T[]>();
  for (let i = 0; i < n; i++) {
    const group: T[] = [];
    for (let j = 0; j < n; j++) {
      if (reach[i][j]) {
        group.push(students[j]);
      }
    }
    distinct.set(JSON.stringify(group), group);
  }
  const groups = [...distinct.values()].map((g) => sortedSet(g));
  groups.sort((a, b) => cmp([...a][0], [...b][0]));
  return groups;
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

function setsEqual<T>(a: Set<T>, b: Set<T>): boolean {
  return a.size === b.size && [...a].every((x) => b.has(x));
}

function groupListsEqual<T>(a: Set<T>[], b: Set<T>[]): boolean {
  return a.length === b.length && a.every((s, i) => setsEqual(s, b[i]));
}

function fmtGroups<T>(groups: Set<T>[]): string {
  return `[${groups.map((g) => `[${[...g].join(", ")}]`).join(", ")}]`;
}

function fmtMap<T>(m: Map<T, readonly T[]> | null): string {
  return m === null ? "null" : `{${[...m].map(([k, v]) => `${k}=[${v.join(", ")}]`).join(", ")}}`;
}

function main(): void {
  const classroom = new Map<number, number[]>();
  classroom.set(0, [1, 2]);
  classroom.set(1, [0, 5]);
  classroom.set(2, [0]);
  classroom.set(3, [6]);
  classroom.set(4, []);
  classroom.set(5, [1]);
  classroom.set(6, [3]);
  let result = friendGroups(classroom);
  check(1, groupListsEqual(result, [new Set([0, 1, 2, 5]), new Set([3, 6]), new Set([4])]),
    `prompt example | Expected: [{0, 1, 2, 5}, {3, 6}, {4}], Got: ${fmtGroups(result)}`);
  check(2, countFriendGroups(classroom) === 3, "the prompt example has 3 groups");

  const empty = new Map<number, number[]>();
  check(3, friendGroups(empty).length === 0 && countFriendGroups(empty) === 0, "empty class");

  const alone = new Map<number, number[]>();
  alone.set(0, []);
  alone.set(1, []);
  alone.set(2, []);
  check(4, countFriendGroups(alone) === 3, "nobody has friends: every student is alone");

  const smallChain = new Map<number, number[]>();
  smallChain.set(0, [1]);
  smallChain.set(1, [2]);
  smallChain.set(2, [3]);
  smallChain.set(3, [4]);
  smallChain.set(4, []);
  check(5, countFriendGroups(smallChain) === 1, "a chain, each friendship listed one way only");

  const onlyFriend = new Map<number, number[]>();
  onlyFriend.set(0, [9]);
  result = friendGroups(onlyFriend);
  check(6, groupListsEqual(result, [new Set([0, 9])]),
    `a student who appears only as someone's friend is included | Got: ${fmtGroups(result)}`);

  const names = new Map<string, string[]>();
  names.set("a", ["b"]);
  names.set("b", ["a"]);
  names.set("c", ["c"]);
  const named = friendGroups(names);
  check(7, groupListsEqual(named, [new Set(["a", "b"]), new Set(["c"])]),
    `string names, and a student listed as their own friend | Got: ${fmtGroups(named)}`);

  const rand = mulberry32(102);
  const nextInt = (n: number): number => Math.floor(rand() * n);
  let firstBad: Map<number, number[]> | null = null;
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const n = nextInt(10);
    const friendships = new Map<number, number[]>();
    for (let i = 0; i < n; i++) {
      const friends: number[] = [];
      const count = nextInt(3);
      for (let k = 0; k < count; k++) {
        friends.push(nextInt(n));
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
  check(8, bad === 0, `500 seeded random classes match the transitive-closure oracle | Bad: ${fmtMap(firstBad)}`);

  const chain = new Map<number, number[]>();
  for (let i = 0; i < 50000; i++) {
    chain.set(i, [i + 1]);
  }
  check(9, countFriendGroups(chain) === 1, "a 50000-student chain (no recursion)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
