/*
 * This problem was asked by Google.
 *
 * Given a singly linked list and an integer k, remove the kth last element
 * from the list. k is guaranteed to be smaller than the length of the list.
 *
 * The list is very long, so making more than one pass is prohibitively
 * expensive.
 *
 * Do this in constant space and in one pass.
 *
 * This problem was asked by Amazon.
 *
 * Given a linked list and an integer k, remove the k-th node from the end of the list and return the head of the list.
 *
 * k is guaranteed to be smaller than the length of the list.
 *
 * Do this in one pass.
 *
 * (The second prompt guarantees k is smaller than the length, so the head is never removed there, but removeKthFromEnd also handles k equal to the length.)
 */

"use strict";

class Node {
  constructor(val, next = null) {
    this.val = val;
    this.next = next;
  }
}

/**
 * Two pointers separated by a k-node gap: advance `fast` k steps ahead first, then move `fast`
 * and `slow` together until `fast` falls off the end. `slow` then sits just before the node
 * to remove. A dummy node in front of `head` lets this handle removing the head itself (k equal to the
 * list length) without a special case. Precondition (as in the prompts): 1 <= k <= length; otherwise
 * a TypeError results (null dereference), like the AttributeError in the Python version.
 *
 * Time Complexity: O(n), single pass
 * Space Complexity: O(1)
 */
function removeKthFromEnd(head, k) {
  const dummy = new Node(0, head);
  let fast = dummy;

  for (let i = 0; i < k; i++) {
    fast = fast.next;
  }

  let slow = dummy;
  while (fast.next !== null) {
    fast = fast.next;
    slow = slow.next;
  }

  slow.next = slow.next.next;
  return dummy.next;
}

function toList(head) {
  const values = [];
  while (head !== null) {
    values.push(head.val);
    head = head.next;
  }
  return values;
}

function fromList(...values) {
  const dummy = new Node(0);
  let current = dummy;
  for (const v of values) {
    current.next = new Node(v);
    current = current.next;
  }
  return dummy.next;
}

/** Independent oracle: copy the values to a list, delete the element k from the end, and rebuild. */
function removeKthFromEndByListing(head, k) {
  const values = toList(head);
  values.splice(values.length - k, 1);
  const dummy = new Node(0);
  let current = dummy;
  for (const v of values) {
    current.next = new Node(v);
    current = current.next;
  }
  return dummy.next;
}

/** Seeded PRNG (mulberry32) with Java-Random-like helpers. Java's Random(398) stream cannot be reproduced. */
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
  const inputs = [[1, 2, 3, 4, 5], [1, 2, 3, 4, 5], [1, 2, 3, 4, 5], [1], [1, 2]];
  const ks = [2, 1, 5, 1, 2];
  const expecteds = [
    [1, 2, 3, 5], // remove 4 (2nd from end)
    [1, 2, 3, 4], // remove tail
    [2, 3, 4, 5], // remove head
    [], // remove the only node
    [2], // remove head of a 2-node list
  ];

  for (let i = 0; i < inputs.length; i++) {
    const head = fromList(...inputs[i]);
    const resultHead = removeKthFromEnd(head, ks[i]);
    const result = toList(resultHead);
    const expected = toList(fromList(...expecteds[i]));
    check(
      i + 1,
      arraysEqual(result, expected),
      `Input: ${fmt(inputs[i])}, k=${ks[i]} | Expected: ${fmt(expected)}, Got: ${fmt(result)}`,
    );
  }

  // --- second prompt: return the head after removing the k-th node from the end ---
  const head = fromList(1, 2, 3, 4, 5);
  const newHead = removeKthFromEnd(head, 3);
  check(
    6,
    arraysEqual(toList(newHead), [1, 2, 4, 5]) && newHead === head,
    `second prompt: the head of the list is returned (the same node when it is not the one removed) | Got: ${fmt(toList(newHead))}`,
  );

  const rng = new Random(398);
  const bad = [];
  for (let round = 0; round < 1000; round++) {
    const values = new Array(2 + rng.nextInt(11)).fill(0);
    for (let i = 0; i < values.length; i++) {
      values[i] = rng.nextInt(10);
    }
    const k = 1 + rng.nextInt(values.length - 1); // smaller than the length, as the second prompt guarantees
    if (!arraysEqual(toList(removeKthFromEnd(fromList(...values), k)), toList(removeKthFromEndByListing(fromList(...values), k)))) {
      bad.push(`${fmt(values)}, k=${k}`);
    }
  }
  check(7, bad.length === 0, `1000 seeded random lists and k values match deleting from a list | Bad: ${fmt(bad.slice(0, 1))}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
