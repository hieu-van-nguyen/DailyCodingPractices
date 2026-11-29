/*
 * This problem was asked by Google.
 *
 * Given two singly linked lists that intersect at some point, find the
 * intersecting node. The lists are non-cyclical.
 *
 * For example, given A = 3 -> 7 -> 8 -> 10 and B = 99 -> 1 -> 8 -> 10, return
 * the node with value 8.
 *
 * In this example, assume nodes with the same value are the exact same node
 * objects.
 *
 * Do this in O(M + N) time (where M and N are the lengths of the lists) and
 * constant space.
 */

"use strict";

class Node {
  constructor(val, next = null) {
    this.val = val;
    this.next = next;
  }
}

/**
 * Length-difference walk: measure both lists' lengths, advance the pointer on the longer list by the
 * difference so both pointers are the same distance from the end, then step both forward together -- they
 * must meet at the intersection node (or both hit null if there is none). Avoids the O(M+N) extra space a
 * visited-set approach would use. Returns the shared node (compared by reference), or null if the lists never
 * converge.
 *
 * Time Complexity: O(M + N)
 * Space Complexity: O(1)
 */
function getIntersectionNode(headA, headB) {
  const lenA = length(headA);
  const lenB = length(headB);
  let a = headA;
  let b = headB;

  if (lenA > lenB) {
    for (let i = 0; i < lenA - lenB; i++) {
      a = a.next;
    }
  } else {
    for (let i = 0; i < lenB - lenA; i++) {
      b = b.next;
    }
  }

  while (a !== b) {
    a = a.next;
    b = b.next;
  }

  return a; // the shared node, or null if the lists never converge
}

function length(node) {
  let count = 0;
  while (node !== null) {
    count++;
    node = node.next;
  }
  return count;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  // Shared tail: 8 -> 10
  const shared = new Node(8, new Node(10));
  const a = new Node(3, new Node(7, shared));
  const b = new Node(99, new Node(1, shared));

  const result = getIntersectionNode(a, b);
  check(1, result === shared, `Expected node with val 8, Got val ${result === null ? null : result.val}`);

  // Same length lists, intersection near the head.
  const shared2 = new Node("x");
  const a2 = new Node("1", shared2);
  const b2 = new Node("2", shared2);
  const result2 = getIntersectionNode(a2, b2);
  check(2, result2 === shared2, "Expected shared2 node");

  // No intersection at all.
  const a3 = new Node(1, new Node(2));
  const b3 = new Node(3, new Node(4));
  const result3 = getIntersectionNode(a3, b3);
  check(3, result3 === null, `Expected None (null), Got ${result3}`);

  // One list empty.
  const result4 = getIntersectionNode(null, new Node(1));
  check(4, result4 === null, `Expected None (null), Got ${result4}`);

  // Identical single shared node with very different prefix lengths.
  const tail = new Node("end");
  const longList = new Node("1", new Node("2", new Node("3", new Node("4", tail))));
  const shortList = new Node("9", tail);
  const result5 = getIntersectionNode(longList, shortList);
  check(5, result5 === tail, "Expected tail node");

  if (failures > 0) process.exitCode = 1;
}

runTests();
