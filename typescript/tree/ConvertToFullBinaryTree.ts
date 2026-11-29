/*
 * This problem was asked by Yahoo.
 *
 * Recall that a full binary tree is one in which each node is either a leaf
 * node, or has two children. Given a binary tree, convert it to a full one
 * by removing nodes with only one child.
 *
 * For example, given the following tree:
 *
 *          0
 *       /     \
 *     1         2
 *   /            \
 * 3                 4
 *   \             /   \
 *     5          6     7
 *
 * You should convert it to:
 *
 *      0
 *   /     \
 * 5         4
 *         /   \
 *        6     7
 */

export {};

class Node {
  readonly val: number;
  left: Node | null;
  right: Node | null;

  constructor(val: number, left: Node | null = null, right: Node | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * Post-order. A node with two children stays, with both subtrees converted. A node with exactly one child is
 * removed: it is replaced by its converted child subtree (which may itself have been replaced). A leaf stays as
 * it is. The tree is edited in place by re-linking, and the root of the converted tree is returned, which is a
 * different node when the original root had a single child (a chain of single children collapses to the leaf
 * at its end). An empty tree stays empty.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h) for the recursion
 */
function makeFull(root: Node | null): Node | null {
  if (root === null) {
    return null;
  }
  if (root.left !== null && root.right !== null) {
    root.left = makeFull(root.left);
    root.right = makeFull(root.right);
    return root;
  }
  if (root.left !== null) {
    return makeFull(root.left);
  }
  if (root.right !== null) {
    return makeFull(root.right);
  }
  return root;
}

function isFull(root: Node | null): boolean {
  if (root === null) {
    return true;
  }
  if ((root.left === null) !== (root.right === null)) {
    return false;
  }
  return isFull(root.left) && isFull(root.right);
}

function toTuple(node: Node | null): string {
  return node === null ? "None" : `(${node.val}, ${toTuple(node.left)}, ${toTuple(node.right)})`;
}

/** Independent oracle input: values of nodes with 0 or 2 children, in preorder, from the ORIGINAL tree. */
function preorderOfKeptNodes(node: Node | null): number[] {
  const result: number[] = [];
  collectKept(node, result);
  return result;
}

function collectKept(node: Node | null, out: number[]): void {
  if (node === null) {
    return;
  }
  if ((node.left === null) === (node.right === null)) {
    out.push(node.val);
  }
  collectKept(node.left, out);
  collectKept(node.right, out);
}

function preorder(node: Node | null): number[] {
  const result: number[] = [];
  collectPreorder(node, result);
  return result;
}

function collectPreorder(node: Node | null, out: number[]): void {
  if (node === null) {
    return;
  }
  out.push(node.val);
  collectPreorder(node.left, out);
  collectPreorder(node.right, out);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sameList(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

let nextLabel = 0;

function randomTree(rng: () => number, depth: number): Node | null {
  if (depth === 0 || rng() < 0.25) {
    return null;
  }
  const label = nextLabel++;
  const left = randomTree(rng, depth - 1);
  const right = randomTree(rng, depth - 1);
  return new Node(label, left, right);
}

function main(): void {
  let tree: Node | null = new Node(0, new Node(1, new Node(3, null, new Node(5)), null),
    new Node(2, null, new Node(4, new Node(6), new Node(7))));
  let result = toTuple(makeFull(tree));
  let expected = "(0, (5, None, None), (4, (6, None, None), (7, None, None)))";
  check(1, result === expected, `prompt example | Expected: ${expected}, Got: ${result}`);

  check(2, makeFull(null) === null, "empty tree");
  check(3, toTuple(makeFull(new Node(1))) === "(1, None, None)", "single node stays");

  result = toTuple(makeFull(new Node(1, new Node(2, null, new Node(3)), null)));
  check(4, result === "(3, None, None)",
    `a chain of single children collapses to its leaf, so the root changes | Got: ${result}`);

  const full = new Node(1, new Node(2, new Node(4), new Node(5)), new Node(3));
  const snapshot = toTuple(full);
  check(5, toTuple(makeFull(full)) === snapshot, "a tree that is already full is unchanged");

  // A one-child node in the middle of a deeper tree: 1 -> (2 -> 3 only-right) and 4.
  tree = new Node(1, new Node(2, null, new Node(3, new Node(5), new Node(6))), new Node(4));
  result = toTuple(makeFull(tree));
  expected = "(1, (3, (5, None, None), (6, None, None)), (4, None, None))";
  check(6, result === expected, `a single-child node deep inside is spliced out | Got: ${result}`);

  const rng = mulberry32(73);
  let bad = 0;
  for (let round = 0; round < 400; round++) {
    const original = randomTree(rng, 6);
    const expectedValues = preorderOfKeptNodes(original);
    const converted = makeFull(original);
    if (!isFull(converted) || !sameList(preorder(converted), expectedValues)) {
      bad++;
    }
  }
  check(7, bad === 0, "400 seeded random trees: the result is full and holds exactly the 0- and 2-child nodes "
    + `in their original preorder | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
