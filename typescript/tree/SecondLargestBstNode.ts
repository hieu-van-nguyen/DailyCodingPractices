/*
 * This problem was asked by Dropbox.
 *
 * Given the root to a binary search tree, find the second largest node in
 * the tree.
 */

export {};

class Node {
  val: number;
  left: Node | null;
  right: Node | null;

  constructor(val: number, left: Node | null = null, right: Node | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * The largest node is found by walking right until there are no more right children. The second largest is
 * then either that node's parent (if the largest node has no left subtree, since then its parent is the next
 * value down) or the maximum of the largest node's left subtree (if it has one, since everything in that
 * subtree is smaller than the largest but the subtree's own max is the next-highest overall).
 *
 * Returns null when the tree has fewer than two nodes.
 *
 * Time Complexity: O(h), where h is the tree height
 * Space Complexity: O(1)
 */
function secondLargest(root: Node | null): number | null {
  if (root === null || (root.left === null && root.right === null)) {
    return null;  // fewer than two nodes in the tree
  }

  let node: Node = root;
  let parent: Node | null = null;
  while (node.right !== null) {
    parent = node;
    node = node.right;
  }

  if (node.left !== null) {
    node = node.left;
    while (node.right !== null) {
      node = node.right;
    }
    return node.val;
  }

  return (parent as Node).val;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Seeded PRNG (the stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function insert(root: Node | null, val: number): Node {
  if (root === null) {
    return new Node(val);
  }
  let node: Node = root;
  while (true) {
    if (val < node.val) {
      if (node.left === null) {
        node.left = new Node(val);
        break;
      }
      node = node.left;
    } else {
      if (node.right === null) {
        node.right = new Node(val);
        break;
      }
      node = node.right;
    }
  }
  return root;
}

function randomValues(rng: () => number): number[] {
  const n = nextInt(rng, 12);
  const values: number[] = [];
  for (let i = 0; i < n; i++) {
    values.push(nextInt(rng, 40) - 20);
  }
  return values;
}

function main(): void {
  //        5
  //       / \
  //      3   8
  //     / \   \
  //    2   4   9
  const root = new Node(5, new Node(3, new Node(2), new Node(4)), new Node(8, null, new Node(9)));

  //     5
  //      \
  //       8
  //      /
  //     6
  const rightHeavyWithLeftChild = new Node(5, null, new Node(8, new Node(6), null));

  const trees: (Node | null)[] = [
    root,                                        // largest is 9, its parent is 8
    rightHeavyWithLeftChild,                     // largest is 8, its left subtree max is 6
    new Node(1, new Node(0), null),              // simple 2-node tree
    new Node(1),                                 // single node, no second largest
    null,                                        // empty tree
  ];
  const expected: (number | null)[] = [8, 6, 0, null, null];

  let number = 0;
  for (let i = 0; i < trees.length; i++) {
    number++;
    const result = secondLargest(trees[i]);
    const ok = result === expected[i];
    check(number, ok, `Expected: ${expected[i]}, Got: ${result}`);
  }

  // Extra: seeded random BSTs (distinct values) against the sorted list.
  number++;
  const rng = mulberry32(77);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const values = [...new Set(randomValues(rng))];
    let tree: Node | null = null;
    for (const v of values) {
      tree = insert(tree, v);
    }
    values.sort((a, b) => a - b);
    const want = values.length < 2 ? null : values[values.length - 2];
    const got = secondLargest(tree);
    if (want !== got) {
      bad++;
    }
  }
  check(number, bad === 0, `500 seeded random BSTs match the second-largest of the sorted values | Bad: ${bad}`);

  // Extra: a 100000-deep right chain (iterative, no recursion).
  number++;
  const chain = new Node(0);
  let tail = chain;
  for (let i = 1; i < 100_000; i++) {
    tail.right = new Node(i);
    tail = tail.right;
  }
  const chainResult = secondLargest(chain);
  check(number, chainResult !== null && chainResult === 99_998, `100000-deep right chain | Got: ${chainResult}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
