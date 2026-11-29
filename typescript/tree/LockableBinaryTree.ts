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

export {};

/** A binary tree node that can be locked and unlocked under the ancestor/descendant rule. */
class LockableNode<T> {
  readonly #val: T;
  readonly #left: LockableNode<T> | null;
  readonly #right: LockableNode<T> | null;
  #parent: LockableNode<T> | null;
  #locked: boolean = false;
  // Count of locked nodes in this node's subtree (excluding itself). Maintained incrementally on every
  // successful lock/unlock so a node can answer "do I have a locked descendant?" in O(1) instead of
  // scanning its whole subtree.
  #lockedDescendantCount: number = 0;

  constructor(
    val: T,
    left: LockableNode<T> | null = null,
    right: LockableNode<T> | null = null,
    parent: LockableNode<T> | null = null,
  ) {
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

  val(): T {
    return this.#val;
  }

  left(): LockableNode<T> | null {
    return this.#left;
  }

  right(): LockableNode<T> | null {
    return this.#right;
  }

  parent(): LockableNode<T> | null {
    return this.#parent;
  }

  isLocked(): boolean {
    return this.#locked;
  }

  /**
   * Fails if this node is already locked, has any locked descendant (O(1) via the maintained count), or has
   * any locked ancestor (O(h) walk up). On success, bumps every ancestor's descendant count by one.
   *
   * Time Complexity: O(h)
   */
  lock(): boolean {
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
   */
  unlock(): boolean {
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

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function expectBool(number: number, result: boolean, expected: boolean): void {
  check(number, result === expected, `Expected: ${expected}, Got: ${result}`);
}

function main(): void {
  //       a
  //      / \
  //     b   c
  //    /
  //   d
  const d = new LockableNode<string>("d");
  const b = new LockableNode<string>("b", d, null);
  const c = new LockableNode<string>("c");
  const a = new LockableNode<string>("a", b, c);

  expectBool(1, d.lock(), true); // lock a leaf
  expectBool(2, a.lock(), false); // ancestor of locked d, must fail
  expectBool(3, b.lock(), false); // descendant (d) is locked, must fail
  expectBool(4, c.lock(), true); // unrelated branch, unaffected
  expectBool(5, d.unlock(), true); // unlock d
  expectBool(6, b.lock(), true); // now b is free to lock
  expectBool(7, d.lock(), false); // ancestor b is locked, must fail
  expectBool(8, c.unlock(), true); // unlock unrelated c
  expectBool(9, a.lock(), false); // descendant b still locked
  expectBool(10, b.unlock(), true); // free everything up
  expectBool(11, a.lock(), true); // now a can lock
  expectBool(12, d.isLocked(), false);
  expectBool(13, a.isLocked(), true);
  expectBool(14, a.unlock(), true);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
