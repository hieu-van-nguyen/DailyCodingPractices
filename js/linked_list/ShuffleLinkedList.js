/*
 * This problem was asked by Apple.
 *
 * Given a linked list, uniformly shuffle the nodes. What if we want to
 * prioritize space over time?
 */

"use strict";

/** Singly linked list node. */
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
 * Time first: copy the node references into an array, run a Fisher-Yates shuffle (for i from the end, swap
 * with a uniformly random index 0..i), and relink the nodes in the new order. Every one of the n! orders is
 * equally likely. The nodes themselves are reused, not copied.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n) for the array of nodes
 *
 * @param {ListNode|null} head first node of the list
 * @param {{nextInt: function(number): number}} rng source of random ints in [0, bound)
 * @returns {ListNode|null} the new head
 */
function shuffleFast(head, rng) {
  const nodes = [];
  while (head !== null) {
    nodes.push(head);
    head = head.next;
  }
  for (let i = nodes.length - 1; i > 0; i--) {
    const j = rng.nextInt(i + 1);
    const tmp = nodes[i];
    nodes[i] = nodes[j];
    nodes[j] = tmp;
  }
  for (let i = 0; i + 1 < nodes.length; i++) {
    nodes[i].next = nodes[i + 1];
  }
  if (nodes.length > 0) {
    nodes[nodes.length - 1].next = null;
  }
  return nodes.length === 0 ? null : nodes[0];
}

function length(head) {
  let count = 0;
  while (head !== null) {
    count++;
    head = head.next;
  }
  return count;
}

/** Cuts the list after `count` nodes (count at least 1); returns the head of the remainder. */
function split(head, count) {
  for (let i = 0; i < count - 1; i++) {
    head = head.next;
  }
  const rest = head.next;
  head.next = null;
  return rest;
}

/**
 * Interleaves two lists uniformly at random: take the next node from `a` with probability (nodes left
 * in a) / (nodes left in both). Each of the C(lengthA + lengthB, lengthA) ways to interleave is then equally
 * likely.
 */
function randomMerge(a, b, lengthA, lengthB, rng) {
  const dummy = new ListNode(0);
  let tail = dummy;
  while (lengthA > 0 && lengthB > 0) {
    if (rng.nextInt(lengthA + lengthB) < lengthA) {
      tail.next = a;
      a = a.next;
      lengthA--;
    } else {
      tail.next = b;
      b = b.next;
      lengthB--;
    }
    tail = tail.next;
  }
  tail.next = lengthA > 0 ? a : b;
  return dummy.next;
}

function shuffleSized(head, len, rng) {
  if (len < 2) {
    return head;
  }
  const half = Math.floor(len / 2);
  const rest = split(head, half);
  const left = shuffleSized(head, half, rng);
  const right = shuffleSized(rest, len - half, rng);
  return randomMerge(left, right, half, len - half, rng);
}

/**
 * Space first: no array. Shuffle like a merge sort, a "random riffle": split the list in half, shuffle each
 * half recursively, then merge the two halves by choosing the next node from the left half with probability
 * leftRemaining / (leftRemaining + rightRemaining). This is uniform: by induction each half is a uniformly
 * random order of its own nodes, the merge is a uniformly random interleaving, and every final order arises
 * from exactly one (split, orders, interleaving) combination, so all n! orders have equal probability.
 *
 * Only a handful of pointers and the O(log n) recursion stack are used (the nodes are relinked in place),
 * at the price of O(n log n) time.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(log n) for the recursion
 *
 * @param {ListNode|null} head first node of the list
 * @param {{nextInt: function(number): number}} rng source of random ints in [0, bound)
 * @returns {ListNode|null} the new head
 */
function shuffleLowSpace(head, rng) {
  return shuffleSized(head, length(head), rng);
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class SeededRandom {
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
}

function arraysEqual(a, b) {
  if (a === null || b === null) return a === b;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function toStr(a) {
  return a === null ? "null" : `[${a.join(", ")}]`;
}

function setsEqual(a, b) {
  if (a.size !== b.size) return false;
  for (const x of a) {
    if (!b.has(x)) return false;
  }
  return true;
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function factorial(n) {
  let result = 1;
  for (let i = 2; i <= n; i++) {
    result *= i;
  }
  return result;
}

/** Collects every permutation of 0..n-1 as a comma-joined key. */
function permute(current, used, n, out) {
  if (current.length === n) {
    out.add(current.join(","));
    return;
  }
  for (let i = 0; i < n; i++) {
    if (!used[i]) {
      used[i] = true;
      current.push(i);
      permute(current, used, n, out);
      current.pop();
      used[i] = false;
    }
  }
}

function runTests() {
  const names = ["fast", "low-space"];
  const shuffles = [shuffleFast, shuffleLowSpace];

  for (let s = 0; s < 2; s++) {
    const rng = new SeededRandom(144);
    const values = [];
    for (let i = 0; i < 10; i++) {
      values.push(i);
    }
    const head = fromList(values);
    const nodes = new Set();
    for (let walker = head; walker !== null; walker = walker.next) {
      nodes.add(walker);
    }
    const result = shuffles[s](head, rng);
    const shuffledNodes = new Set();
    let last = null;
    let count = 0;
    for (let walker = result; walker !== null; walker = walker.next) {
      shuffledNodes.add(walker);
      last = walker;
      count++;
    }
    const sorted = toList(result).sort((x, y) => x - y);
    const ok = arraysEqual(sorted, values) && count === 10 && setsEqual(shuffledNodes, nodes)
      && last !== null && last.next === null;
    check(s + 1, ok, `${names[s]}: the same ten nodes come back, each exactly once, ending with null | Got: `
      + toStr(toList(result)));
  }

  let number = 2;
  for (let s = 0; s < 2; s++) {
    number++;
    const ok = shuffles[s](null, new SeededRandom(1)) === null
      && arraysEqual(toList(shuffles[s](fromList([7]), new SeededRandom(1))), [7]);
    check(number, ok, `${names[s]}: empty and single-node lists`);
  }

  for (let s = 0; s < 2; s++) {
    for (let n = 3; n <= 5; n++) {
      number++;
      const rng = new SeededRandom(145 + n);
      const base = [];
      for (let i = 0; i < n; i++) {
        base.push(i);
      }
      const fact = factorial(n);
      const trials = 3000 * fact;
      const counts = new Map();
      for (let t = 0; t < trials; t++) {
        const key = toList(shuffles[s](fromList(base), rng)).join(",");
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      const expected = trials / fact;
      let worst = 0;
      for (const c of counts.values()) {
        worst = Math.max(worst, Math.abs(c - expected) / expected);
      }
      const permutations = new Set();
      permute([], new Array(n).fill(false), n, permutations);
      const ok = counts.size === fact && setsEqual(new Set(counts.keys()), permutations) && worst < 0.12;
      check(number, ok, `${names[s]}: n = ${n}, all ${fact} orders occur, each within 12% of `
        + `${Math.trunc(expected)} of ${trials} shuffles (worst deviation ${(worst * 100).toFixed(1)}%)`);
    }
  }

  number++;
  const bigValues = [];
  for (let i = 0; i < 100000; i++) {
    bigValues.push(i);
  }
  const bigResult = shuffleLowSpace(fromList(bigValues), new SeededRandom(1));
  const bigSorted = toList(bigResult).sort((x, y) => x - y);
  let ok = bigSorted.length === bigValues.length;
  for (let i = 0; ok && i < bigValues.length; i++) {
    ok = bigSorted[i] === i;
  }
  check(number, ok, "the low-space shuffle handles 100000 nodes (recursion depth only about 17)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
