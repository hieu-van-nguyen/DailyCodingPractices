/*
 * This problem was asked by Apple.
 *
 * Given a linked list, uniformly shuffle the nodes. What if we want to
 * prioritize space over time?
 */

export {};

/** Source of uniform random numbers in [0, 1) (stands in for java.util.Random). */
type Rng = () => number;

/** Singly linked list node. */
class ListNode {
  val: number;
  next: ListNode | null;

  constructor(val: number, next: ListNode | null = null) {
    this.val = val;
    this.next = next;
  }
}

function nextInt(rng: Rng, n: number): number {
  return Math.floor(rng() * n);
}

function fromList(values: number[]): ListNode | null {
  let head: ListNode | null = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], head);
  }
  return head;
}

function toList(head: ListNode | null): number[] {
  const values: number[] = [];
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
 */
function shuffleFast(head: ListNode | null, rng: Rng): ListNode | null {
  const nodes: ListNode[] = [];
  while (head !== null) {
    nodes.push(head);
    head = head.next;
  }
  for (let i = nodes.length - 1; i > 0; i--) {
    const j = nextInt(rng, i + 1);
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

function length(head: ListNode | null): number {
  let count = 0;
  while (head !== null) {
    count++;
    head = head.next;
  }
  return count;
}

/** Cuts the list after `count` nodes (count at least 1); returns the head of the remainder. */
function split(head: ListNode, count: number): ListNode | null {
  for (let i = 0; i < count - 1; i++) {
    head = head.next as ListNode;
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
function randomMerge(a: ListNode | null, b: ListNode | null, lengthA: number, lengthB: number, rng: Rng): ListNode | null {
  const dummy = new ListNode(0);
  let tail: ListNode = dummy;
  while (lengthA > 0 && lengthB > 0) {
    if (nextInt(rng, lengthA + lengthB) < lengthA) {
      tail.next = a;
      a = (a as ListNode).next;
      lengthA--;
    } else {
      tail.next = b;
      b = (b as ListNode).next;
      lengthB--;
    }
    tail = tail.next as ListNode;
  }
  tail.next = lengthA > 0 ? a : b;
  return dummy.next;
}

function shuffleSized(head: ListNode | null, len: number, rng: Rng): ListNode | null {
  if (len < 2) {
    return head;
  }
  const half = Math.trunc(len / 2);
  const rest = split(head as ListNode, half);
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
 */
function shuffleLowSpace(head: ListNode | null, rng: Rng): ListNode | null {
  return shuffleSized(head, length(head), rng);
}

// --- Test Suite ---

// Small seeded PRNG (the stream differs from java.util.Random).
function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fmt(values: number[]): string {
  return "[" + values.join(", ") + "]";
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function factorial(n: number): number {
  let result = 1; // at most 5! here, far below 2^53
  for (let i = 2; i <= n; i++) {
    result *= i;
  }
  return result;
}

function permute(current: number[], used: boolean[], n: number, out: Set<string>): void {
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

function main(): void {
  const names: string[] = ["fast", "low-space"];
  const shuffles: Array<(head: ListNode | null, rng: Rng) => ListNode | null> = [shuffleFast, shuffleLowSpace];

  for (let s = 0; s < 2; s++) {
    const rng = mulberry32(144);
    const values: number[] = [];
    for (let i = 0; i < 10; i++) {
      values.push(i);
    }
    const head = fromList(values);
    const nodes = new Set<ListNode>(); // reference identity
    for (let walker = head; walker !== null; walker = walker.next) {
      nodes.add(walker);
    }
    const result = shuffles[s](head, rng);
    const shuffledNodes = new Set<ListNode>();
    let last: ListNode | null = null;
    let count = 0;
    for (let walker = result; walker !== null; walker = walker.next) {
      shuffledNodes.add(walker);
      last = walker;
      count++;
    }
    const sorted = toList(result).sort((x, y) => x - y);
    const sameNodes = shuffledNodes.size === nodes.size && [...shuffledNodes].every((n) => nodes.has(n));
    const ok = sorted.join(",") === values.join(",") && count === 10 && sameNodes && last !== null && last.next === null;
    check(s + 1, ok, `${names[s]}: the same ten nodes come back, each exactly once, ending with null | Got: ${fmt(toList(result))}`);
  }

  let number = 2;
  for (let s = 0; s < 2; s++) {
    number++;
    const ok = shuffles[s](null, mulberry32(1)) === null && fmt(toList(shuffles[s](fromList([7]), mulberry32(1)))) === "[7]";
    check(number, ok, `${names[s]}: empty and single-node lists`);
  }

  for (let s = 0; s < 2; s++) {
    for (let n = 3; n <= 5; n++) {
      number++;
      const rng = mulberry32(145 + n);
      const base: number[] = [];
      for (let i = 0; i < n; i++) {
        base.push(i);
      }
      const fact = factorial(n);
      const trials = 3000 * fact;
      const counts = new Map<string, number>();
      for (let t = 0; t < trials; t++) {
        const key = toList(shuffles[s](fromList(base), rng)).join(",");
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      const expected = trials / fact;
      let worst = 0;
      for (const c of counts.values()) {
        worst = Math.max(worst, Math.abs(c - expected) / expected);
      }
      const permutations = new Set<string>();
      permute([], new Array<boolean>(n).fill(false), n, permutations);
      const sameKeys = counts.size === permutations.size && [...counts.keys()].every((key) => permutations.has(key));
      const ok = counts.size === fact && sameKeys && worst < 0.12;
      check(
        number,
        ok,
        `${names[s]}: n = ${n}, all ${fact} orders occur, each within 12% of ${Math.trunc(expected)} of ${trials} shuffles (worst deviation ${(worst * 100).toFixed(1)}%)`,
      );
    }
  }

  number++;
  const bigValues: number[] = [];
  for (let i = 0; i < 100000; i++) {
    bigValues.push(i);
  }
  const bigResult = shuffleLowSpace(fromList(bigValues), mulberry32(1));
  const bigSorted = toList(bigResult).sort((x, y) => x - y);
  let bigOk = bigSorted.length === bigValues.length;
  for (let i = 0; bigOk && i < bigValues.length; i++) {
    bigOk = bigSorted[i] === i;
  }
  check(number, bigOk, "the low-space shuffle handles 100000 nodes (recursion depth only about 17)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
