/*
 * This problem was asked by Fitbit.
 *
 * Given a linked list, rearrange the node values such that they appear in
 * alternating low -> high -> low -> high ... form. For example, given
 * 1 -> 2 -> 3 -> 4 -> 5, you should return 1 -> 3 -> 2 -> 5 -> 4
 */

"use strict";

class ListNode {
  constructor(val, next = null) {
    this.val = val;
    this.next = next;
  }
}

/**
 * One pass, swapping values locally. Walk the list with the position i of each node: nodes at even positions
 * must be <= their successor, nodes at odd positions >= their successor. When a pair is the wrong way
 * round, swap the two values. A swap never breaks the pair before it: if position i is odd and was <= its
 * successor but we swap them, the new value at i is the larger one, still >= the node before it (that
 * node, at an even position, was <= the old value, and the new value is larger still). Only the node
 * values move, so the nodes themselves stay linked as they were, and the same list (head) is returned.
 *
 * For 1 -> 2 -> 3 -> 4 -> 5 this gives exactly the prompt's 1 -> 3 -> 2 -> 5 -> 4. Equal values are
 * allowed (non-strict).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function alternateLowHigh(head) {
  let node = head;
  let position = 0;
  while (node !== null && node.next !== null) {
    const outOfOrder = position % 2 === 0 ? node.val > node.next.val : node.val < node.next.val;
    if (outOfOrder) {
      const tmp = node.val;
      node.val = node.next.val;
      node.next.val = tmp;
    }
    node = node.next;
    position++;
  }
  return head;
}

function fromList(...values) {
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

function isAlternating(values) {
  for (let i = 0; i + 1 < values.length; i++) {
    const a = values[i];
    const b = values[i + 1];
    if (i % 2 === 0 ? a > b : a < b) {
      return false;
    }
  }
  return true;
}

function sorted(values) {
  return values.slice().sort((a, b) => a - b);
}

// --- Test Suite ---

// Seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced.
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

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function show(list) {
  return `[${list.join(", ")}]`;
}

function runTests() {
  let head = fromList(1, 2, 3, 4, 5);
  let result = toList(alternateLowHigh(head));
  check(1, arraysEqual(result, [1, 3, 2, 5, 4]), `prompt example | Expected: [1, 3, 2, 5, 4], Got: ${show(result)}`);

  head = fromList();
  check(2, alternateLowHigh(head) === null, "empty list");
  check(3, arraysEqual(toList(alternateLowHigh(fromList(7))), [7]), "single node");

  result = toList(alternateLowHigh(fromList(5, 4, 3, 2, 1)));
  check(4, isAlternating(result) && arraysEqual(sorted(result), [1, 2, 3, 4, 5]), `descending input | Got: ${show(result)}`);

  result = toList(alternateLowHigh(fromList(2, 2, 2, 2)));
  check(5, arraysEqual(result, [2, 2, 2, 2]), `equal values are fine | Got: ${show(result)}`);

  head = fromList(3, 1, 2);
  const nodesBefore = [head, head.next, head.next.next];
  const returned = alternateLowHigh(head);
  const nodesAfter = [returned, returned.next, returned.next.next];
  const ok = returned === head && nodesBefore[0] === nodesAfter[0] && nodesBefore[1] === nodesAfter[1]
    && nodesBefore[2] === nodesAfter[2] && isAlternating(toList(returned));
  check(6, ok, `only values move: same head and same node objects in the same order | Got: ${show(toList(returned))}`);

  const rng = new Random(75);
  const bad = [];
  for (let round = 0; round < 500; round++) {
    const values = new Array(rng.nextInt(13));
    for (let i = 0; i < values.length; i++) {
      values[i] = rng.nextInt(10);
    }
    const original = toList(fromList(...values));
    const out = toList(alternateLowHigh(fromList(...values)));
    if (!isAlternating(out) || !arraysEqual(sorted(out), sorted(original))) {
      bad.push(original);
    }
  }
  check(7, bad.length === 0, "500 seeded random lists end low-high-low-high with the same values | Bad: "
    + `[${bad.slice(0, 2).map(show).join(", ")}]`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
