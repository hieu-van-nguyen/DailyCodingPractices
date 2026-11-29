/*
 * This problem was asked by Salesforce.
 *
 * Write a program to merge two binary trees. Each node in the new tree should
 * hold a value equal to the sum of the values of the corresponding nodes of
 * the input trees.
 *
 * If only one input tree has a node in a given position, the corresponding
 * node in the new tree should match that input node.
 */

export {};

const LONG_MAX = (1n << 63n) - 1n;
const LONG_MIN = -(1n << 63n);

/** Math.addExact for 64-bit longs: throws instead of wrapping. */
function addExact(a: bigint, b: bigint): bigint {
  const r = a + b;
  if (r > LONG_MAX || r < LONG_MIN) {
    throw new RangeError("long overflow");
  }
  return r;
}

/** Binary tree node; values are 64-bit bigints and sums use addExact, so overflow is never silent. */
class TreeNode {
  val: bigint;
  left: TreeNode | null;
  right: TreeNode | null;

  constructor(val: bigint, left: TreeNode | null = null, right: TreeNode | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/** Iterative deep copy of a whole subtree. */
function copy(node: TreeNode | null): TreeNode | null {
  if (node === null) {
    return null;
  }
  const root = new TreeNode(node.val);
  const stack: Array<[TreeNode, TreeNode]> = [];
  stack.push([node, root]);
  while (stack.length > 0) {
    const [original, duplicate] = stack.pop() as [TreeNode, TreeNode];
    if (original.left !== null) {
      duplicate.left = new TreeNode(original.left.val);
      stack.push([original.left, duplicate.left]);
    }
    if (original.right !== null) {
      duplicate.right = new TreeNode(original.right.val);
      stack.push([original.right, duplicate.right]);
    }
  }
  return root;
}

/**
 * Walk both trees together, position by position. Where both have a node, create a new node holding the sum
 * of the two values and continue into each pair of children. Where only one tree has a node, the merged tree
 * gets a copy of that node's entire subtree (nothing in the other tree to add to it).
 *
 * The result is a brand-new tree: it shares no nodes with either input, and the inputs are left unchanged.
 * An explicit stack replaces recursion so that very deep trees cannot overflow it.
 *
 * Time Complexity: O(min(n, m)) to combine, plus O(size of the larger leftover subtrees) to copy them:
 * O(n + m) in the worst case
 * Space Complexity: O(h) for the stack, plus the output
 */
function mergeTrees(first: TreeNode | null, second: TreeNode | null): TreeNode | null {
  if (first === null || second === null) {
    return copy(first !== null ? first : second);
  }
  const root = new TreeNode(addExact(first.val, second.val));
  const stack: Array<[TreeNode, TreeNode, TreeNode]> = [];
  stack.push([first, second, root]);
  while (stack.length > 0) {
    const [a, b, merged] = stack.pop() as [TreeNode, TreeNode, TreeNode];

    if (a.left !== null && b.left !== null) {
      merged.left = new TreeNode(addExact(a.left.val, b.left.val));
      stack.push([a.left, b.left, merged.left]);
    } else if (a.left !== null || b.left !== null) {
      merged.left = copy(a.left !== null ? a.left : b.left);
    }

    if (a.right !== null && b.right !== null) {
      merged.right = new TreeNode(addExact(a.right.val, b.right.val));
      stack.push([a.right, b.right, merged.right]);
    } else if (a.right !== null || b.right !== null) {
      merged.right = copy(a.right !== null ? a.right : b.right);
    }
  }
  return root;
}

/**
 * Independent view of a tree: {path: value}, where a path is a string of 'L' and 'R' moves from the root
 * ("" is the root itself).
 */
function valuesByPath(root: TreeNode | null): Map<string, bigint> {
  const mapping = new Map<string, bigint>();
  const stack: Array<[string, TreeNode]> = [];
  if (root !== null) {
    stack.push(["", root]);
  }
  while (stack.length > 0) {
    const [path, node] = stack.pop() as [string, TreeNode];
    mapping.set(path, node.val);
    if (node.left !== null) {
      stack.push([path + "L", node.left]);
    }
    if (node.right !== null) {
      stack.push([path + "R", node.right]);
    }
  }
  return mapping;
}

/** Nested spec [value, left, right]; null is an empty side. */
type Nested = [number | bigint, Nested | null, Nested | null];

/** Builds a tree from nested arrays [value, left, right]. Meant for small test trees (recursive). */
function fromNested(spec: Nested | null): TreeNode | null {
  if (spec === null) {
    return null;
  }
  return new TreeNode(BigInt(spec[0]), fromNested(spec[1]), fromNested(spec[2]));
}

/** The inverse of fromNested: nested [bigint value, left, right] arrays, comparable with `same`. */
function toNested(root: TreeNode | null): Nested | null {
  return root === null ? null : [root.val, toNested(root.left), toNested(root.right)];
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Shorthand for a nested spec [value, left, right]. */
function n(value: number, left: Nested | null, right: Nested | null): Nested {
  return [value, left, right];
}

function same(x: Nested | null, y: Nested | null): boolean {
  if (x === null || y === null) {
    return x === y;
  }
  return BigInt(x[0]) === BigInt(y[0]) && same(x[1], y[1]) && same(x[2], y[2]);
}

function show(nested: Nested | null): string {
  return nested === null ? "None" : `(${nested[0]}, ${show(nested[1])}, ${show(nested[2])})`;
}

function collect(root: TreeNode | null): TreeNode[] {
  const nodes: TreeNode[] = [];
  const stack: TreeNode[] = [];
  if (root !== null) {
    stack.push(root);
  }
  while (stack.length > 0) {
    const node = stack.pop() as TreeNode;
    nodes.push(node);
    if (node.left !== null) {
      stack.push(node.left);
    }
    if (node.right !== null) {
      stack.push(node.right);
    }
  }
  return nodes;
}

function mapsEqual(x: Map<string, bigint>, y: Map<string, bigint>): boolean {
  if (x.size !== y.size) {
    return false;
  }
  for (const [key, value] of x) {
    if (y.get(key) !== value) {
      return false;
    }
  }
  return true;
}

/** Seeded PRNG returning floats in [0, 1) (stream differs from Java's Random). */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

function randomTree(rng: () => number, size: number): TreeNode | null {
  if (size === 0) {
    return null;
  }
  const root = new TreeNode(BigInt(nextInt(rng, 19) - 9));
  const nodes: TreeNode[] = [root];
  for (let i = 0; i < size - 1; i++) {
    for (;;) {
      const parent = nodes[nextInt(rng, nodes.length)];
      const goLeft = rng() < 0.5;
      if ((goLeft ? parent.left : parent.right) === null) {
        const node = new TreeNode(BigInt(nextInt(rng, 19) - 9));
        if (goLeft) {
          parent.left = node;
        } else {
          parent.right = node;
        }
        nodes.push(node);
        break;
      }
    }
  }
  return root;
}

function main(): void {
  const a = fromNested(n(1, n(3, n(5, null, null), null), n(2, null, null)));
  const b = fromNested(n(2, n(1, null, n(4, null, null)), n(3, null, n(7, null, null))));
  let merged = mergeTrees(a, b);
  const expected = n(3, n(4, n(5, null, null), n(4, null, null)), n(5, null, n(7, null, null)));
  check(
    1,
    same(toNested(merged), expected),
    `overlapping trees: values add, one-sided positions are copied | Expected: ${show(expected)}, Got: ${show(toNested(merged))}`,
  );

  check(2, mergeTrees(null, null) === null, "two empty trees");
  const only = fromNested(n(4, n(2, null, null), null)) as TreeNode;
  const ok = same(toNested(mergeTrees(only, null)), toNested(only)) &&
    same(toNested(only), toNested(mergeTrees(null, only)));
  check(3, ok, "merging with an empty tree gives a copy of the other");

  const leftOnly = fromNested(n(1, n(2, n(3, null, null), null), null));
  const rightOnly = fromNested(n(10, null, n(20, null, n(30, null, null))));
  let result = toNested(mergeTrees(leftOnly, rightOnly));
  check(
    4,
    same(result, n(11, n(2, n(3, null, null), null), n(20, null, n(30, null, null)))),
    `trees that only overlap at the root keep each other's branches | Got: ${show(result)}`,
  );

  const snapshotA = toNested(a);
  const snapshotB = toNested(b);
  merged = mergeTrees(a, b);
  const inputNodes = new Set<TreeNode>(); // reference identity, like IdentityHashMap
  for (const node of collect(a)) {
    inputNodes.add(node);
  }
  for (const node of collect(b)) {
    inputNodes.add(node);
  }
  let shared = 0;
  for (const node of collect(merged)) {
    if (inputNodes.has(node)) {
      shared++;
    }
  }
  check(
    5,
    same(toNested(a), snapshotA) && same(toNested(b), snapshotB) && shared === 0,
    `the inputs are unchanged and no node is shared with them | Shared: ${shared}`,
  );

  const mutating = mergeTrees(only, null) as TreeNode;
  mutating.val = 999n;
  check(6, only.val === 4n, "even a one-sided merge returns a copy: editing it does not touch the input");

  const twin = fromNested(n(1, n(2, null, null), n(3, null, null)));
  result = toNested(mergeTrees(twin, twin));
  check(
    7,
    same(result, n(2, n(4, null, null), n(6, null, null))),
    `merging a tree with itself doubles every value | Got: ${show(result)}`,
  );

  const rng = mulberry32(138);
  let bad = 0;
  for (let round = 0; round < 800; round++) {
    const first = randomTree(rng, nextInt(rng, 13));
    const second = randomTree(rng, nextInt(rng, 13));
    const pathsA = valuesByPath(first);
    const pathsB = valuesByPath(second);
    const expectedPaths = new Map<string, bigint>();
    const allPaths = new Set<string>(pathsA.keys());
    for (const key of pathsB.keys()) {
      allPaths.add(key);
    }
    for (const path of allPaths) {
      expectedPaths.set(path, (pathsA.get(path) ?? 0n) + (pathsB.get(path) ?? 0n));
    }
    if (!mapsEqual(valuesByPath(mergeTrees(first, second)), expectedPaths)) {
      bad++;
    }
  }
  check(
    8,
    bad === 0,
    `800 seeded random pairs: the merged tree has a node at every position either input has, holding the sum | Bad: ${bad}`,
  );

  const length = 60_000;
  const chainA = new TreeNode(1n);
  const chainB = new TreeNode(2n);
  let nodeA = chainA;
  let nodeB = chainB;
  for (let i = 0; i < length; i++) {
    nodeA.left = new TreeNode(1n);
    nodeB.left = new TreeNode(2n);
    nodeA = nodeA.left;
    nodeB = nodeB.left;
  }
  merged = mergeTrees(chainA, chainB);
  let depth = 0;
  let walker = merged as TreeNode;
  while (walker.left !== null) {
    depth++;
    walker = walker.left;
  }
  check(9, depth === length && walker.val === 3n, "two chains of 60000 nodes merge without recursion");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
