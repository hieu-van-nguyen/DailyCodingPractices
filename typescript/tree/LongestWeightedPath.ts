/*
 * This problem was asked by Uber.
 *
 * Given a tree where each edge has a weight, compute the length of the
 * longest path in the tree.
 *
 * For example, given the following tree:
 *
 *    a
 *   /|\
 *  b c d
 *     / \
 *    e   f
 *   / \
 *  g   h
 *
 * and the weights: a-b: 3, a-c: 5, a-d: 8, d-e: 2, d-f: 4, e-g: 1, e-h: 1,
 * the longest path would be c -> a -> d -> f, with a length of 17.
 *
 * The path does not have to pass through the root, and each node can have
 * any amount of children
 *
 * (Unlike `MaxPathSumTwoNodes.java`, this tree is n-ary and the weights
 * sit on the edges, not the nodes.)
 */

export {};

// Java long -> bigint (weights are 64-bit and addExact overflow is part of the contract).

/** A weighted edge to a child node. */
interface Edge {
  readonly child: Node;
  readonly weight: bigint;
}

/** A (parent, child, weight) triple used by {@link build}. */
interface EdgeSpec {
  readonly parent: string;
  readonly child: string;
  readonly weight: bigint;
}

/** An n-ary tree node; each child hangs off an edge with a weight. */
class Node {
  readonly name: string;
  readonly children: Edge[] = []; // (child node, edge weight) pairs

  constructor(name: string) {
    this.name = name;
  }

  add(child: Node, weight: bigint): Node {
    this.children.push({ child, weight });
    return this;
  }
}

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

/**
 * The longest path in a tree bends at exactly one "top" node, where it joins the two deepest branches hanging
 * below that node. So for each node, compute the longest downward path from it, and consider
 * (largest branch + second-largest branch) as a candidate for the global answer, where a branch's length is its
 * edge weight plus the child's own longest downward path. The best candidate over all nodes is the answer.
 *
 * Edge weights must be non-negative (with negative weights the longest path may be a single node, which this
 * does not model); a negative weight throws an Error. An empty tree (null) or a single
 * node has length 0. Iterative post-order, so deep trees don't overflow the stack. Lengths are kept as 64-bit
 * bigints and summed with addExact, so an overflow throws a RangeError instead of wrapping.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function longestPath(root: Node | null): bigint {
  if (root === null) {
    return 0n;
  }

  const down = new Map<Node, bigint>(); // node -> longest downward path starting at it
  let best = 0n;
  const order: Node[] = [];
  const stack: Node[] = [];
  stack.push(root);
  while (stack.length > 0) {
    const node = stack.pop() as Node;
    order.push(node);
    for (const edge of node.children) {
      if (edge.weight < 0n) {
        throw new Error("edge weights must be non-negative");
      }
      stack.push(edge.child);
    }
  }

  for (let i = order.length - 1; i >= 0; i--) {
    // children are processed before parents
    const node = order[i];
    let largest = 0n;
    let second = 0n;
    for (const edge of node.children) {
      const branch = addExact(edge.weight, down.get(edge.child) as bigint);
      if (branch > largest) {
        second = largest;
        largest = branch;
      } else if (branch > second) {
        second = branch;
      }
    }
    down.set(node, largest);
    const candidate = addExact(largest, second);
    if (candidate > best) {
      best = candidate;
    }
  }
  return best;
}

/** Builds a tree from (parent, child, weight) triples. */
function build(edges: EdgeSpec[], rootName: string): Node {
  const nodes = new Map<string, Node>();
  nodes.set(rootName, new Node(rootName));
  for (const edge of edges) {
    if (!nodes.has(edge.child)) {
      nodes.set(edge.child, new Node(edge.child));
    }
    (nodes.get(edge.parent) as Node).add(nodes.get(edge.child) as Node, edge.weight);
  }
  return nodes.get(rootName) as Node;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function e(parent: string, child: string, weight: number | bigint): EdgeSpec {
  return { parent, child, weight: BigInt(weight) };
}

function main(): void {
  const promptEdges = [
    e("a", "b", 3), e("a", "c", 5), e("a", "d", 8), e("d", "e", 2),
    e("d", "f", 4), e("e", "g", 1), e("e", "h", 1),
  ];
  let result = longestPath(build(promptEdges, "a"));
  check(1, result === 17n, `prompt example (c -> a -> d -> f) | Expected: 17, Got: ${result}`);

  result = longestPath(build([e("a", "b", 6)], "a"));
  check(2, result === 6n, `single edge | Expected: 6, Got: ${result}`);

  check(3, longestPath(new Node("x")) === 0n, "single node | Expected: 0");
  check(4, longestPath(null) === 0n, "empty tree | Expected: 0");

  // The best path bends at a deep node and never touches the root: p and q hang below y with heavy edges,
  // while the root's own branches are tiny.
  const deepEdges = [e("r", "x", 1), e("x", "y", 1), e("y", "p", 10), e("y", "q", 10), e("r", "z", 1)];
  result = longestPath(build(deepEdges, "r"));
  check(5, result === 20n, `path that bends below the root (p-y-q) | Expected: 20, Got: ${result}`);

  // A plain chain: the whole chain is the path.
  const chain = [e("a", "b", 2), e("b", "c", 3), e("c", "d", 4)];
  result = longestPath(build(chain, "a"));
  check(6, result === 9n, `chain | Expected: 9, Got: ${result}`);

  // A star: the two heaviest spokes win.
  const star = [e("hub", "s1", 4), e("hub", "s2", 9), e("hub", "s3", 7), e("hub", "s4", 1)];
  result = longestPath(build(star, "hub"));
  check(7, result === 16n, `star graph: two heaviest spokes | Expected: 16, Got: ${result}`);

  try {
    longestPath(build([e("a", "b", -1)], "a"));
    check(8, false, "negative weight | Expected: IllegalArgumentException, Got: no exception");
  } catch (ex: unknown) {
    check(8, ex instanceof Error, "negative weight raises IllegalArgumentException");
  }

  // Deep tree (10,000-node chain) must not overflow the stack.
  const longChain: EdgeSpec[] = [];
  for (let i = 0; i < 10000; i++) {
    longChain.push(e(String(i), String(i + 1), 1));
  }
  result = longestPath(build(longChain, "0"));
  check(9, result === 10000n, `10,000-edge chain works without recursion | Expected: 10000, Got: ${result}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
