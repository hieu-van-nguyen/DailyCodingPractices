/*
 * This problem was asked by LinkedIn.
 *
 * You are given a binary tree in a peculiar string representation. Each node is
 * written in the form (lr), where l corresponds to the left child and r
 * corresponds to the right child.
 *
 * If either l or r is null, it will be represented as a zero. Otherwise, it will
 * be represented by a new (lr) pair.
 *
 * Here are a few examples:
 *
 * A root node with no children: (00)
 * A root node with two children: ((00)(00))
 * An unbalanced tree with three consecutive left children: ((((00)0)0)0)
 * Given this representation, determine the depth of the tree.
 */

"use strict";

/**
 * Depth is the number of nodes on the longest root-to-leaf path, which in this notation is the deepest
 * nesting of parentheses: "(00)" is 1, "((00)(00))" is 2 and "((((00)0)0)0)" is 4. The lone string "0" is an
 * empty tree with depth 0.
 *
 * One left-to-right pass with an explicit stack (no recursion, so a tree 100000 levels deep is fine). The
 * stack holds, for every node still open, how many of its two children have been completed:
 * - '(' opens a node (its parent must not already have two children);
 * - '0' completes a null child of the open node;
 * - ')' closes the node, which must have exactly two children, and completes it as a child of its parent.
 * The deepest the stack ever gets is the depth. Anything else (null or empty text, wrong characters, a node
 * with fewer or more than two children, unbalanced brackets, text after the root) throws RangeError.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(depth)
 */
function treeDepth(text) {
  if (typeof text !== "string" || text.length === 0) {
    throw new RangeError("expected a non-empty string");
  }
  if (text === "0") {
    return 0;
  }
  const openNodes = []; // children completed so far, per open node
  let size = 0;
  let depth = 0;
  let rootClosed = false;
  for (let position = 0; position < text.length; position++) {
    const ch = text[position];
    if (rootClosed) {
      throw new RangeError("unexpected text after the root at position " + position);
    }
    if (ch === "(") {
      if (size > 0 && openNodes[size - 1] >= 2) {
        throw new RangeError("a node has more than two children at position " + position);
      }
      openNodes[size++] = 0;
      depth = Math.max(depth, size);
    } else if (ch === "0") {
      if (size === 0 || openNodes[size - 1] >= 2) {
        throw new RangeError("misplaced null child at position " + position);
      }
      openNodes[size - 1]++;
    } else if (ch === ")") {
      if (size === 0 || openNodes[size - 1] !== 2) {
        throw new RangeError("a node must have exactly two children at position " + position);
      }
      size--;
      if (size > 0) {
        openNodes[size - 1]++;
      } else {
        rootClosed = true;
      }
    } else {
      throw new RangeError("unexpected character '" + ch + "' at position " + position);
    }
  }
  if (!rootClosed) {
    throw new RangeError("unbalanced parentheses");
  }
  return depth;
}

/** Independent oracle: recursive-descent parser that returns the depth of the subtree it reads. */
function treeDepthRecursive(text) {
  const position = [0];
  const depth = parseChild(text, position);
  if (position[0] !== text.length) {
    throw new RangeError("trailing text");
  }
  return depth;
}

function parseChild(text, position) {
  if (position[0] >= text.length) {
    throw new RangeError("unexpected end");
  }
  if (text[position[0]] === "0") {
    position[0]++;
    return 0;
  }
  if (text[position[0]] !== "(") {
    throw new RangeError("unexpected character");
  }
  position[0]++;
  const left = parseChild(text, position);
  const right = parseChild(text, position);
  if (position[0] >= text.length || text[position[0]] !== ")") {
    throw new RangeError("expected )");
  }
  position[0]++;
  return 1 + Math.max(left, right);
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

function show(list) {
  return "[" + list.join(", ") + "]";
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

/** Tree used by the random tests: null is an empty subtree. */
class T {
  constructor(left, right) {
    this.left = left;
    this.right = right;
  }
}

function randomTree(rng, budget) {
  if (budget === 0 || rng.nextDouble() < 0.25) {
    return null;
  }
  if (rng.nextDouble() < 0.85) {
    const left = randomTree(rng, budget - 1);
    const right = randomTree(rng, budget - 1);
    return new T(left, right);
  }
  return new T(null, null);
}

function write(node) {
  return node === null ? "0" : "(" + write(node.left) + write(node.right) + ")";
}

function trueDepth(node) {
  return node === null ? 0 : 1 + Math.max(trueDepth(node.left), trueDepth(node.right));
}

function depthOrError(text, recursive) {
  try {
    return recursive ? treeDepthRecursive(text) : treeDepth(text);
  } catch (e) {
    if (e instanceof RangeError) {
      return -1;
    }
    throw e;
  }
}

function runTests() {
  const texts = ["(00)", "((00)(00))", "((((00)0)0)0)", "0", "(0(00))", "((00)0)", "(((00)0)(0(00)))",
    "((0(00))((00)0))"];
  const expecteds = [1, 2, 4, 0, 2, 2, 3, 3];
  let number = 0;
  for (let i = 0; i < texts.length; i++) {
    number++;
    const result = treeDepth(texts[i]);
    check(number, result === expecteds[i] && expecteds[i] === treeDepthRecursive(texts[i]),
      texts[i] + " | Expected: " + expecteds[i] + ", Got: " + result);
  }

  const malformed = ["", "(", ")", "(0)", "(000)", "(00", "(00))", "((00)", "(00)(00)", "00", "(0 0)",
    "(a0)", "(0(00)0)", "((00)(00)(00))", ")(", "(()0)", "(00)0", "()"];
  number++;
  const accepted = [];
  for (const text of malformed) {
    if (!throwsError(() => treeDepth(text), RangeError)) {
      accepted.push(text);
    }
  }
  check(number, accepted.length === 0, malformed.length + " malformed strings all throw RangeError | Accepted: "
    + show(accepted));

  // Python also feeds ints and lists; null is the nearest case here.
  number++;
  const nullRejected = throwsError(() => treeDepth(null), RangeError);
  check(number, nullRejected, "null input throws RangeError");

  number++;
  const rng = new Random(161);
  let bad = [];
  const depths = new Set();
  for (let round = 0; round < 1500; round++) {
    const tree = randomTree(rng, rng.nextInt(8));
    const text = write(tree);
    depths.add(trueDepth(tree));
    if (treeDepth(text) !== trueDepth(tree) || treeDepthRecursive(text) !== trueDepth(tree)) {
      bad.push(text);
    }
  }
  const sortedDepths = [...depths].sort((x, y) => x - y);
  check(number, bad.length === 0 && depths.size >= 6,
    "1500 seeded random trees: depth equals the structural depth (depths seen: " + show(sortedDepths) + ") | Bad: "
    + show(bad.slice(0, 2)));

  number++;
  bad = [];
  for (let round = 0; round < 1500; round++) {
    const text = write(randomTree(rng, 1 + rng.nextInt(6)));
    const mutated = text.split("");
    const index = rng.nextInt(mutated.length);
    mutated[index] = "()0"[rng.nextInt(3)];
    const corrupted = mutated.join("");
    if (depthOrError(corrupted, false) !== depthOrError(corrupted, true)) {
      bad.push(corrupted);
    }
  }
  check(number, bad.length === 0, "1500 randomly corrupted strings: the stack parser and the recursive parser agree "
    + "on validity and depth | Bad: " + show(bad.slice(0, 2)));

  number++;
  const n = 100000;
  const deep = "(".repeat(n) + "00)" + "0)".repeat(n - 1);
  const deepResult = treeDepth(deep);
  check(number, deepResult === n, "a left-leaning tree " + n + " levels deep (no recursion limit) | Got: " + deepResult);

  if (failures > 0) process.exitCode = 1;
}

runTests();
