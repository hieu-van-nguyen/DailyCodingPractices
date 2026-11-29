/*
 * This problem was asked by LinkedIn.
 *
 * Given a linked list of numbers and a pivot k, partition the linked list
 * so that all nodes less than k come before nodes greater than or equal to
 * k.
 *
 * For example, given the linked list 5 -> 1 -> 8 -> 0 -> 3 and k = 3, the
 * solution could be 1 -> 0 -> 5 -> 8 -> 3
 */

"use strict";

class ListNode {
  constructor(val, next = null) {
    this.val = val;
    this.next = next;
  }
}

/**
 * Build two chains while walking the list once: nodes with val < k go onto `before`, the rest onto
 * `after`, each appended at its tail, then the two chains are joined. Appending in order makes the
 * partition stable: nodes keep their original relative order inside each group, which gives exactly the
 * prompt's 1 -> 0 -> 5 -> 8 -> 3. Nodes are relinked, not copied, and the tail of `after` is cut so no
 * cycle is left behind.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function partition(head, k) {
  const beforeHead = new ListNode(0); // dummy heads
  const afterHead = new ListNode(0);
  let before = beforeHead;
  let after = afterHead;

  let node = head;
  while (node !== null) {
    if (node.val < k) {
      before.next = node;
      before = node;
    } else {
      after.next = node;
      after = node;
    }
    node = node.next;
  }

  after.next = null;
  before.next = afterHead.next;
  return beforeHead.next;
}

function fromList(...values) {
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], head);
  }
  return head;
}

function toList(head) {
  const values = [];
  while (head !== null) {
    values.push(head.val);
    head = head.next;
  }
  return values;
}

function nodes(head) {
  const result = [];
  while (head !== null) {
    result.push(head);
    head = head.next;
  }
  return result;
}

/** Seeded PRNG (mulberry32) with Java-Random-like helpers. Java's Random(34) stream cannot be reproduced. */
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

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** Java-style List/Arrays toString: [1, 2, 3]. */
function fmt(values) {
  return `[${values.join(", ")}]`;
}

function runTests() {
  const inputs = [
    [5, 1, 8, 0, 3],
    [],
    [1, 2, 3], // everything is smaller
    [4, 5, 6], // nothing is smaller
    [3, 3, 3], // equal to the pivot goes after
    [3, 1, 2],
    [1],
    [9, 1, 9, 1, 5, 0], // stable within each group
  ];
  const ks = [3, 3, 10, 1, 3, 3, 1, 5];
  const expecteds = [[1, 0, 5, 8, 3], [], [1, 2, 3], [4, 5, 6], [3, 3, 3], [1, 2, 3], [1], [1, 1, 0, 9, 9, 5]];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = toList(partition(fromList(...inputs[i]), ks[i]));
    const expected = toList(fromList(...expecteds[i]));
    check(
      number,
      arraysEqual(result, expected),
      `${fmt(inputs[i])}, k=${ks[i]} | Expected: ${fmt(expected)}, Got: ${fmt(result)}`,
    );
  }

  number++;
  const head = fromList(5, 1, 8, 0, 3);
  const originals = new Set(nodes(head)); // identity-based for objects
  const resultNodes = nodes(partition(head, 3));
  const resultSet = new Set(resultNodes);
  const sameSet = resultSet.size === originals.size && [...resultSet].every((n) => originals.has(n));
  check(number, sameSet && resultNodes.length === 5, "the same node objects are relinked, none lost or duplicated");

  number++;
  const rng = new Random(34);
  const bad = [];
  for (let round = 0; round < 300; round++) {
    const values = new Array(rng.nextInt(11)).fill(0);
    for (let i = 0; i < values.length; i++) {
      values[i] = rng.nextInt(10);
    }
    const k = rng.nextInt(11);
    const expected = []; // stable oracle
    for (const v of values) {
      if (v < k) expected.push(v);
    }
    for (const v of values) {
      if (v >= k) expected.push(v);
    }
    if (!arraysEqual(toList(partition(fromList(...values), k)), expected)) {
      bad.push(`${fmt(values)}, k=${k}`);
    }
  }
  check(number, bad.length === 0, `300 seeded random lists match the stable-partition oracle | Bad: ${fmt(bad.slice(0, 2))}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
