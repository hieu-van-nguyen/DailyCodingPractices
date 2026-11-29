/*
 * This problem was asked by Google.
 *
 * Invert a binary tree.
 *
 * For example, given the following tree:
 *
 *     a
 *    / \
 *   b   c
 *  / \  /
 * d   e f
 *
 * should become:
 *
 *   a
 *  / \
 *  c  b
 *  \  / \
 *   f e  d
 */

export {};

/** Binary tree node; the children are mutable because inversion swaps them in place. */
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
 * Recursively swap each node's left and right children, then invert both (now-swapped) subtrees. Mutates the
 * tree in place and returns the (unchanged) root for convenience; a null tree returns null.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h), recursion depth
 */
function invertTree<T>(root: Node<T> | null): Node<T> | null {
  if (root === null) {
    return null;
  }

  const swap = root.left;
  root.left = root.right;
  root.right = swap;
  invertTree(root.left);
  invertTree(root.right);

  return root;
}

function toPreorder<T>(root: Node<T> | null): T[] {
  const values: T[] = [];
  preorder(root, values);
  return values;
}

function preorder<T>(node: Node<T> | null, out: T[]): void {
  if (node === null) {
    return;
  }
  out.push(node.val);
  preorder(node.left, out);
  preorder(node.right, out);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java-style List.toString(): [a, b, c]. */
function fmt(values: unknown[]): string {
  return `[${values.join(", ")}]`;
}

function sameList<T>(a: T[], b: T[]): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

function main(): void {
  //     a            a
  //    / \          / \
  //   b   c   ->   c   b
  //  / \  /         \ / \
  // d   e f          f e d
  const d = new Node("d");
  const e = new Node("e");
  const f = new Node("f");
  const b = new Node("b", d, e);
  const c = new Node("c", f, null);
  const a = new Node("a", b, c);

  invertTree(a);
  const result = toPreorder(a);
  // After inversion: a -> (c -> (None, f)) , (b -> (e, d))
  const expected = ["a", "c", "f", "b", "e", "d"];
  check(1, sameList(result, expected), `Expected preorder: ${fmt(expected)}, Got: ${fmt(result)}`);

  // Inverting twice should restore the original shape.
  invertTree(a);
  const result2 = toPreorder(a);
  const originalExpected = ["a", "b", "d", "e", "c", "f"];
  check(
    2,
    sameList(result2, originalExpected),
    `Double inversion restores original | Expected: ${fmt(originalExpected)}, Got: ${fmt(result2)}`,
  );

  // Single node and empty tree.
  const single = new Node("x");
  invertTree(single);
  check(3, single.left === null && single.right === null && single.val === "x", "Single node unchanged");

  const result4 = invertTree<string>(null);
  check(4, result4 === null, `Empty tree | Expected: null, Got: ${result4}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
