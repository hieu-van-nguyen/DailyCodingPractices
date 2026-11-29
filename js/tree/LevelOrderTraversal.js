/*
 * This problem was asked by Microsoft.
 *
 * Print the nodes in a binary tree level-wise. For example, the following
 * should print 1, 2, 3, 4, 5.
 *
 *   1
 *  / \
 * 2   3
 *    / \
 *   4   5
 */

"use strict";

class Node {
  constructor(val, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/**
 * Breadth-first traversal that processes one whole level per loop iteration, returning a list of levels
 * (each a list of values, left to right). An empty tree gives an empty list. The queue is an array with a
 * head index (no shift()).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(w), where w is the maximum width of the tree
 */
function levelOrder(root) {
  const levels = [];
  if (root === null) {
    return levels;
  }

  const queue = [root];
  let head = 0;
  while (head < queue.length) {
    const level = [];
    for (let remaining = queue.length - head; remaining > 0; remaining--) {
      const node = queue[head++];
      level.push(node.val);
      if (node.left !== null) {
        queue.push(node.left);
      }
      if (node.right !== null) {
        queue.push(node.right);
      }
    }
    levels.push(level);
  }
  return levels;
}

/** Prints the values level by level on one line, separated by ", " (e.g. "1, 2, 3, 4, 5"). */
function printLevelOrder(root) {
  const flat = levelOrder(root).flat().map(String).join(", ");
  process.stdout.write(flat + "\n");
}

// --- Test Suite ---

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => (Array.isArray(v) ? arraysEqual(v, b[i]) : v === b[i]));
}

function fmt(x) {
  return Array.isArray(x) ? `[${x.map(fmt).join(", ")}]` : String(x);
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  //   1
  //  / \
  // 2   3
  //    / \
  //   4   5
  const tree = new Node(1, new Node(2), new Node(3, new Node(4), new Node(5)));

  const result1 = levelOrder(tree);
  check(1, arraysEqual(result1, [[1], [2, 3], [4, 5]]),
    `Levels | Expected: [[1], [2, 3], [4, 5]], Got: ${fmt(result1)}`);

  const flat = [];
  for (const level of result1) {
    flat.push(...level);
  }
  check(2, arraysEqual(flat, [1, 2, 3, 4, 5]), `Flattened order | Expected: [1, 2, 3, 4, 5], Got: ${fmt(flat)}`);

  const result3 = levelOrder(null);
  check(3, result3.length === 0, `Empty tree | Expected: [], Got: ${fmt(result3)}`);

  // Capture stdout while printing (the JS counterpart of System.setOut).
  const originalWrite = process.stdout.write;
  let printed = "";
  try {
    process.stdout.write = (chunk) => {
      printed += String(chunk);
      return true;
    };
    printLevelOrder(tree);
  } finally {
    process.stdout.write = originalWrite;
  }
  check(4, printed === "1, 2, 3, 4, 5\n",
    `Printed output | Expected: '1, 2, 3, 4, 5\\n', Got: '${printed.replace(/\n/g, "\\n")}'`);

  const result5 = levelOrder(new Node(9));
  check(5, arraysEqual(result5, [[9]]), `Single node | Expected: [[9]], Got: ${fmt(result5)}`);

  const chain = new Node(1, new Node(2, new Node(3), null), null);
  const result6 = levelOrder(chain);
  check(6, arraysEqual(result6, [[1], [2], [3]]),
    `Left-skewed chain | Expected: [[1], [2], [3]], Got: ${fmt(result6)}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
