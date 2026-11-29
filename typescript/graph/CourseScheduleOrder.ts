/*
 * This problem was asked by Airbnb.
 *
 * We're given a hashmap associating each courseId key with a list of
 * courseIds values, which represents that the prerequisites of courseId
 * are courseIds. Return a sorted ordering of courses such that we can
 * finish all courses.
 *
 * Return null if there is no such ordering.
 *
 * For example, given {'CSC300': ['CSC100', 'CSC200'], 'CSC200': ['CSC100'],
 * 'CSC100': []}, should return ['CSC100', 'CSC200', 'CSC300'].
 *
 * (The prompt's own expected output has a typo -- 'CSCS300' -- corrected
 * to 'CSC300' here to match the actual course id used in the input.)
 */

export {};

/** Thrown when a prerequisite is not itself a key of the map (Java: NoSuchElementException). */
class NoSuchElementError extends Error {}

/**
 * Kahn's algorithm: in-degree here means "number of prerequisites not yet scheduled." Courses with no
 * remaining prerequisites can be taken first; taking a course lets every course that depended on it move
 * one step closer to having zero remaining prerequisites. Repeatedly peel off zero-in-degree courses until
 * none remain. If every course gets scheduled, that order is valid; if some are left over, a cycle exists
 * and no valid order is possible (null is returned).
 *
 * A prerequisite that is not itself a key of the map throws NoSuchElementError (the Python
 * version raises KeyError). Courses are processed in the map's iteration order (insertion order for a
 * Map), so the result is deterministic.
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
function findOrder<C>(prerequisites: Map<C, C[]>): C[] | null {
  const inDegree = new Map<C, number>();
  const dependents = new Map<C, C[]>();
  for (const [course, prereqs] of prerequisites) {
    inDegree.set(course, prereqs.length);
    dependents.set(course, []);
  }
  for (const [course, prereqs] of prerequisites) {
    for (const prereq of prereqs) {
      const list = dependents.get(prereq);
      if (list === undefined) {
        throw new NoSuchElementError(`unknown prerequisite: ${String(prereq)}`);
      }
      list.push(course);
    }
  }

  const queue: C[] = [];
  let head = 0;
  for (const [course, degree] of inDegree) {
    if (degree === 0) {
      queue.push(course);
    }
  }
  const order: C[] = [];

  while (head < queue.length) {
    const course = queue[head++];
    order.push(course);
    for (const dependent of dependents.get(course) as C[]) {
      const remaining = (inDegree.get(dependent) as number) - 1;
      inDegree.set(dependent, remaining);
      if (remaining === 0) {
        queue.push(dependent);
      }
    }
  }

  if (order.length !== prerequisites.size) {
    return null;
  }
  return order;
}

/** A valid order just needs every prerequisite to appear before its course. */
function isValidOrder<C>(order: C[] | null, prerequisites: Map<C, C[]>): boolean {
  if (order === null) {
    return false;
  }
  const position = new Map<C, number>();
  for (let i = 0; i < order.length; i++) {
    position.set(order[i], i);
  }
  for (const [course, prereqs] of prerequisites) {
    for (const prereq of prereqs) {
      const prereqPosition = position.get(prereq);
      const coursePosition = position.get(course);
      // A course missing from the order cannot satisfy the constraint (Java would throw a NullPointerException).
      if (prereqPosition === undefined || coursePosition === undefined || prereqPosition >= coursePosition) {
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

/** Java-style List.toString(): [a, b]; null prints as "null". */
function fmt(list: readonly unknown[] | null): string {
  return list === null ? "null" : `[${list.map(String).join(", ")}]`;
}

function sameList(a: readonly unknown[] | null, b: readonly unknown[]): boolean {
  return a !== null && a.length === b.length && a.every((x, i) => x === b[i]);
}

function main(): void {
  const prereqs1 = new Map<string, string[]>();
  prereqs1.set("CSC300", ["CSC100", "CSC200"]);
  prereqs1.set("CSC200", ["CSC100"]);
  prereqs1.set("CSC100", []);
  const result1 = findOrder(prereqs1);
  check(1, isValidOrder(result1, prereqs1) && (result1 as string[]).length === 3, `Prompt example | Got: ${fmt(result1)}`);

  const prereqs2 = new Map<string, string[]>();
  prereqs2.set("A", ["B"]);
  prereqs2.set("B", ["C"]);
  prereqs2.set("C", ["A"]);
  const result2 = findOrder(prereqs2);
  check(2, result2 === null, `Cycle detected | Expected: None, Got: ${fmt(result2)}`);

  const prereqs3 = new Map<string, string[]>();
  prereqs3.set("X", []);
  prereqs3.set("Y", []);
  prereqs3.set("Z", []);
  const result3 = findOrder(prereqs3);
  const sorted3 = result3 === null ? null : [...result3].sort();
  check(3, isValidOrder(result3, prereqs3) && sameList(sorted3, ["X", "Y", "Z"]), `No prerequisites | Got: ${fmt(result3)}`);

  const prereqs4 = new Map<string, string[]>();
  prereqs4.set("A", []);
  const result4 = findOrder(prereqs4);
  check(4, sameList(result4, ["A"]), `Single course | Expected: [A], Got: ${fmt(result4)}`);

  const result5 = findOrder(new Map<string, string[]>());
  check(5, result5 !== null && result5.length === 0, `No courses | Expected: [], Got: ${fmt(result5)}`);

  // Extra checks.
  check(6, sameList(result1, ["CSC100", "CSC200", "CSC300"]),
    `Prompt example gives exactly ['CSC100', 'CSC200', 'CSC300'] | Got: ${fmt(result1)}`);

  let threw = false;
  try {
    const unknown = new Map<string, string[]>();
    unknown.set("A", ["B"]);
    findOrder(unknown);
  } catch (e: unknown) {
    threw = e instanceof NoSuchElementError;
  }
  check(7, threw, "a prerequisite that is not a key of the map throws NoSuchElementException");

  const chain = new Map<number, number[]>();
  for (let i = 0; i < 100_000; i++) {
    chain.set(i, i === 0 ? [] : [i - 1]);
  }
  const chainOrder = findOrder(chain);
  check(8, chainOrder !== null && isValidOrder(chainOrder, chain) && chainOrder.length === 100_000,
    "a 100000-course prerequisite chain is ordered without recursion");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
