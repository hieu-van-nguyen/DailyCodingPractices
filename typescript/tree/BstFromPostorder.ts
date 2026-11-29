/*
 * This problem was asked by Google.
 *
 * Given the sequence of keys visited by a postorder traversal of a binary
 * search tree, reconstruct the tree.
 *
 * For example, given the sequence 2, 4, 3, 8, 7, 5, you should construct
 * the following tree:
 *
 *     5
 *    / \
 *   3   7
 *  / \   \
 * 2   4   8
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
 * Postorder is left, right, root, so the LAST key is the root. Read the sequence backwards (root, then right
 * subtree, then left subtree) and keep an open interval (low, high) that the next key must fall in: a key
 * outside it belongs to some ancestor's other side, so the current subtree ends there. Going right first is
 * essential, because reversed postorder visits the right subtree before the left one.
 *
 * Keys are assumed distinct. If the sequence is not the postorder of any BST (a key out of range is left
 * over, or a key repeats), an Error is thrown. An empty sequence returns null.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(h) recursion, h up to n for a skewed tree
 */
function buildBstFromPostorder(postorder: number[]): Node | null {
  const index = [postorder.length - 1];
  const root = build(postorder, index, -Infinity, Infinity);
  if (index[0] !== -1) {
    throw new Error("sequence is not the postorder traversal of a BST");
  }
  return root;
}

// low and high are exclusive bounds; -Infinity / Infinity stand in for the unbounded ends.
function build(postorder: number[], index: number[], low: number, high: number): Node | null {
  if (index[0] < 0 || !(low < postorder[index[0]] && postorder[index[0]] < high)) {
    return null;
  }
  const node = new Node(postorder[index[0]]);
  index[0]--;
  node.right = build(postorder, index, node.val, high);
  node.left = build(postorder, index, low, node.val);
  return node;
}

function postorderOf(node: Node | null): number[] {
  const result: number[] = [];
  collectPostorder(node, result);
  return result;
}

function collectPostorder(node: Node | null, out: number[]): void {
  if (node === null) {
    return;
  }
  collectPostorder(node.left, out);
  collectPostorder(node.right, out);
  out.push(node.val);
}

/** Structure as (val, left, right) tuples, None for an empty child (rendered as a string). */
function toTuple(node: Node | null): string {
  if (node === null) {
    return "None";
  }
  return `(${node.val}, ${toTuple(node.left)}, ${toTuple(node.right)})`;
}

function insert(root: Node | null, val: number): Node {
  if (root === null) {
    return new Node(val);
  }
  if (val < root.val) {
    root.left = insert(root.left, val);
  } else {
    root.right = insert(root.right, val);
  }
  return root;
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
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function throwsIllegalArgument(bad: number[]): boolean {
  try {
    buildBstFromPostorder(bad);
    return false;
  } catch (e: unknown) {
    return e instanceof Error;
  }
}

function main(): void {
  let result = toTuple(buildBstFromPostorder([2, 4, 3, 8, 7, 5]));
  let expected = "(5, (3, (2, None, None), (4, None, None)), (7, None, (8, None, None)))";
  check(1, result === expected, `prompt example | Expected: ${expected}, Got: ${result}`);

  check(2, buildBstFromPostorder([]) === null, "empty sequence -> None");

  result = toTuple(buildBstFromPostorder([7]));
  check(3, result === "(7, None, None)", `single key | Got: ${result}`);

  result = toTuple(buildBstFromPostorder([1, 2, 3]));
  expected = "(3, (2, (1, None, None), None), None)";
  check(4, result === expected, `left-skewed chain | Got: ${result}`);

  result = toTuple(buildBstFromPostorder([3, 2, 1]));
  expected = "(1, None, (2, None, (3, None, None)))";
  check(5, result === expected, `right-skewed chain | Got: ${result}`);

  // Round trip against independently built trees: insert a random permutation, take its postorder, rebuild,
  // and compare structure.
  const rng = mulberry32(11);
  const mismatches: string[] = [];
  for (let round = 0; round < 300; round++) {
    const pool: number[] = [];
    for (let i = 0; i < 100; i++) {
      pool.push(i);
    }
    shuffle(pool, rng);
    const count = 1 + nextInt(rng, 12);
    const keys = pool.slice(0, count);
    let original: Node | null = null;
    for (const key of keys) {
      original = insert(original, key);
    }
    const post = postorderOf(original);
    const rebuilt = buildBstFromPostorder(post);
    if (toTuple(rebuilt) !== toTuple(original)) {
      mismatches.push(fmtList(keys));
    }
  }
  check(6, mismatches.length === 0,
    `300 seeded random BSTs round-trip with identical structure | Mismatches: [${mismatches.slice(0, 2).join(", ")}]`);

  const bads = [[3, 1, 2], [1, 1]];
  const names = ["not a BST postorder", "duplicate key"];
  for (let i = 0; i < bads.length; i++) {
    check(7 + i, throwsIllegalArgument(bads[i]),
      `${names[i]} ${fmtList(bads[i])} raises IllegalArgumentException`);
  }

  const sequence = [2, 4, 3, 8, 7, 5];
  const ok = sameList(postorderOf(buildBstFromPostorder(sequence)), [2, 4, 3, 8, 7, 5]);
  check(9, ok, "the rebuilt tree's postorder is the input");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
