/*
 * This problem was asked by Google.
 *
 * Given the root of a binary tree, return a deepest node. For example, in
 * the following tree, return d.
 *
 *     a
 *    / \
 *   b   c
 *  /
 * d
 */

export {};

class Node<T> {
  readonly val: T;
  left: Node<T> | null;
  right: Node<T> | null;

  constructor(val: T, left: Node<T> | null = null, right: Node<T> | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * Level-order (BFS) traversal: the last node dequeued is guaranteed to be on the deepest level, since every
 * shallower level is fully drained from the queue before any deeper node is added. Returns null for an empty
 * tree.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n) for the queue (worst case, a full last level)
 */
function deepestNode<T>(root: Node<T> | null): Node<T> | null {
  if (root === null) {
    return null;
  }

  let queue: Node<T>[] = [root];
  let last: Node<T> = root;

  while (queue.length > 0) {
    const nextQueue: Node<T>[] = [];
    for (const node of queue) {
      last = node;
      if (node.left !== null) {
        nextQueue.push(node.left);
      }
      if (node.right !== null) {
        nextQueue.push(node.right);
      }
    }
    queue = nextQueue;
  }

  return last;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  //     a
  //    / \
  //   b   c
  //  /
  // d
  const d = new Node<string>("d");
  const b = new Node<string>("b", d, null);
  const c = new Node<string>("c");
  const a = new Node<string>("a", b, c);

  const result1 = deepestNode(a);
  check(1, result1 === d, `Unique deepest node | Expected: d, Got: ${result1 !== null ? result1.val : null}`);

  // Two nodes tied for deepest -- assert membership, not one hardcoded node.
  const e = new Node<string>("e");
  const f = new Node<string>("f");
  const b2 = new Node<string>("b", e, null);
  const c2 = new Node<string>("c", null, f);
  const a2 = new Node<string>("a", b2, c2);
  const result2 = deepestNode(a2);
  check(2, result2 === e || result2 === f,
    `Two-deepest tie | Expected: e or f, Got: ${result2 !== null ? result2.val : null}`);

  // Single node tree.
  const single = new Node<string>("x");
  const result3 = deepestNode(single);
  check(3, result3 === single, `Single-node tree | Expected: x, Got: ${result3 !== null ? result3.val : null}`);

  // Empty tree.
  const result4 = deepestNode<string>(null);
  check(4, result4 === null, `Empty tree | Expected: None, Got: ${result4}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
