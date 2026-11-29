/*
 * This question was asked by Snapchat.
 *
 * Given the head to a singly linked list, where each node also has a
 * "random" pointer that points to anywhere in the linked list, deep clone
 * the list
 */

"use strict";

class Node {
  constructor(val) {
    this.val = val;
    this.next = null;
    this.random = null;
  }
}

/**
 * Two passes with an identity map from each original node to its clone. Pass 1 creates a clone (value only)
 * for every node. Pass 2 wires up each clone's `next` and `random` by translating the original's
 * pointers through the map, so every pointer in the copy refers to a node inside the copy -- never back into
 * the original list. `null` (end of list / no random target) maps to `null`.
 *
 * The original list is not modified.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n) for the map
 */
function cloneList(head) {
  if (head === null) {
    return null;
  }

  const clones = new Map(); // Map uses object identity for object keys
  let node = head;
  while (node !== null) {
    clones.set(node, new Node(node.val));
    node = node.next;
  }

  clones.set(null, null);
  node = head;
  while (node !== null) {
    clones.get(node).next = clones.get(node.next);
    clones.get(node).random = clones.get(node.random);
    node = node.next;
  }

  return clones.get(head);
}

/** Builds a list from values; randomIndices[i] is an index, or -1 for no random pointer (Python's None). */
function build(values, randomIndices) {
  const nodes = values.map((v) => new Node(v));
  for (let i = 0; i < nodes.length; i++) {
    if (i + 1 < nodes.length) {
      nodes[i].next = nodes[i + 1];
    }
    if (randomIndices[i] >= 0) {
      nodes[i].random = nodes[randomIndices[i]];
    }
  }
  return nodes.length > 0 ? nodes[0] : null;
}

function walk(head) {
  const nodes = [];
  while (head !== null) {
    nodes.push(head);
    head = head.next;
  }
  return nodes;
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

function runTests() {
  //  1 -> 2 -> 3 -> 4 with random: 1->3, 2->1, 3->3 (self), 4->None
  const original = build([1, 2, 3, 4], [2, 0, 2, -1]);
  const originalNodes = walk(original);
  const clone = cloneList(original);
  const cloneNodes = walk(clone);

  const cloneValues = cloneNodes.map((n) => n.val);
  check(1, arraysEqual(cloneValues, [1, 2, 3, 4]), "values preserved in order");

  let noShared = cloneNodes.length === originalNodes.length;
  for (let i = 0; i < cloneNodes.length && i < originalNodes.length; i++) {
    noShared = noShared && cloneNodes[i] !== originalNodes[i];
  }
  check(2, noShared, "no clone node is an original node");

  const indexOfClone = new Map();
  cloneNodes.forEach((n, i) => indexOfClone.set(n, i));
  const randomTargets = cloneNodes.map((n) => (n.random !== null ? indexOfClone.get(n.random) : null));
  const expectedTargets = [2, 0, 2, null];
  check(
    3,
    arraysEqual(randomTargets, expectedTargets),
    `random pointers point INTO the clone, same shape | Expected: [${expectedTargets}], Got: [${randomTargets}]`,
  );

  let leaks = false;
  for (let i = 0; i < cloneNodes.length; i++) {
    const c = cloneNodes[i];
    if (c.random !== null && c.random === originalNodes[i].random) {
      leaks = true;
    }
  }
  check(4, !leaks, "no clone random pointer aliases an original node");

  const originalValues = walk(original).map((n) => n.val);
  const originalIntact = arraysEqual(originalValues, [1, 2, 3, 4]) && originalNodes[0].random === originalNodes[2];
  check(5, originalIntact, "original list is unchanged");

  check(6, cloneList(null) === null, "empty list -> None (null)");

  const single = build([7], [0]); // one node whose random points to itself
  const clonedSingle = cloneList(single);
  const ok = clonedSingle !== single && clonedSingle.random === clonedSingle;
  check(7, ok, "single node with self-random maps to the clone itself");

  if (failures > 0) process.exitCode = 1;
}

runTests();
