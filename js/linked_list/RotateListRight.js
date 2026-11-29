/*
 * This problem was asked by Airbnb.
 *
 * Given a linked list and a positive integer k, rotate the list to the
 * right by k places.
 *
 * For example, given the linked list 7 -> 7 -> 3 -> 5 and k = 2, it should
 * become 3 -> 5 -> 7 -> 7.
 *
 * Given the linked list 1 -> 2 -> 3 -> 4 -> 5 and k = 3, it should become
 * 3 -> 4 -> 5 -> 1 -> 2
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
 * One pass finds the length n and the tail. Rotating right by k is the same as rotating by k mod n, so tie
 * the tail to the head to form a ring, walk n - (k mod n) nodes from the head to find the new tail, and cut
 * the ring just after it; the node after the cut is the new head. Nodes are relinked, not copied.
 *
 * k = 0 (or any multiple of the length) returns the list unchanged; a non-positive k also returns the list
 * unchanged, as in the Python version.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 *
 * @param {ListNode|null} head first node of the list
 * @param {number} k number of places to rotate right
 * @returns {ListNode|null} the new head
 */
function rotateRight(head, k) {
  if (head === null || head.next === null || k <= 0) {
    return head;
  }

  let length = 1;
  let tail = head;
  while (tail.next !== null) {
    tail = tail.next;
    length++;
  }

  const steps = k % length;
  if (steps === 0) {
    return head;
  }

  tail.next = head; // close into a ring
  let newTail = head;
  for (let i = 0; i < length - steps - 1; i++) {
    newTail = newTail.next;
  }
  const newHead = newTail.next;
  newTail.next = null; // open the ring again
  return newHead;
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
  const inputs = [[7, 7, 3, 5], [1, 2, 3, 4, 5], [1, 2, 3], [1, 2, 3], [1, 2, 3], [1, 2, 3], [1], [], [1, 2]];
  const ks = [2, 3, 0, 3, 4, 1, 5, 2, 7];
  const expecteds = [
    [3, 5, 7, 7], [3, 4, 5, 1, 2], [1, 2, 3], [1, 2, 3], [3, 1, 2], [3, 1, 2], [1], [], [2, 1],
  ];
  // 3 = a full turn, 4 = k larger than the length wraps
  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = toList(rotateRight(fromList(inputs[i]), ks[i]));
    check(number, arraysEqual(result, expecteds[i]), `${toStr(inputs[i])}, k=${ks[i]}`
      + ` | Expected: ${toStr(expecteds[i])}, Got: ${toStr(result)}`);
  }

  number++;
  const nodes = fromList([1, 2, 3, 4]);
  const a = nodes;
  const c = nodes.next.next;
  const d = nodes.next.next.next;
  const newHead = rotateRight(nodes, 1);
  check(number, newHead === d && d.next === a && c.next === null, "nodes are relinked (not copied) and the ring is reopened");

  if (failures > 0) process.exitCode = 1;
}

runTests();
