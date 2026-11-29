/*
 * This problem was asked by Amazon.
 *
 * Given an integer N, construct all possible binary search trees with N
 * nodes.
 */

export {};

class TreeNode {
  val: number;
  left: TreeNode | null;
  right: TreeNode | null;

  constructor(val: number, left: TreeNode | null = null, right: TreeNode | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

function clone(node: TreeNode | null): TreeNode | null {
  if (node === null) {
    return null;
  }
  return new TreeNode(node.val, clone(node.left), clone(node.right));
}

function build(low: number, high: number): (TreeNode | null)[] {
  const trees: (TreeNode | null)[] = [];
  if (low > high) {
    trees.push(null);
    return trees;
  }
  for (let root = low; root <= high; root++) {
    const lefts = build(low, root - 1);
    const rights = build(root + 1, high); // each side is built once per root
    for (const left of lefts) {
      for (const right of rights) {
        trees.push(new TreeNode(root, clone(left), clone(right)));
      }
    }
  }
  return trees;
}

/**
 * Uses the keys 1..N. Each key in turn is the root; every key below it must go in the left subtree and every
 * key above it in the right one, and those two ranges are independent. So the trees over a range
 * [low, high] are every (left tree over [low, root-1], right tree over [root+1, high]) pairing, for every
 * root. The empty range has exactly one tree: null.
 *
 * Each returned tree is a separate, fully independent structure: no node object is shared with another
 * tree (the subtree lists are cloned when they are paired up), so changing one tree never changes another.
 *
 * N = 0 returns a list holding a single null: there is exactly one tree with no nodes, the empty tree.
 * The count is the Catalan number C(N) = 1, 1, 2, 5, 14, 42, ...; the output itself is that many trees of N
 * nodes each. Throws an Error for negative N.
 *
 * Time Complexity: O(N * C(N)) to build and copy the output (the intermediate subtree lists are smaller
 * than the final list, and cloning costs O(N) per tree)
 * Space Complexity: O(N * C(N)) for the output
 */
function allBinarySearchTrees(n: number): (TreeNode | null)[] {
  if (n < 0) {
    throw new Error("N must not be negative");
  }
  return build(1, n);
}

const LONG_MIN = -9223372036854775808n;
const LONG_MAX = 9223372036854775807n;

function addExact(a: bigint, b: bigint): bigint {
  const r = a + b;
  if (r < LONG_MIN || r > LONG_MAX) {
    throw new RangeError("long overflow");
  }
  return r;
}

function multiplyExact(a: bigint, b: bigint): bigint {
  const r = a * b;
  if (r < LONG_MIN || r > LONG_MAX) {
    throw new RangeError("long overflow");
  }
  return r;
}

/** Independent count: C(n) = C(0) C(n-1) + C(1) C(n-2) + ... + C(n-1) C(0). Exact in a 64-bit long up to n = 35 (bigint here). */
function catalan(n: number): bigint {
  const counts: bigint[] = new Array<bigint>(n + 1).fill(0n);
  counts[0] = 1n;
  for (let size = 1; size <= n; size++) {
    let total = 0n;
    for (let i = 0; i < size; i++) {
      total = addExact(total, multiplyExact(counts[i], counts[size - 1 - i]));
    }
    counts[size] = total;
  }
  return counts[n];
}

/** A string that identifies the tree's exact shape and keys. */
function serialize(node: TreeNode | null): string {
  if (node === null) {
    return "#";
  }
  return `(${node.val} ${serialize(node.left)} ${serialize(node.right)})`;
}

function insert(root: TreeNode | null, key: number): TreeNode {
  if (root === null) {
    return new TreeNode(key);
  }
  if (key < root.val) {
    root.left = insert(root.left, key);
  } else {
    root.right = insert(root.right, key);
  }
  return root;
}

function permute(keys: number[], index: number, shapes: Set<string>): void {
  if (index === keys.length) {
    let root: TreeNode | null = null;
    for (const key of keys) {
      root = insert(root, key);
    }
    shapes.add(serialize(root));
    return;
  }
  for (let i = index; i < keys.length; i++) {
    let tmp = keys[index];
    keys[index] = keys[i];
    keys[i] = tmp;
    permute(keys, index + 1, shapes);
    tmp = keys[index];
    keys[index] = keys[i];
    keys[i] = tmp;
  }
}

/** Independent oracle: insert each permutation of 1..N into a plain BST and collect the distinct results. */
function shapesByInsertion(n: number): Set<string> {
  const keys: number[] = [];
  for (let i = 0; i < n; i++) {
    keys.push(i + 1);
  }
  const shapes = new Set<string>();
  permute(keys, 0, shapes);
  return shapes;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function inOrder(node: TreeNode | null, out: number[]): void {
  if (node !== null) {
    inOrder(node.left, out);
    out.push(node.val);
    inOrder(node.right, out);
  }
}

// Java used long bounds; Infinity bounds behave the same for int keys.
function isBst(node: TreeNode | null, low: number, high: number): boolean {
  return node === null || (low < node.val && node.val < high && isBst(node.left, low, node.val)
    && isBst(node.right, node.val, high));
}

function nodeIds(node: TreeNode | null, out: TreeNode[]): void {
  if (node !== null) {
    out.push(node);
    nodeIds(node.left, out);
    nodeIds(node.right, out);
  }
}

function sortedSerials(trees: (TreeNode | null)[]): string[] {
  const serials = trees.map((t) => serialize(t));
  serials.sort();
  return serials;
}

function sameList<T>(a: T[], b: T[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function sameSet(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const x of a) {
    if (!b.has(x)) {
      return false;
    }
  }
  return true;
}

/** Java List.toString() style: [a, b]. */
function fmt(list: unknown[]): string {
  return `[${list.map(String).join(", ")}]`;
}

function main(): void {
  let result = allBinarySearchTrees(0);
  check(1, result.length === 1 && result[0] === null, `N = 0: the single empty tree | Got: ${fmt(result)}`);

  result = allBinarySearchTrees(1);
  check(2, sameList(sortedSerials(result), ["(1 # #)"]), "N = 1");

  let serials = sortedSerials(allBinarySearchTrees(2));
  check(3, sameList(serials, ["(1 # (2 # #))", "(2 (1 # #) #)"]), `N = 2: two trees | Got: ${fmt(serials)}`);

  serials = sortedSerials(allBinarySearchTrees(3));
  const expected: string[] = ["(1 # (2 # (3 # #)))", "(1 # (3 (2 # #) #))",
    "(2 (1 # #) (3 # #))", "(3 (1 # (2 # #)) #)", "(3 (2 (1 # #) #) #)"];
  expected.sort();
  check(4, sameList(serials, expected), `N = 3: the five trees | Got: ${fmt(serials)}`);

  const counts: number[] = [];
  let catalanOk = true;
  for (let n = 0; n < 10; n++) {
    counts.push(allBinarySearchTrees(n).length);
    catalanOk = catalanOk && catalan(n) === BigInt(counts[n]);
  }
  check(5, sameList(counts, [1, 1, 2, 5, 14, 42, 132, 429, 1430, 4862]) && catalanOk,
    `counts are the Catalan numbers 1..4862 for N = 0..9 | Got: ${fmt(counts)}`);

  let bad: number[] = [];
  for (let n = 1; n < 8; n++) {
    const trees = allBinarySearchTrees(n);
    const distinct = new Set<string>();
    let valid = true;
    const wanted: number[] = [];
    for (let i = 1; i <= n; i++) {
      wanted.push(i);
    }
    for (const t of trees) {
      distinct.add(serialize(t));
      const keys: number[] = [];
      inOrder(t, keys);
      valid = valid && isBst(t, -Infinity, Infinity) && sameList(keys, wanted);
    }
    if (distinct.size !== trees.length || !valid) {
      bad.push(n);
    }
  }
  check(6, bad.length === 0,
    `N = 1..7: every tree is a valid BST holding exactly 1..N, and all trees are distinct | Bad N: ${fmt(bad)}`);

  bad = [];
  for (let n = 1; n < 7; n++) {
    const generated = new Set<string>(sortedSerials(allBinarySearchTrees(n)));
    if (!sameSet(generated, shapesByInsertion(n))) {
      bad.push(n);
    }
  }
  check(7, bad.length === 0,
    `N = 1..6: the same set of trees as inserting every permutation into a BST | Bad N: ${fmt(bad)}`);

  let trees = allBinarySearchTrees(5);
  const nodes: TreeNode[] = [];
  for (const t of trees) {
    nodeIds(t, nodes);
  }
  const unique = new Set<TreeNode>(nodes); // Set of objects compares by reference identity
  check(8, nodes.length === unique.size && nodes.length === 5 * trees.length,
    "no node object is shared between (or within) trees");

  trees = allBinarySearchTrees(4);
  const before = trees.map((t) => serialize(t));
  const first = trees[0] as TreeNode;
  first.val = 999;
  let walker: TreeNode = first;
  while (walker.left !== null || walker.right !== null) {
    walker = (walker.left !== null ? walker.left : walker.right) as TreeNode;
  }
  walker.val = -1;
  let othersSame = true;
  for (let i = 1; i < trees.length; i++) {
    othersSame = othersSame && serialize(trees[i]) === before[i];
  }
  check(9, othersSame && serialize(trees[0]) !== before[0],
    "editing one tree leaves all the others unchanged");

  let threw = false;
  try {
    allBinarySearchTrees(-1);
  } catch (e: unknown) {
    threw = true;
  }
  check(10, threw, "negative N raises an Error");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
