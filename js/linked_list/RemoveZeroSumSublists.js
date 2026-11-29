/*
 * This problem was asked by Amazon.
 *
 * Given a linked list, remove all consecutive nodes that sum to zero. Print
 * out the remaining nodes.
 *
 * For example, suppose you are given the input 3 -> 4 -> -7 -> 5 -> -6 -> 6.
 * In this case, you should first remove 3 -> 4 -> -7, then -6 -> 6, leaving
 * only 5
 */

"use strict";

/**
 * Singly linked list node. Java used long values; every value and running sum here stays far below 2^53, so
 * plain Numbers are exact.
 */
class ListNode {
  constructor(val, next = null) {
    this.val = val;
    this.next = next;
  }
}

function fromList(values) {
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], head);
  }
  return head;
}

function toList(head) {
  const values = [];
  while (head !== null) {
    values.push(head.val);
    head = head.next;
  }
  return values;
}

/**
 * Prefix sums. If two positions of the list have the same running sum, the nodes between them add up to
 * zero and can be dropped. A dummy node in front stands for "sum 0 before the first element".
 * - Pass 1: walk the list and remember, for each running sum, the LAST node at which it occurs (later
 *   occurrences overwrite earlier ones).
 * - Pass 2: walk again; at each node, with running sum s, link it straight to the node AFTER the last node
 *   whose sum was s, which skips everything between.
 *
 * Taking the LAST occurrence removes the longest zero-sum stretch at once, which also swallows stretches that
 * only appear after other removals (3, 4, -7, 5, -6, 6 ends as just 5 in one sweep). Nodes that remain are
 * the original node objects, in their original order.
 *
 * The result contains no run of consecutive nodes that sums to zero. (When several different removal
 * orders are possible, the one chosen here is the leftmost-longest.) Running sums are exact as long as
 * they stay within the safe-integer range (the Java version used long).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function removeZeroSumSublists(head) {
  const dummy = new ListNode(0, head);
  const lastWithSum = new Map();
  let running = 0;
  let node = dummy;
  while (node !== null) {
    running += node.val;
    if (!Number.isSafeInteger(running)) {
      throw new RangeError("running sum exceeds the safe integer range");
    }
    lastWithSum.set(running, node);
    node = node.next;
  }

  running = 0;
  node = dummy;
  while (node !== null) {
    running += node.val;
    node.next = lastWithSum.get(running).next;
    node = node.next;
  }
  return dummy.next;
}

/** Text form of the remaining nodes: 'a -> b -> c', or '(empty)' if nothing is left. */
function remainingText(head) {
  const values = toList(head);
  if (values.length === 0) {
    return "(empty)";
  }
  return values.join(" -> ");
}

/** Prints the remaining nodes as 'a -> b -> c', or '(empty)' if nothing is left. */
function printRemaining(head) {
  console.log(remainingText(head));
}

function hasZeroSumRun(values) {
  for (let i = 0; i < values.length; i++) {
    let sum = 0;
    for (let j = i; j < values.length; j++) {
      sum += values[j];
      if (sum === 0) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Independent oracle: every list that can be reached by repeatedly deleting some consecutive run that sums to
 * zero, until no such run remains. (Different deletion orders can end in different lists.)
 * Returns a Map from the list's string key (values joined by ",") to the list.
 */
function reachableResults(values) {
  const seen = new Set();
  const finals = new Map();
  const stack = [values.slice()];
  while (stack.length > 0) {
    const current = stack.pop();
    const key = current.join(",");
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    let anyMove = false;
    for (let i = 0; i < current.length; i++) {
      let sum = 0;
      for (let j = i; j < current.length; j++) {
        sum += current[j];
        if (sum === 0) {
          anyMove = true;
          stack.push(current.slice(0, i).concat(current.slice(j + 1)));
        }
      }
    }
    if (!anyMove) {
      finals.set(key, current);
    }
  }
  return finals;
}

/** Seeded PRNG (mulberry32) with Java-Random-like helpers. Java's Random(120) stream cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** Java-style List/Arrays toString: [1, 2, 3]. */
function fmt(values) {
  return `[${values.join(", ")}]`;
}

function runTests() {
  const first = toList(removeZeroSumSublists(fromList([3, 4, -7, 5, -6, 6])));
  check(1, arraysEqual(first, [5]), `prompt example | Expected: [5], Got: ${fmt(first)}`);

  const inputs = [
    [], [0], [1], [1, -1], [1, 2, 3], [1, 2, -3, 3, 1], [1, 2, 3, -3, 4], [1, 2, 3, -3, -2], [0, 0, 0],
    [5, -5, 7, -7, 9],
  ];
  const expecteds = [[], [], [1], [], [1, 2, 3], [3, 1], [1, 2, 4], [1], [], [9]];
  let number = 1;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = toList(removeZeroSumSublists(fromList(inputs[i])));
    const ok = arraysEqual(result, expecteds[i]) && reachableResults(inputs[i]).has(result.join(","));
    check(number, ok, `${fmt(inputs[i])} | Expected: ${fmt(expecteds[i])}, Got: ${fmt(result)}`);
  }

  number++;
  const originalLog = console.log;
  let printed = "";
  console.log = (...args) => {
    printed += args.join(" ") + "\n";
  };
  try {
    printRemaining(removeZeroSumSublists(fromList([3, 4, -7, 5, -6, 6, 2])));
    printRemaining(removeZeroSumSublists(fromList([1, -1])));
  } finally {
    console.log = originalLog;
  }
  check(
    number,
    printed === "5 -> 2\n(empty)\n",
    `the remaining nodes are printed with arrows | Got: "${printed.replace(/\n/g, "\\n")}"`,
  );

  number++;
  const head = fromList([1, 2, -3, 4, 5]);
  const nodes = [];
  for (let walker = head; walker !== null; walker = walker.next) {
    nodes.push(walker);
  }
  let kept = removeZeroSumSublists(head);
  const keptNodes = [];
  for (; kept !== null; kept = kept.next) {
    keptNodes.push(kept);
  }
  check(
    number,
    keptNodes.length === 2 && keptNodes[0] === nodes[3] && keptNodes[1] === nodes[4],
    "the surviving nodes are the original node objects, in order",
  );

  number++;
  const rng = new Random(120);
  const bad = [];
  let shrunk = 0;
  for (let round = 0; round < 1500; round++) {
    const values = new Array(rng.nextInt(10)).fill(0);
    for (let i = 0; i < values.length; i++) {
      values[i] = rng.nextInt(7) - 3;
    }
    const result = toList(removeZeroSumSublists(fromList(values)));
    if (result.length < values.length) {
      shrunk++;
    }
    if (hasZeroSumRun(result) || !reachableResults(values).has(result.join(","))) {
      bad.push(values);
    }
  }
  check(
    number,
    bad.length === 0 && shrunk > 300,
    `1500 seeded random lists: no zero-sum run remains, and the result is one a sequence of removals can reach (${shrunk} lists shrank) | Bad: [${bad.slice(0, 2).map(fmt).join(", ")}]`,
  );

  number++;
  const bigValues = new Array(100001).fill(0);
  for (let i = 0; i < 50000; i++) {
    bigValues[i] = 1;
    bigValues[50000 + i] = -1;
  }
  bigValues[100000] = 7;
  check(number, arraysEqual(toList(removeZeroSumSublists(fromList(bigValues))), [7]), "100001 nodes handled without recursion");

  if (failures > 0) process.exitCode = 1;
}

runTests();
