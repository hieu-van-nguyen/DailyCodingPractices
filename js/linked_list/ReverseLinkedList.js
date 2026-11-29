/*
 * This problem was asked by Google.
 *
 * Given the head of a singly linked list, reverse it in-place.
 */

"use strict";

/** Singly linked list node. */
class ListNode {
  constructor(val, next = null) {
    this.val = val;
    this.next = next;
  }
}

/**
 * Walk the list once, at each step redirecting the current node's `next` pointer back to the previous
 * node instead of forward, using three rolling pointers (prev, current, next) so the forward link isn't lost
 * before it's followed. Returns the new head (the old tail), or null for an empty list.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function reverseList(head) {
  let prev = null;
  let current = head;

  while (current !== null) {
    const nextNode = current.next;
    current.next = prev;
    prev = current;
    current = nextNode;
  }

  return prev;
}

function toList(head) {
  const values = [];
  while (head !== null) {
    values.push(head.val);
    head = head.next;
  }
  return values;
}

function fromList(values) {
  const dummy = new ListNode(0);
  let tail = dummy;
  for (const v of values) {
    tail.next = new ListNode(v);
    tail = tail.next;
  }
  return dummy.next;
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
  const inputs = [[1, 2, 3, 4, 5], [1], [], [1, 2]];
  const expecteds = [[5, 4, 3, 2, 1], [1], [], [2, 1]];
  for (let i = 0; i < inputs.length; i++) {
    const reversedHead = reverseList(fromList(inputs[i]));
    const result = toList(reversedHead);
    const expected = expecteds[i].slice();
    check(
      i + 1,
      arraysEqual(result, expected),
      `Input: ${fmt(inputs[i])} | Expected: ${fmt(expected)}, Got: ${fmt(result)}`,
    );
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
