/*
 * This problem was asked by Google.
 *
 * Given a linked list, sort it in O(n log n) time and constant space.
 *
 * For example, the linked list 4 -> 1 -> -3 -> 99 should become
 * -3 -> 1 -> 4 -> 99
 */

"use strict";

/** Singly linked list node. */
class ListNode {
  constructor(val, next = null) {
    this.val = val;
    this.next = next;
  }
}

/** Cuts the list after `size` nodes and returns the head of the rest. */
function split(head, size) {
  for (let i = 0; i < size - 1; i++) {
    if (head === null) {
      break;
    }
    head = head.next;
  }
  if (head === null) {
    return null;
  }
  const rest = head.next;
  head.next = null;
  return rest;
}

/** Merges sorted lists a and b onto `tail`; returns the new tail. */
function merge(a, b, tail) {
  while (a !== null && b !== null) {
    if (a.val <= b.val) { // <= keeps equal values in their original order
      tail.next = a;
      a = a.next;
    } else {
      tail.next = b;
      b = b.next;
    }
    tail = tail.next;
  }
  tail.next = a !== null ? a : b;
  while (tail.next !== null) {
    tail = tail.next;
  }
  return tail;
}

/**
 * Bottom-up merge sort. A recursive merge sort would use O(log n) stack space; instead, merge runs of
 * length 1, then 2, then 4, ... in passes over the list, relinking nodes in place. That is O(n log n) time
 * with genuinely O(1) extra space (a few pointers). The sort is stable, and nodes are relinked, not copied.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(1)
 *
 * @param {ListNode|null} head first node of the list
 * @returns {ListNode|null} the head of the sorted list
 */
function sortList(head) {
  if (head === null || head.next === null) {
    return head;
  }

  let length = 0;
  let node = head;
  while (node !== null) {
    length++;
    node = node.next;
  }

  const dummy = new ListNode(0, head);
  for (let size = 1; size < length; size *= 2) {
    let current = dummy.next;
    let tail = dummy;
    while (current !== null) {
      const left = current;
      const right = split(left, size);
      current = split(right, size);
      tail = merge(left, right, tail);
    }
  }
  return dummy.next;
}

function fromList(values) {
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

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class SeededRandom {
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
}

function arraysEqual(a, b) {
  if (a === null || b === null) return a === b;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function toStr(a) {
  return a === null ? "null" : `[${a.join(", ")}]`;
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const inputs = [
    [4, 1, -3, 99], [], [5], [2, 1], [1, 2, 3, 4, 5], [5, 4, 3, 2, 1], [3, 3, 1, 1, 2],
    [7, 3, 9, 1, 8, 2, 6], // not a power-of-two length
  ];
  const expecteds = [
    [-3, 1, 4, 99], [], [5], [1, 2], [1, 2, 3, 4, 5], [1, 2, 3, 4, 5], [1, 1, 2, 3, 3], [1, 2, 3, 6, 7, 8, 9],
  ];
  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = toList(sortList(fromList(inputs[i])));
    check(number, arraysEqual(result, expecteds[i]), `${toStr(inputs[i])} | Expected: `
      + `${toStr(expecteds[i])}, Got: ${toStr(result)}`);
  }

  // Stable and relinking: equal values keep their original node order, and the same node objects come back.
  number++;
  const a = new ListNode(1);
  const b = new ListNode(0);
  const c = new ListNode(1);
  a.next = b;
  b.next = c;
  const sortedHead = sortList(a);
  const nodes = [];
  for (let node = sortedHead; node !== null; node = node.next) {
    nodes.push(node);
  }
  const ok = nodes.length === 3 && nodes[0] === b && nodes[1] === a && nodes[2] === c;
  check(number, ok, "stable, and relinks the original node objects");

  number++;
  const rng = new SeededRandom(11);
  const mismatches = [];
  for (let round = 0; round < 200; round++) {
    const values = new Array(rng.nextInt(41)).fill(0);
    for (let i = 0; i < values.length; i++) {
      values[i] = rng.nextInt(41) - 20;
    }
    const expected = values.slice().sort((x, y) => x - y);
    if (!arraysEqual(toList(sortList(fromList(values))), expected)) {
      mismatches.push(values.slice());
    }
  }
  check(number, mismatches.length === 0, "200 seeded random lists match sorted() | Mismatches: "
    + `[${mismatches.slice(0, 2).map(toStr).join(", ")}]`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
