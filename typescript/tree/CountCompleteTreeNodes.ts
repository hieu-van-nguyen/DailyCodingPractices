/*
 * This problem was asked by Amazon.
 *
 * Given a complete binary tree, count the number of nodes in faster than
 * O(n) time. Recall that a complete binary tree has every level filled
 * except the last, and the nodes in the last level are filled starting from
 * the left.
 */

export {};

class Node {
  readonly val: number | null;
  protected leftChild: Node | null;
  protected rightChild: Node | null;

  constructor(val: number | null = null, left: Node | null = null, right: Node | null = null) {
    this.val = val;
    this.leftChild = left;
    this.rightChild = right;
  }

  /** The left child (an accessor so a test subclass can count child reads). */
  left(): Node | null {
    return this.leftChild;
  }

  right(): Node | null {
    return this.rightChild;
  }

  setLeft(value: Node | null): void {
    this.leftChild = value;
  }

  setRight(value: Node | null): void {
    this.rightChild = value;
  }
}

/**
 * Compare the heights of the leftmost path and the rightmost path. If they are equal, the tree is perfect,
 * with 2^h - 1 nodes and nothing more to look at. Otherwise count the root plus both subtrees recursively. In
 * a complete tree at most one subtree of any node is not perfect, so only one branch keeps recursing: one
 * O(log n) height walk per level of an O(log n) descent.
 *
 * Counts stay far below 2^53, so a plain number is exact (Java used long).
 *
 * Time Complexity: O(log^2 n)
 * Space Complexity: O(log n) for the recursion
 */
function countNodes(root: Node | null): number {
  if (root === null) {
    return 0;
  }

  let leftHeight = 0;
  let node: Node | null = root;
  while (node !== null) {
    leftHeight++;
    node = node.left();
  }
  let rightHeight = 0;
  node = root;
  while (node !== null) {
    rightHeight++;
    node = node.right();
  }

  if (leftHeight === rightHeight) {
    return 2 ** leftHeight - 1;
  }
  return 1 + countNodes(root.left()) + countNodes(root.right());
}

/** A complete tree with n nodes: node i has children 2i and 2i + 1 (heap numbering). */
function buildCompleteTree(n: number, nodeFactory: (val: number) => Node = (val) => new Node(val)): Node | null {
  const nodes: Node[] = new Array<Node>(n + 1);
  for (let i = 1; i <= n; i++) {
    nodes[i] = nodeFactory(i);
  }
  for (let i = 1; i <= n; i++) {
    if (2 * i <= n) {
      nodes[i].setLeft(nodes[2 * i]);
    }
    if (2 * i + 1 <= n) {
      nodes[i].setRight(nodes[2 * i + 1]);
    }
  }
  return n > 0 ? nodes[1] : null;
}

// --- Test Suite ---

/** Counts how many times a child pointer is read. */
class CountingNode extends Node {
  static reads = 0;

  constructor(val: number) {
    super(val);
  }

  override left(): Node | null {
    CountingNode.reads++;
    return super.left();
  }

  override right(): Node | null {
    CountingNode.reads++;
    return super.right();
  }
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  check(1, countNodes(null) === 0, "empty tree | Expected: 0");
  check(2, countNodes(new Node(1)) === 1, "single node | Expected: 1");

  // Hand-built: root with two children and one grandchild on the left.
  const tree = new Node(1, new Node(2, new Node(4), null), new Node(3));
  let result = countNodes(tree);
  check(3, result === 4, `last level only partly filled | Expected: 4, Got: ${result}`);

  const bad: number[] = [];
  let badCount = 0;
  for (let n = 0; n < 300; n++) {
    if (countNodes(buildCompleteTree(n)) !== n) {
      if (badCount < 5) {
        bad.push(n);
      }
      badCount++;
    }
  }
  check(4, badCount === 0, `complete trees of every size from 0 to 299 | Bad: [${bad.join(", ")}]`);

  // Prove sub-linear work: count how many times child pointers are read.
  const n = 100000;
  const big = buildCompleteTree(n, (val) => new CountingNode(val));
  CountingNode.reads = 0;
  result = countNodes(big);
  const reads = CountingNode.reads;
  const ok = result === n && reads < 2000;
  check(5, ok, `${n} nodes counted with far fewer than n child reads | Got: ${result}, reads: ${reads}`);

  const perfect = buildCompleteTree(1023);
  check(6, countNodes(perfect) === 1023, "perfect tree is answered from its height | Expected: 1023");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
