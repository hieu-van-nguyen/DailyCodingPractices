/*
 * This problem was asked by Apple.
 *
 * Given the root of a binary tree, find the most frequent subtree sum. The
 * subtree sum of a node is the sum of all values under a node, including
 * the node itself.
 *
 * For example, given the following tree:
 *
 *   5
 *  / \
 * 2  -5
 *
 * Return 2 as it occurs twice: once as the left leaf, and once as the sum
 * of 2 + 5 - 5
 */

export {};

class Node {
  readonly val: number;
  readonly left: Node | null;
  readonly right: Node | null;

  constructor(val: number, left: Node | null = null, right: Node | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

// Subtree sums are Java longs -> bigint (Map keys compare bigints by value).

/**
 * One post-order pass: a node's subtree sum is its value plus its children's subtree sums, so each sum is
 * computed once from already-known child results and tallied in a map (sum -> count). Iterative, so a deeply
 * skewed tree can't overflow the stack. Sums are bigints (no overflow for any tree that fits in memory).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function subtreeSumCounts(root: Node | null): Map<bigint, number> {
  const counts = new Map<bigint, number>();
  if (root === null) {
    return counts;
  }

  const sums = new Map<Node, bigint>(); // node -> its subtree sum (reference identity)
  const stack: Array<[Node, boolean]> = []; // [node, childrenDone]
  stack.push([root, false]);
  while (stack.length > 0) {
    const [node, childrenDone] = stack.pop() as [Node, boolean];
    if (!childrenDone) {
      stack.push([node, true]);
      for (const child of [node.left, node.right]) {
        if (child !== null) {
          stack.push([child, false]);
        }
      }
    } else {
      let total = BigInt(node.val);
      for (const child of [node.left, node.right]) {
        if (child !== null) {
          total += sums.get(child) as bigint;
          sums.delete(child);
        }
      }
      sums.set(node, total);
      counts.set(total, (counts.get(total) ?? 0) + 1);
    }
  }
  return counts;
}

/** All subtree sums tied for the highest frequency, sorted ascending (empty list for an empty tree). */
function mostFrequentSubtreeSums(root: Node | null): bigint[] {
  const counts = subtreeSumCounts(root);
  const best: bigint[] = [];
  if (counts.size === 0) {
    return best;
  }
  let top = 0;
  for (const count of counts.values()) {
    if (count > top) {
      top = count;
    }
  }
  for (const [sum, count] of counts) {
    if (count === top) {
      best.push(sum);
    }
  }
  best.sort((x, y) => (x < y ? -1 : x > y ? 1 : 0));
  return best;
}

/**
 * The most frequent subtree sum; if several sums tie, the smallest is returned (use
 * mostFrequentSubtreeSums for all of them). Null for an empty tree.
 */
function mostFrequentSubtreeSum(root: Node | null): bigint | null {
  const best = mostFrequentSubtreeSums(root);
  return best.length === 0 ? null : best[0];
}

/** Independent oracle: for every node, re-walk its whole subtree (O(n^2)). Recursive, so for shallow trees. */
function subtreeSumCountsBruteForce(root: Node | null): Map<bigint, number> {
  const counts = new Map<bigint, number>();
  for (const node of nodesOf(root)) {
    let total = 0n;
    for (const v of valuesUnder(node)) {
      total += BigInt(v);
    }
    counts.set(total, (counts.get(total) ?? 0) + 1);
  }
  return counts;
}

function valuesUnder(node: Node | null): number[] {
  const values: number[] = [];
  if (node === null) {
    return values;
  }
  values.push(node.val);
  values.push(...valuesUnder(node.left));
  values.push(...valuesUnder(node.right));
  return values;
}

function nodesOf(node: Node | null): Node[] {
  const nodes: Node[] = [];
  if (node === null) {
    return nodes;
  }
  nodes.push(node);
  nodes.push(...nodesOf(node.left));
  nodes.push(...nodesOf(node.right));
  return nodes;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function countsEqual(x: Map<bigint, number>, y: Map<bigint, number>): boolean {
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

function fmtCounts(counts: Map<bigint, number>): string {
  return "{" + [...counts].map(([k, v]) => `${k}=${v}`).join(", ") + "}";
}

function fmtList(list: bigint[]): string {
  return "[" + list.join(", ") + "]";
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

function randomTree(rng: () => number, depth: number): Node | null {
  if (depth === 0 || rng() < 0.25) {
    return null;
  }
  const val = nextInt(rng, 7) - 3;
  const left = randomTree(rng, depth - 1);
  const right = randomTree(rng, depth - 1);
  return new Node(val, left, right);
}

function main(): void {
  const INT_MAX = 2147483647;
  let tree: Node | null = new Node(5, new Node(2), new Node(-5));
  let result = mostFrequentSubtreeSum(tree);
  check(1, result !== null && result === 2n, `prompt example | Expected: 2, Got: ${result}`);

  let counts = subtreeSumCounts(tree);
  const expectedCounts = new Map<bigint, number>();
  expectedCounts.set(2n, 2);
  expectedCounts.set(-5n, 1);
  check(2, countsEqual(counts, expectedCounts), `tally is {2: 2, -5: 1} | Got: ${fmtCounts(counts)}`);

  check(3, mostFrequentSubtreeSum(null) === null && mostFrequentSubtreeSums(null).length === 0, "empty tree");
  const single = mostFrequentSubtreeSum(new Node(9));
  check(4, single !== null && single === 9n, "single node");

  //      1
  //     / \
  //    2   3        sums: 2, 3, 6 each once -> tie, smallest wins
  const tie = new Node(1, new Node(2), new Node(3));
  const tieSingle = mostFrequentSubtreeSum(tie);
  const tieAll = mostFrequentSubtreeSums(tie);
  const ok = tieAll.length === 3 && tieAll[0] === 2n && tieAll[1] === 3n && tieAll[2] === 6n &&
    tieSingle !== null && tieSingle === 2n;
  check(5, ok, `ties: all returned sorted, single call returns the smallest | Got: ${fmtList(tieAll)}`);

  //       3
  //      / \
  //     1   2
  //    /     \
  //   -1      -2     sums: -1, 0, -2, 0, 3 -> 0 twice
  tree = new Node(3, new Node(1, new Node(-1), null), new Node(2, null, new Node(-2)));
  result = mostFrequentSubtreeSum(tree);
  check(6, result !== null && result === 0n, `zero sums from two branches | Expected: 0, Got: ${result}`);

  let chain: Node | null = null;
  for (let i = 0; i < 5000; i++) {
    chain = new Node(1, chain, null);
  }
  counts = subtreeSumCounts(chain);
  check(7, counts.size === 5000 && counts.get(5000n) === 1,
    `5000-deep chain without recursion | distinct sums: ${counts.size}`);

  const rng = mulberry32(19);
  let bad = 0;
  for (let round = 0; round < 300; round++) {
    const root = randomTree(rng, 5);
    if (!countsEqual(subtreeSumCounts(root), subtreeSumCountsBruteForce(root))) {
      bad++;
    }
  }
  check(8, bad === 0, `300 seeded random trees match the O(n^2) oracle | Bad: ${bad}`);

  // Extra: values near the int limits must not overflow the sums.
  const extreme = new Node(INT_MAX, new Node(INT_MAX), new Node(INT_MAX));
  const extremeCounts = subtreeSumCounts(extreme);
  check(9, extremeCounts.get(BigInt(INT_MAX)) === 2 && extremeCounts.get(3n * BigInt(INT_MAX)) === 1,
    `sums beyond the int range are kept exactly | Got: ${fmtCounts(extremeCounts)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
