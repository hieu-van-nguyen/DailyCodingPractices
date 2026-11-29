/*
 * This problem was asked by PayPal.
 *
 * Given a binary tree, determine whether or not it is height-balanced. A
 * height-balanced binary tree can be defined as one in which the heights of
 * the two subtrees of any node never differ by more than one.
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

interface Frame {
  readonly node: Node | null;
  readonly childrenDone: boolean;
}

/**
 * One post-order pass that computes every node's height from its children's heights and checks the balance
 * rule on the way, instead of recomputing heights at every node (which would cost O(n^2) on a long chain).
 * The first node whose subtrees differ in height by more than one ends the search with false. The traversal
 * uses an explicit stack, so a very deep tree cannot overflow the call stack. An empty tree (null) has
 * height 0 and is balanced.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function isBalanced(root: Node | null): boolean {
  const heights = new Map<Node, number>(); // node -> height, filled children-first (keyed by identity)
  const stack: Frame[] = [{ node: root, childrenDone: false }];
  while (stack.length > 0) {
    const frame = stack.pop() as Frame;
    const node = frame.node;
    if (node === null) {
      continue;
    }
    if (!frame.childrenDone) {
      stack.push({ node, childrenDone: true });
      stack.push({ node: node.right, childrenDone: false });
      stack.push({ node: node.left, childrenDone: false });
    } else {
      const left = heightOf(heights, node.left);
      const right = heightOf(heights, node.right);
      if (Math.abs(left - right) > 1) {
        return false;
      }
      heights.set(node, 1 + Math.max(left, right));
    }
  }
  return true;
}

function heightOf(heights: Map<Node, number>, child: Node | null): number {
  return child !== null ? (heights.get(child) as number) : 0;
}

/** Independent oracle: the textbook recursion that recomputes heights at every node. */
function isBalancedNaive(node: Node | null): boolean {
  if (node === null) {
    return true;
  }
  return Math.abs(height(node.left) - height(node.right)) <= 1 && isBalancedNaive(node.left) && isBalancedNaive(node.right);
}

function height(n: Node | null): number {
  return n === null ? 0 : 1 + Math.max(height(n.left), height(n.right));
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Small seeded PRNG (the stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomTree(rng: () => number, depth: number): Node | null {
  if (depth === 0 || rng() < 0.2) {
    return null;
  }
  const left = randomTree(rng, depth - 1);
  const right = randomTree(rng, depth - 1);
  return new Node(0, left, right);
}

function main(): void {
  check(1, isBalanced(null), "empty tree | Expected: true");
  check(2, isBalanced(new Node(1)), "single node | Expected: true");
  check(3, isBalanced(new Node(1, new Node(2), null)), "a child on one side only: heights 1 and 0 | Expected: true");
  check(
    4,
    !isBalanced(new Node(1, new Node(2, new Node(3), null), null)),
    "a chain of three: heights 2 and 0 | Expected: false",
  );
  check(
    5,
    isBalanced(new Node(1, new Node(2, new Node(4), new Node(5)), new Node(3, new Node(6), new Node(7)))),
    "perfect tree | Expected: true",
  );

  // The root's two subtrees both have height 3, but the left one is itself unbalanced:
  // node 2 has a chain of height 2 on the left and nothing on the right.
  const unbalancedInside = new Node(
    1,
    new Node(2, new Node(4, new Node(8), null), null),
    new Node(3, new Node(5, new Node(9), null), new Node(6)),
  );
  check(6, !isBalanced(unbalancedInside), "balanced at the root but not deeper down | Expected: false");

  let chain: Node | null = null;
  for (let i = 0; i < 5000; i++) {
    chain = new Node(i, chain, null);
  }
  check(7, !isBalanced(chain), "a 5000-deep chain is handled without recursion | Expected: false");

  const rng = mulberry32(66);
  let bad = 0;
  const outcomes = new Set<boolean>();
  for (let round = 0; round < 400; round++) {
    const tree = randomTree(rng, 5);
    const result = isBalanced(tree);
    outcomes.add(result);
    if (result !== isBalancedNaive(tree)) {
      bad++;
    }
  }
  check(
    8,
    bad === 0 && outcomes.size === 2,
    `400 seeded random trees match the naive recursion (both outcomes occur) | Bad: ${bad}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
