/*
 * This problem was asked by Palantir.
 *
 * Typically, an implementation of in-order traversal of a binary tree has
 * O(h) space complexity, where h is the height of the tree. Write a program
 * to compute the in-order traversal of a binary tree using O(1) space
 */

export {};

/** Binary tree node; the pointers are mutable because the Morris traversal threads them temporarily. */
class Node<T> {
  readonly val: T;
  left: Node<T> | null;
  right: Node<T> | null;

  constructor(val: T, left: Node<T> | null = null, right: Node<T> | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * Morris traversal. Instead of a stack, temporarily thread the tree: for a node with a left subtree, find the
 * rightmost node of that subtree (its in-order predecessor) and point its empty right pointer back at the node.
 * Reaching the node a second time through that thread shows the left subtree is finished, so visit the node,
 * remove the thread, and move right. A node without a left child is visited immediately.
 *
 * Every thread is removed again before the traversal ends, so the tree is returned exactly as it was (this
 * is why the function collects a list instead of being an iterator: abandoning an iterator half way would leave
 * threads in the tree).
 *
 * Time Complexity: O(n) (each edge is walked at most about twice)
 * Space Complexity: O(1) extra, apart from the output list
 */
function inorderConstantSpace<T>(root: Node<T> | null): T[] {
  const values: T[] = [];
  let node: Node<T> | null = root;
  while (node !== null) {
    if (node.left === null) {
      values.push(node.val);
      node = node.right;
      continue;
    }

    let predecessor: Node<T> = node.left;
    while (predecessor.right !== null && predecessor.right !== node) {
      predecessor = predecessor.right;
    }

    if (predecessor.right === null) {
      predecessor.right = node; // create the thread, then go left
      node = node.left;
    } else {
      predecessor.right = null; // left side done: remove the thread
      values.push(node.val);
      node = node.right;
    }
  }
  return values;
}

/** Independent oracle: the ordinary O(h)-space recursion. */
function inorderRecursive<T>(node: Node<T> | null): T[] {
  const values: T[] = [];
  collect(node, values);
  return values;
}

function collect<T>(node: Node<T> | null, out: T[]): void {
  if (node === null) {
    return;
  }
  collect(node.left, out);
  out.push(node.val);
  collect(node.right, out);
}

type Snapshot = Map<Node<unknown>, [Node<unknown> | null, Node<unknown> | null]>;

/** Every node's identity with the identities of its children, to prove the tree is unchanged. */
function snapshot(root: Node<unknown> | null): Snapshot {
  const state: Snapshot = new Map(); // keyed by object, i.e. reference identity
  const stack: Node<unknown>[] = [];
  if (root !== null) {
    stack.push(root);
  }
  while (stack.length > 0) {
    const node = stack.pop() as Node<unknown>;
    state.set(node, [node.left, node.right]);
    if (node.left !== null) {
      stack.push(node.left);
    }
    if (node.right !== null) {
      stack.push(node.right);
    }
  }
  return state;
}

/** True if both snapshots hold the same nodes with the same child identities. */
function sameSnapshot(a: Snapshot, b: Snapshot): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const [key, value] of a) {
    const other = b.get(key);
    if (other === undefined || other[0] !== value[0] || other[1] !== value[1]) {
      return false;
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

/** Java-style List.toString(): [1, 2, 3]. */
function fmt(values: unknown[]): string {
  return `[${values.join(", ")}]`;
}

function sameList<T>(a: T[], b: T[]): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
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

let nextLabel = 0;

function randomTree(rng: () => number, depth: number): Node<number> | null {
  if (depth === 0 || rng() < 0.25) {
    return null;
  }
  const label = nextLabel++;
  const left = randomTree(rng, depth - 1);
  const right = randomTree(rng, depth - 1);
  return new Node(label, left, right);
}

function main(): void {
  //        4
  //       / \
  //      2   6
  //     / \ / \
  //    1  3 5  7
  const tree = new Node(
    4,
    new Node(2, new Node(1), new Node(3)),
    new Node(6, new Node(5), new Node(7)),
  );
  const result = inorderConstantSpace(tree);
  check(1, sameList(result, [1, 2, 3, 4, 5, 6, 7]), `balanced tree | Got: ${fmt(result)}`);

  check(2, inorderConstantSpace<number>(null).length === 0, "empty tree");
  check(3, sameList(inorderConstantSpace(new Node(9)), [9]), "single node");

  const before = snapshot(tree);
  inorderConstantSpace(tree);
  check(4, sameSnapshot(snapshot(tree), before), "the tree's pointers are exactly as before (all threads removed)");

  // Not a BST: in-order is simply left, node, right.
  const odd = new Node("root", new Node("L", null, new Node("LR")), new Node("R", new Node("RL"), null));
  const oddResult = inorderConstantSpace(odd);
  check(
    5,
    sameList(oddResult, ["L", "LR", "root", "RL", "R"]),
    `arbitrary values, not a search tree | Got: ${fmt(oddResult)}`,
  );

  let chain: Node<number> | null = null;
  for (let value = 0; value < 100000; value++) {
    chain = new Node(value, chain, null); // a left-leaning chain 100000 deep
  }
  const chainResult = inorderConstantSpace(chain);
  let ok = chainResult.length === 100000;
  for (let i = 0; ok && i < chainResult.length; i++) {
    ok = chainResult[i] === i;
  }
  check(6, ok, "100000-deep chain, which would overflow a recursive traversal");

  const rng = mulberry32(43);
  let bad = 0;
  for (let round = 0; round < 300; round++) {
    const root = randomTree(rng, 6);
    const state = snapshot(root);
    if (!sameList(inorderConstantSpace(root), inorderRecursive(root)) || !sameSnapshot(snapshot(root), state)) {
      bad++;
    }
  }
  check(7, bad === 0, `300 seeded random trees: same order as the recursion, structure untouched | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
