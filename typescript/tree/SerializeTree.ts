/*
 * This problem was asked by Google.
 *
 * Given the root to a binary tree, implement serialize(root), which
 * serializes the tree into a string, and deserialize(s), which deserializes
 * the string back into the tree.
 *
 * For example, given the following Node class (TypeScript version)
 *
 * class Node {
 *     readonly val: string;
 *     left: Node | null;
 *     right: Node | null;
 *
 *     constructor(val: unknown, left: Node | null, right: Node | null) { ... }
 * }
 *
 * The following test should pass:
 *
 * const node = new Node("root", new Node("left", new Node("left.left"), null), new Node("right"));
 * console.assert(deserialize(serialize(node))?.left?.left?.val === "left.left");
 */

export {};

class Node {
  /** Always the string form of the value passed in (like the Python Node, which stores str(val)). */
  readonly val: string;
  left: Node | null;
  right: Node | null;

  constructor(val: unknown, left: Node | null = null, right: Node | null = null) {
    this.val = String(val);
    this.left = left;
    this.right = right;
  }
}

/**
 * Encodes a tree to a single comma-separated string using a level-order (BFS) traversal, writing the literal
 * "None" for every missing child. The empty tree is "None". Values must not contain commas and must not be
 * the literal "None" (below the root), or they would be indistinguishable from the delimiter / the marker.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function serialize(root: Node | null): string {
  if (root === null) {
    return "None";
  }

  const nodes: string[] = [];
  const pending: (Node | null)[] = [root];   // indexed array with a head pointer is the queue
  let head = 0;
  while (head < pending.length) {
    const node = pending[head++];
    if (node === null) {
      nodes.push("None");
      continue;
    }
    nodes.push(node.val);
    pending.push(node.left);
    pending.push(node.right);
  }
  return nodes.join(",");
}

/**
 * Decodes a string produced by serialize back into a binary tree. The first value is the root; then
 * nodes are processed in the same level-order, each consuming the next two values as its left and right child
 * ("None" meaning no child; running out of values also means no child). "None" and the empty string give an
 * empty tree (null). Empty fields between commas are ignored.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function deserialize(s: string): Node | null {
  if (s === "None") {
    return null;
  }

  const values: string[] = [];
  for (const v of s.split(",")) {
    if (v.length > 0) {
      values.push(v);
    }
  }
  if (values.length === 0) {
    return null;
  }

  let next = 0;
  const root = new Node(values[next++]);
  const q: Node[] = [root];
  let head = 0;

  while (head < q.length) {
    const node = q[head++];

    const leftVal = next < values.length ? values[next++] : "None";
    if (leftVal !== "None") {
      node.left = new Node(leftVal);
      q.push(node.left);
    } else {
      node.left = null;
    }

    const rightVal = next < values.length ? values[next++] : "None";
    if (rightVal !== "None") {
      node.right = new Node(rightVal);
      q.push(node.right);
    } else {
      node.right = null;
    }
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

/** Iterative structural equality (values and shape). */
function sameTree(a: Node | null, b: Node | null): boolean {
  const stack: [Node | null, Node | null][] = [[a, b]];
  while (stack.length > 0) {
    const [x, y] = stack.pop() as [Node | null, Node | null];
    if (x === null || y === null) {
      if (x !== y) {
        return false;
      }
      continue;
    }
    if (x.val !== y.val) {
      return false;
    }
    stack.push([x.left, y.left]);
    stack.push([x.right, y.right]);
  }
  return true;
}

/** Seeded PRNG (the stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function randomTree(rng: () => number, depth: number): Node | null {
  if (depth === 0 || rng() < 0.25) {
    return null;
  }
  const val = nextInt(rng, 100) - 50;
  const left = randomTree(rng, depth - 1);
  const right = randomTree(rng, depth - 1);
  return new Node(val, left, right);
}

function main(): void {
  // Test case 1: the prompt example.
  const node1 = new Node("root", new Node("left", new Node("left.left"), null), new Node("right"));
  const s1 = serialize(node1);
  const rebuilt1 = deserialize(s1);
  check(1, s1 === "root,left,right,left.left,None,None,None,None,None",
    `Serialized string (BFS order: root, left, right, left.left, then None placeholders): ${s1}`);
  check(2, rebuilt1 !== null && rebuilt1.val === "root" && rebuilt1.left?.val === "left"
      && rebuilt1.right?.val === "right" && rebuilt1.left?.left !== null
      && rebuilt1.left?.left?.val === "left.left",
    "Reconstructed tree matches expected structure (deserialize(serialize(node)).left.left.val is left.left)");

  // Test case 2: simple single node (a non-string value is stored as its string form).
  const rebuilt2 = deserialize(serialize(new Node(1)));
  check(3, rebuilt2 !== null && rebuilt2.val === "1" && rebuilt2.left === null && rebuilt2.right === null,
    "Single node serialization/deserialization works");

  // Test case 3: empty tree.
  const s3 = serialize(null);
  check(4, deserialize(s3) === null && s3 === "None", "Empty tree handled correctly");

  // Extras.
  check(5, deserialize("") === null && deserialize(",,") === null, "empty / delimiter-only strings give an empty tree");

  const rng = mulberry32(21);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    const tree = randomTree(rng, 6);
    if (!sameTree(tree, deserialize(serialize(tree)))) {
      bad++;
    }
  }
  check(6, bad === 0, `500 seeded random trees survive a serialize/deserialize round trip | Bad: ${bad}`);

  let chain: Node | null = null;
  for (let i = 0; i < 100_000; i++) {
    chain = new Node(i, chain, null);
  }
  check(7, sameTree(chain, deserialize(serialize(chain))), "100000-deep chain round trips (iterative)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
