/*
 * This problem was asked by Amazon.
 *
 * Given a node in a binary search tree, return the next bigger element,
 * also known as the inorder successor.
 *
 * For example, the inorder successor of 22 is 30.
 *
 *    10
 *   /  \
 *  5    30
 *      /  \
 *    22    35
 *
 * You can assume each node has a parent pointer.
 */

"use strict";

/** BST node with a parent pointer; the constructor sets the parent of each child it is given. */
class Node {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
    this.parent = null;
    if (left !== null) {
      left.parent = this;
    }
    if (right !== null) {
      right.parent = this;
    }
  }
}

/**
 * Two cases, no traversal of the whole tree needed:
 * 1. The node has a right subtree: the successor is that subtree's leftmost node (the smallest value larger
 *    than the node).
 * 2. Otherwise climb parent pointers until we move up from a left child; that parent is the first
 *    ancestor larger than the node. If we run out of ancestors, the node is the maximum and has no successor
 *    (null).
 * A null node throws RangeError.
 *
 * Time Complexity: O(h)
 * Space Complexity: O(1)
 */
function inorderSuccessor(node) {
  if (node === null) {
    throw new RangeError("node must not be null");
  }
  if (node.right !== null) {
    let current = node.right;
    while (current.left !== null) {
      current = current.left;
    }
    return current;
  }

  let child = node;
  let parent = node.parent;
  while (parent !== null && parent.right === child) {
    child = parent;
    parent = parent.parent;
  }
  return parent;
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

function show(node) {
  return node === null ? "null" : String(node.val);
}

function runTests() {
  //    10
  //   /  \
  //  5    30
  //      /  \
  //    22    35
  const n22 = new Node(22);
  const n35 = new Node(35);
  const n30 = new Node(30, n22, n35);
  const n5 = new Node(5);
  const n10 = new Node(10, n5, n30);

  const nodes = [n22, n5, n10, n30, n35];
  const expecteds = [
    n30, // prompt example: no right child, parent is the successor
    n10, // left child -> its parent
    n22, // right subtree's leftmost node
    n35, // right subtree with no left spine
    null, // maximum has no successor
  ];
  let number = 0;
  for (let i = 0; i < nodes.length; i++) {
    number++;
    const result = inorderSuccessor(nodes[i]);
    check(number, result === expecteds[i], "successor of " + nodes[i].val + " | Expected: " + show(expecteds[i])
      + ", Got: " + show(result));
  }

  // Climb more than one level: 6 is a right child of 4, which is the
  // left child of 8, so the successor of 6 is 8.
  //      8
  //     /
  //    4
  //     \
  //      6
  const n6 = new Node(6);
  const n4 = new Node(4, null, n6);
  const n8 = new Node(8, n4, null);
  const result = inorderSuccessor(n6);
  check(6, result === n8, "climbs past a right-child link to the grandparent | Expected: 8, Got: " + show(result));

  // Every node's successor must match the sorted order of the whole tree.
  const sorted = [n5, n10, n22, n30, n35];
  let ok = true;
  for (let i = 0; i < sorted.length - 1; i++) {
    ok = ok && inorderSuccessor(sorted[i]) === sorted[i + 1];
  }
  check(7, ok, "chaining successors visits 5, 10, 22, 30, 35 in order");

  const rejected = throwsError(() => inorderSuccessor(null), RangeError);
  check(8, rejected, "a null node throws RangeError");

  if (failures > 0) process.exitCode = 1;
}

runTests();
