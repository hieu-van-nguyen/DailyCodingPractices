/*
 * This problem was asked by Google.
 *
 * Given a binary search tree and a range [a, b] (inclusive), return the sum of
 * the elements of the binary search tree within the range.
 *
 * For example, given the following tree:
 *
 *     5
 *    / \
 *   3   8
 *  / \ / \
 * 2  4 6  10
 *
 * and the range [4, 9], return 23 (5 + 4 + 6 + 8).
 */

export {};

class TreeNode {
  private readonly value: number;
  left: TreeNode | null;
  right: TreeNode | null;

  constructor(val: number, left: TreeNode | null = null, right: TreeNode | null = null) {
    this.value = val;
    this.left = left;
    this.right = right;
  }

  /** The node's value (an accessor so a test subclass can count reads). */
  val(): number {
    return this.value;
  }
}

/**
 * Walk the tree but skip the parts that cannot contain anything in [low, high], using the BST ordering: when a
 * node is below the range (val < low), its whole LEFT subtree is smaller still, so only the right child
 * matters; when it is above the range (val > high), only the left child matters. A node inside the range
 * counts and both children are visited. Visits only the nodes in the range plus the nodes along the two
 * boundary paths: O(h + k) for k elements in the range.
 *
 * The range is inclusive on both ends; an empty range (low > high) sums to 0. An explicit stack is used so
 * a degenerate (list-shaped) tree cannot overflow the call stack. Duplicate values, if the tree has any, are
 * each counted. The sum is a plain number (Java used a long): values are 32-bit ints, so every sum stays far
 * below 2^53 for any tree that fits in memory.
 *
 * Time Complexity: O(h + k)
 * Space Complexity: O(h)
 */
function rangeSum(root: TreeNode | null, low: number, high: number): number {
  if (low > high) {
    return 0;
  }
  let total = 0;
  const stack: TreeNode[] = [];
  if (root !== null) {
    stack.push(root);
  }
  while (stack.length > 0) {
    const node = stack.pop() as TreeNode;
    const value = node.val();
    if (value < low) {
      if (node.right !== null) {
        stack.push(node.right);
      }
    } else if (value > high) {
      if (node.left !== null) {
        stack.push(node.left);
      }
    } else {
      total += value;
      if (node.left !== null) {
        stack.push(node.left);
      }
      if (node.right !== null) {
        stack.push(node.right);
      }
    }
  }
  return total;
}

/** Independent oracle: an in-order traversal of the whole tree, summing the values that fall in range. */
function rangeSumByFlattening(root: TreeNode | null, low: number, high: number): number {
  const values: number[] = [];
  const stack: TreeNode[] = [];
  let node = root;
  while (stack.length > 0 || node !== null) {
    while (node !== null) {
      stack.push(node);
      node = node.left;
    }
    node = stack.pop() as TreeNode;
    values.push(node.val());
    node = node.right;
  }
  let sum = 0;
  for (const v of values) {
    if (low <= v && v <= high) {
      sum += v;
    }
  }
  return sum;
}

/** Plain BST insertion (duplicates go right); used to build test trees. */
function insert(root: TreeNode | null, value: number): TreeNode {
  if (root === null) {
    return new TreeNode(value);
  }
  let node: TreeNode = root;
  while (true) {
    if (value < node.val()) {
      if (node.left === null) {
        node.left = new TreeNode(value);
        return root;
      }
      node = node.left;
    } else {
      if (node.right === null) {
        node.right = new TreeNode(value);
        return root;
      }
      node = node.right;
    }
  }
}

// --- Test Suite ---

/** Counts how many times a node's value is read. */
class CountingNode extends TreeNode {
  static visits = 0;

  constructor(val: number, left: TreeNode | null, right: TreeNode | null) {
    super(val, left, right);
  }

  override val(): number {
    CountingNode.visits++;
    return super.val();
  }
}

function balanced(low: number, high: number): TreeNode | null {
  if (low > high) {
    return null;
  }
  const mid = Math.floor((low + high) / 2);
  return new CountingNode(mid, balanced(low, mid - 1), balanced(mid + 1, high));
}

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

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function main(): void {
  const root = new TreeNode(5, new TreeNode(3, new TreeNode(2), new TreeNode(4)),
    new TreeNode(8, new TreeNode(6), new TreeNode(10)));
  let result = rangeSum(root, 4, 9);
  check(1, result === 23, `prompt example [4, 9]: 5 + 4 + 6 + 8 | Expected: 23, Got: ${result}`);

  const ranges = [[2, 10], [0, 100], [6, 6], [7, 7], [9, 20], [-5, 1], [5, 5], [2, 2], [10, 10], [9, 4], [3, 8]];
  const expecteds = [38, 38, 6, 0, 10, 0, 5, 2, 10, 0, 26];
  let testNumber = 1;
  for (let i = 0; i < ranges.length; i++) {
    testNumber++;
    const low = ranges[i][0];
    const high = ranges[i][1];
    result = rangeSum(root, low, high);
    check(testNumber, result === expecteds[i] && expecteds[i] === rangeSumByFlattening(root, low, high),
      `range [${low}, ${high}] | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  testNumber++;
  check(testNumber, rangeSum(null, 1, 5) === 0, "empty tree");

  testNumber++;
  const rng = mulberry32(150);
  const bad: string[] = [];
  for (let round = 0; round < 500; round++) {
    let tree: TreeNode | null = null;
    const count = nextInt(rng, 21);
    for (let i = 0; i < count; i++) {
      tree = insert(tree, nextInt(rng, 61) - 20); // duplicates possible
    }
    const low = nextInt(rng, 71) - 25;
    const high = nextInt(rng, 71) - 25;
    if (rangeSum(tree, low, high) !== rangeSumByFlattening(tree, low, high)) {
      bad.push(`(${low}, ${high})`);
    }
  }
  check(testNumber, bad.length === 0,
    `500 seeded random BSTs (with duplicates) and random ranges match flatten-and-filter | Bad: [${bad.slice(0, 2).join(", ")}]`);

  testNumber++;
  const chain = new TreeNode(0);
  let node = chain;
  for (let value = 1; value < 100_000; value++) {
    node.right = new TreeNode(value);
    node = node.right;
  }
  check(testNumber, rangeSum(chain, 10, 20) === 165, "a 100000-node list-shaped tree (no recursion)");

  testNumber++;
  const n = (1 << 14) - 1;
  const tree = balanced(1, n);
  CountingNode.visits = 0;
  result = rangeSum(tree, 100, 110);
  const visits = CountingNode.visits;
  check(testNumber, result === 1155 && visits < 80,
    `pruning: a narrow range in a ${n}-node balanced tree touches only ${visits} value reads, not ${n}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
