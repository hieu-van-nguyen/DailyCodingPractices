/*
 * This problem was asked by Netflix.
 *
 * A Cartesian tree with sequence S is a binary tree defined by the following
 * two properties:
 *
 * - It is heap-ordered, so that each parent value is strictly less than that
 *   of its children.
 * - An in-order traversal of the tree produces nodes with values that
 *   correspond exactly to S.
 *
 * For example, given the sequence [3, 2, 6, 1, 9], the resulting Cartesian
 * tree would be:
 *
 *       1
 *     /   \
 *   2       9
 *  / \
 * 3   6
 *
 * Given a sequence S, construct the corresponding Cartesian tree
 */

export {};

class TreeNode {
  readonly val: number;
  left: TreeNode | null;
  right: TreeNode | null;

  constructor(val: number, left: TreeNode | null = null, right: TreeNode | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * Builds the tree in one left-to-right pass with a stack holding the "right spine" of the tree built so far
 * (the path from the root going right), whose values increase from bottom to top. For each new value v:
 * - pop every spine node larger than v. The last one popped (the one highest in the tree) becomes v's LEFT
 *   child: it and its whole subtree come before v in the sequence and are larger than v;
 * - v becomes the RIGHT child of the node now on top of the stack, if any (that node is smaller than v and
 *   nothing between them is);
 * - push v.
 * The bottom of the stack at the end is the root. Every element is pushed and popped at most once, so this is
 * O(n), against O(n log n) or worse for repeatedly splitting at the minimum. No recursion is used, so even a
 * sorted input (a tree as deep as it is long) is fine.
 *
 * Values must be distinct: "strictly less than its children" cannot be satisfied if the minimum of some part
 * appears twice (one copy would have to be a descendant of the other), so duplicates throw an Error. An empty
 * sequence gives null.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function buildCartesianTree(sequence: number[]): TreeNode | null {
  const distinct = new Set<number>();
  for (const value of sequence) {
    distinct.add(value);
  }
  if (distinct.size !== sequence.length) {
    throw new Error("a Cartesian tree with strict heap order needs distinct values");
  }
  // The stack is a list so the bottom (the root) stays reachable at the end.
  const stack: TreeNode[] = [];
  for (const value of sequence) {
    const node = new TreeNode(value);
    let lastPopped: TreeNode | null = null;
    while (stack.length > 0 && stack[stack.length - 1].val > value) {
      lastPopped = stack.pop() as TreeNode;
    }
    node.left = lastPopped;
    if (stack.length > 0) {
      stack[stack.length - 1].right = node;
    }
    stack.push(node);
  }
  return stack.length === 0 ? null : stack[0];
}

/**
 * Independent oracle: the definition itself. The minimum is the root; what lies before it forms the left
 * subtree, what lies after it the right one.
 */
function buildBySplitting(sequence: number[]): TreeNode | null {
  return split(sequence, 0, sequence.length);
}

function split(sequence: number[], from: number, to: number): TreeNode | null {
  if (from >= to) {
    return null;
  }
  let position = from;
  for (let i = from + 1; i < to; i++) {
    if (sequence[i] < sequence[position]) {
      position = i;
    }
  }
  return new TreeNode(sequence[position], split(sequence, from, position), split(sequence, position + 1, to));
}

/** Nested tuple (value, left, right) of the tree as a string; recursive, for small trees. */
function shape(node: TreeNode | null): string {
  return node === null ? "None" : `(${node.val}, ${shape(node.left)}, ${shape(node.right)})`;
}

/** Iterative in-order traversal (safe for very deep trees). */
function inOrder(root: TreeNode | null): number[] {
  const values: number[] = [];
  const stack: TreeNode[] = [];
  let node = root;
  while (stack.length > 0 || node !== null) {
    while (node !== null) {
      stack.push(node);
      node = node.left;
    }
    node = stack.pop() as TreeNode;
    values.push(node.val);
    node = node.right;
  }
  return values;
}

/** Iterative check that every parent is strictly less than its children. */
function isHeapOrdered(root: TreeNode | null): boolean {
  const stack: TreeNode[] = [];
  if (root !== null) {
    stack.push(root);
  }
  while (stack.length > 0) {
    const node = stack.pop() as TreeNode;
    for (const child of [node.left, node.right]) {
      if (child !== null) {
        if (!(node.val < child.val)) {
          return false;
        }
        stack.push(child);
      }
    }
  }
  return true;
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

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function shuffle<T>(list: T[], rng: () => number): void {
  for (let i = list.length - 1; i > 0; i--) {
    const j = nextInt(rng, i + 1);
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
}

function fmtList(values: number[]): string {
  return `[${values.join(", ")}]`;
}

function sameList(a: number[], b: number[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

function range(from: number, to: number, step: number): number[] {
  const count = Math.max(0, Math.trunc((to - from + step - (step > 0 ? 1 : -1)) / step));
  const result: number[] = new Array(count);
  for (let i = 0; i < count; i++) {
    result[i] = from + i * step;
  }
  return result;
}

function main(): void {
  const tree = buildCartesianTree([3, 2, 6, 1, 9]);
  const expected = "(1, (2, (3, None, None), (6, None, None)), (9, None, None))";
  check(1, shape(tree) === expected, `prompt example | Expected: ${expected}, Got: ${shape(tree)}`);

  check(2, buildCartesianTree([]) === null, "empty sequence gives no tree");
  check(3, shape(buildCartesianTree([7])) === "(7, None, None)", "one element");

  let result = shape(buildCartesianTree([1, 2, 3]));
  check(4, result === "(1, None, (2, None, (3, None, None)))",
    `an increasing sequence leans right | Got: ${result}`);

  result = shape(buildCartesianTree([3, 2, 1]));
  check(5, result === "(1, (2, (3, None, None), None), None)",
    `a decreasing sequence leans left | Got: ${result}`);

  result = shape(buildCartesianTree([2, 1, 3]));
  check(6, result === "(1, (2, None, None), (3, None, None))", "a valley: the minimum is the root");

  const errors: string[] = [];
  for (const bad of [[1, 1], [3, 2, 3], [5, 4, 5, 4]]) {
    try {
      buildCartesianTree(bad);
      errors.push(fmtList(bad));
    } catch (e: unknown) {
      // expected
    }
  }
  check(7, errors.length === 0, `duplicate values raise IllegalArgumentException | Accepted: [${errors.join(", ")}]`);

  const rng = mulberry32(137);
  const bad: string[] = [];
  for (let round = 0; round < 1000; round++) {
    const pool: number[] = [];
    for (let v = -30; v < 60; v++) {
      pool.push(v);
    }
    shuffle(pool, rng);
    const values = pool.slice(0, nextInt(rng, 15));
    const built = buildCartesianTree(values);
    if (shape(built) !== shape(buildBySplitting(values)) || !sameList(inOrder(built), values)
      || !isHeapOrdered(built)) {
      bad.push(fmtList(values));
    }
  }
  check(8, bad.length === 0, "1000 seeded random sequences: same tree as splitting at the minimum, in-order "
    + `equals the input, heap-ordered | Bad: [${bad.slice(0, 1).join(", ")}]`);

  const n = 100_000;
  const ascendingInput = range(0, n, 1);
  const descendingInput = range(n, 0, -1);
  const ascending = buildCartesianTree(ascendingInput);
  const descending = buildCartesianTree(descendingInput);
  const ok = sameList(inOrder(ascending), ascendingInput) && isHeapOrdered(ascending)
    && sameList(inOrder(descending), descendingInput) && isHeapOrdered(descending);
  check(9, ok, "100000 sorted values give trees 100000 deep, built (and checked) without recursion");

  const chosen = new Set<number>();
  while (chosen.size < 200_000) {
    chosen.add(nextInt(rng, 10_000_000));
  }
  const big = [...chosen];
  const built = buildCartesianTree(big);
  check(10, sameList(inOrder(built), big) && isHeapOrdered(built),
    "200000 random values in a single linear pass");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
