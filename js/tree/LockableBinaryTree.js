/*
 * This problem was asked by Google.
 *
 * Implement locking in a binary tree. A binary tree node can be locked or
 * unlocked only if all of its descendants or ancestors are not locked.
 *
 * Design a binary tree node class with the following methods:
 *
 * isLocked, which returns whether the node is locked
 * lock, which attempts to lock the node. If it cannot be locked, then it
 *     should return false. Otherwise, it should lock it and return true.
 * unlock, which unlocks the node. If it cannot be unlocked, then it should
 *     return false. Otherwise, it should unlock it and return true.
 *
 * You may augment the node to add parent pointers or any other property you
 * would like. You may assume the class is used in a single-threaded
 * program, so there is no need for actual locks or mutexes. Each method
 * should run in O(h), where h is the height of the tree.
 */

"use strict";

/** A binary tree node that can be locked and unlocked under the ancestor/descendant rule. */
class LockableNode {
  #val;
  #left;
  #right;
  #parent;
  #locked = false;
  // Count of locked nodes in this node's subtree (excluding itself). Maintained incrementally on every
  // successful lock/unlock so a node can answer "do I have a locked descendant?" in O(1) instead of
  // scanning its whole subtree.
  #lockedDescendantCount = 0;

  constructor(val, left = null, right = null, parent = null) {
    this.#val = val;
    this.#left = left;
    this.#right = right;
    this.#parent = parent;
    if (left !== null) {
      left.#parent = this;
    }
    if (right !== null) {
      right.#parent = this;
    }
  }

  val() {
    return this.#val;
  }

  left() {
    return this.#left;
  }

  right() {
    return this.#right;
  }

  parent() {
    return this.#parent;
  }

  isLocked() {
    return this.#locked;
  }

  /**
   * Fails if this node is already locked, has any locked descendant (O(1) via the maintained count), or has
   * any locked ancestor (O(h) walk up). On success, bumps every ancestor's descendant count by one.
   *
   * Time Complexity: O(h)
   * Space Complexity: O(1)
   */
  lock() {
    if (this.#locked || this.#lockedDescendantCount > 0) {
      return false;
    }

    let node = this.#parent;
    while (node !== null) {
      if (node.#locked) {
        return false;
      }
      node = node.#parent;
    }

    this.#locked = true;
    node = this.#parent;
    while (node !== null) {
      node.#lockedDescendantCount++;
      node = node.#parent;
    }
    return true;
  }

  /**
   * Fails if this node isn't locked. Otherwise clears the lock and decrements every ancestor's descendant
   * count.
   *
   * Time Complexity: O(h)
   * Space Complexity: O(1)
   */
  unlock() {
    if (!this.#locked) {
      return false;
    }

    this.#locked = false;
    let node = this.#parent;
    while (node !== null) {
      node.#lockedDescendantCount--;
      node = node.#parent;
    }
    return true;
  }
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function expect(number, result, expected) {
  check(number, result === expected, `Expected: ${expected}, Got: ${result}`);
}

function runTests() {
  //       a
  //      / \
  //     b   c
  //    /
  //   d
  const d = new LockableNode("d");
  const b = new LockableNode("b", d, null);
  const c = new LockableNode("c");
  const a = new LockableNode("a", b, c);

  expect(1, d.lock(), true); // lock a leaf
  expect(2, a.lock(), false); // ancestor of locked d, must fail
  expect(3, b.lock(), false); // descendant (d) is locked, must fail
  expect(4, c.lock(), true); // unrelated branch, unaffected
  expect(5, d.unlock(), true); // unlock d
  expect(6, b.lock(), true); // now b is free to lock
  expect(7, d.lock(), false); // ancestor b is locked, must fail
  expect(8, c.unlock(), true); // unlock unrelated c
  expect(9, a.lock(), false); // descendant b still locked
  expect(10, b.unlock(), true); // free everything up
  expect(11, a.lock(), true); // now a can lock
  expect(12, d.isLocked(), false);
  expect(13, a.isLocked(), true);
  expect(14, a.unlock(), true);

  if (failures > 0) process.exitCode = 1;
}

runTests();
