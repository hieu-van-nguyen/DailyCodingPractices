/*
 * This problem was asked by Twitter.
 *
 * Given a binary tree, find the lowest common ancestor (LCA) of two given
 * nodes in the tree. Assume that each node in the tree also has a pointer
 * to its parent.
 *
 * According to the definition of LCA on Wikipedia: "The lowest common
 * ancestor is defined between two nodes v and w as the lowest node in T
 * that has both v and w as descendants (where we allow a node to be a
 * descendant of itself)."
 */

export {};

/** Binary tree node with a parent pointer; the constructor wires the children's parent pointers. */
class Node<T> {
  readonly val: T;
  readonly left: Node<T> | null;
  readonly right: Node<T> | null;
  parent: Node<T> | null;

  constructor(val: T, left: Node<T> | null = null, right: Node<T> | null = null) {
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

function depthOf<T>(start: Node<T>): number {
  let node = start;
  let depth = 0;
  while (node.parent !== null) {
    node = node.parent;
    depth++;
  }
  return depth;
}

/**
 * The parent pointers make a subtree search unnecessary. Measure each node's depth, lift the deeper node
 * until both are at the same depth, then climb both one step at a time until they meet. That meeting node is
 * the lowest node that is an ancestor of (or equal to) both. If the nodes belong to different trees the climbs
 * run off the top together and null is returned.
 *
 * Time Complexity: O(h)
 * Space Complexity: O(1)
 */
function lowestCommonAncestor<T>(first: Node<T>, second: Node<T>): Node<T> | null {
  let a: Node<T> | null = first;
  let b: Node<T> | null = second;
  let depthA = depthOf(first);
  let depthB = depthOf(second);
  while (depthA > depthB) {
    a = (a as Node<T>).parent;
    depthA--;
  }
  while (depthB > depthA) {
    b = (b as Node<T>).parent;
    depthB--;
  }

  while (a !== b) {
    a = (a as Node<T>).parent;
    b = (b as Node<T>).parent;
    if (a === null || b === null) {
      return null;
    }
  }
  return a;
}

// --- Test Suite ---

let failures = 0;
let testNumber = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function checkLca(a: Node<number>, b: Node<number>, expected: Node<number>): void {
  testNumber++;
  const result = lowestCommonAncestor(a, b);
  const got = result !== null ? result.val : null;
  check(testNumber, result === expected, `LCA(${a.val}, ${b.val}) | Expected: ${expected.val}, Got: ${got}`);
}

function main(): void {
  //         3
  //       /   \
  //      5     1
  //     / \   / \
  //    6   2 0   8
  //       / \
  //      7   4
  const n7 = new Node(7);
  const n4 = new Node(4);
  const n6 = new Node(6);
  const n2 = new Node(2, n7, n4);
  const n5 = new Node(5, n6, n2);
  const n0 = new Node(0);
  const n8 = new Node(8);
  const n1 = new Node(1, n0, n8);
  const n3 = new Node(3, n5, n1);

  checkLca(n5, n1, n3); // different subtrees -> root
  checkLca(n5, n4, n5); // one node is the ancestor of the other
  checkLca(n6, n4, n5);
  checkLca(n7, n4, n2); // siblings -> their parent
  checkLca(n6, n6, n6); // a node is its own descendant
  checkLca(n0, n8, n1);
  checkLca(n7, n8, n3);

  testNumber++;
  const otherTreeNode = new Node(100);
  const result = lowestCommonAncestor(n6, otherTreeNode);
  check(testNumber, result === null, `Nodes in different trees | Expected: null, Got: ${result === null ? null : result.val}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
