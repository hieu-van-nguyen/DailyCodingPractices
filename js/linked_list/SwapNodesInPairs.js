/*
 * This problem was asked by Google.
 *
 * Given the head of a singly linked list, swap every two nodes and return
 * its head.
 *
 * For example, given 1 -> 2 -> 3 -> 4, return 2 -> 1 -> 4 -> 3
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
 * Relinks nodes rather than swapping values. A dummy node in front of the head gives the first pair a
 * predecessor. For each pair (first, second) after prev: point prev at second, first at the node
 * after the pair, and second at first, then advance prev to first (now the tail of the swapped pair). A
 * trailing unpaired node is left as is.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 *
 * @param {ListNode|null} head first node of the list
 * @returns {ListNode|null} the new head
 */
function swapPairs(head) {
  const dummy = new ListNode(0, head);
  let prev = dummy;

  while (prev.next !== null && prev.next.next !== null) {
    const first = prev.next;
    const second = first.next;
    first.next = second.next;
    second.next = first;
    prev.next = second;
    prev = first;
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
  const inputs = [[1, 2, 3, 4], [1, 2, 3], [1], [], [1, 2], [1, 2, 3, 4, 5, 6, 7]];
  const expecteds = [[2, 1, 4, 3], [2, 1, 3], [1], [], [2, 1], [2, 1, 4, 3, 6, 5, 7]]; // [1,2,3]: odd length, last node stays
  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = toList(swapPairs(fromList(inputs[i])));
    check(number, arraysEqual(result, expecteds[i]), `${toStr(inputs[i])} | Expected: `
      + `${toStr(expecteds[i])}, Got: ${toStr(result)}`);
  }

  // Nodes must be relinked, not have their values swapped: the original node objects keep their values and
  // just change position.
  number++;
  const nodes = fromList([1, 2, 3, 4]);
  const first = nodes;
  const second = nodes.next;
  const newHead = swapPairs(nodes);
  check(number, newHead === second && second.next === first && first.val === 1 && second.val === 2,
    "node objects are relinked, values untouched");

  if (failures > 0) process.exitCode = 1;
}

runTests();
