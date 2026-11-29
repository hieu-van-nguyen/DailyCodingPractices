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

"use strict";

/** Thrown for a prerequisite that is not a course (Java: NoSuchElementException). */
class NoSuchElementError extends Error {
  constructor(message) {
    super(message);
    this.name = "NoSuchElementError";
  }
}

/**
 * Kahn's algorithm: in-degree here means "number of prerequisites not yet scheduled." Courses with no
 * remaining prerequisites can be taken first; taking a course lets every course that depended on it move
 * one step closer to having zero remaining prerequisites. Repeatedly peel off zero-in-degree courses until
 * none remain. If every course gets scheduled, that order is valid; if some are left over, a cycle exists
 * and no valid order is possible (null is returned).
 *
 * A prerequisite that is not itself a key of the map throws NoSuchElementError (the Python
 * version raises KeyError). Courses are processed in the map's iteration order (a JS Map keeps insertion
 * order), so the result is deterministic.
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
function findOrder(prerequisites) {
  const inDegree = new Map();
  const dependents = new Map();
  for (const [course, prereqs] of prerequisites) {
    inDegree.set(course, prereqs.length);
    dependents.set(course, []);
  }
  for (const [course, prereqs] of prerequisites) {
    for (const prereq of prereqs) {
      const list = dependents.get(prereq);
      if (list === undefined) {
        throw new NoSuchElementError(`unknown prerequisite: ${prereq}`);
      }
      list.push(course);
    }
  }

  const queue = [];
  let head = 0;
  for (const [course, degree] of inDegree) {
    if (degree === 0) {
      queue.push(course);
    }
  }
  const order = [];

  while (head < queue.length) {
    const course = queue[head++];
    order.push(course);
    for (const dependent of dependents.get(course)) {
      const remaining = inDegree.get(dependent) - 1;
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
function isValidOrder(order, prerequisites) {
  if (order === null) {
    return false;
  }
  const position = new Map();
  for (let i = 0; i < order.length; i++) {
    position.set(order[i], i);
  }
  for (const [course, prereqs] of prerequisites) {
    for (const prereq of prereqs) {
      if (!(position.get(prereq) < position.get(course))) {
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

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function arraysEqual(a, b) {
  return a !== null && b !== null && a.length === b.length && a.every((v, i) => v === b[i]);
}

/** Java List.toString style: "[a, b]" or "null". */
function fmt(list) {
  return list === null ? "null" : `[${list.join(", ")}]`;
}

function runTests() {
  const prereqs1 = new Map();
  prereqs1.set("CSC300", ["CSC100", "CSC200"]);
  prereqs1.set("CSC200", ["CSC100"]);
  prereqs1.set("CSC100", []);
  const result1 = findOrder(prereqs1);
  check(1, isValidOrder(result1, prereqs1) && result1.length === 3, "Prompt example | Got: " + fmt(result1));

  const prereqs2 = new Map();
  prereqs2.set("A", ["B"]);
  prereqs2.set("B", ["C"]);
  prereqs2.set("C", ["A"]);
  const result2 = findOrder(prereqs2);
  check(2, result2 === null, "Cycle detected | Expected: None, Got: " + fmt(result2));

  const prereqs3 = new Map();
  prereqs3.set("X", []);
  prereqs3.set("Y", []);
  prereqs3.set("Z", []);
  const result3 = findOrder(prereqs3);
  const sorted3 = result3 === null ? null : result3.slice().sort();
  check(3, isValidOrder(result3, prereqs3) && arraysEqual(["X", "Y", "Z"], sorted3),
    "No prerequisites | Got: " + fmt(result3));

  const prereqs4 = new Map();
  prereqs4.set("A", []);
  const result4 = findOrder(prereqs4);
  check(4, arraysEqual(["A"], result4), "Single course | Expected: [A], Got: " + fmt(result4));

  const result5 = findOrder(new Map());
  check(5, result5 !== null && result5.length === 0, "No courses | Expected: [], Got: " + fmt(result5));

  // Extra checks ported from the Java side.
  check(6, arraysEqual(["CSC100", "CSC200", "CSC300"], result1),
    "Prompt example gives exactly ['CSC100', 'CSC200', 'CSC300'] | Got: " + fmt(result1));

  const threw = throwsError(() => {
    const unknown = new Map();
    unknown.set("A", ["B"]);
    findOrder(unknown);
  }, NoSuchElementError);
  check(7, threw, "a prerequisite that is not a key of the map throws NoSuchElementError");

  const chain = new Map();
  for (let i = 0; i < 100000; i++) {
    chain.set(i, i === 0 ? [] : [i - 1]);
  }
  const chainOrder = findOrder(chain);
  check(8, chainOrder !== null && isValidOrder(chainOrder, chain) && chainOrder.length === 100000,
    "a 100000-course prerequisite chain is ordered without recursion");

  if (failures > 0) process.exitCode = 1;
}

runTests();
