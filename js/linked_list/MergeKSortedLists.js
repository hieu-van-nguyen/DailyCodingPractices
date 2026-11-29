/*
 * This problem was asked by Google.
 *
 * Given k sorted singly linked lists, write a function to merge all the
 * lists into one sorted singly linked list.
 */

"use strict";

class ListNode {
  constructor(val, next = null) {
    this.val = val;
    this.next = next;
  }
}

/** Small binary min-heap taking a comparator (stands in for java.util.PriorityQueue). */
class PriorityQueue {
  constructor(compare) {
    this.compare = compare;
    this.items = [];
  }

  get size() {
    return this.items.length;
  }

  isEmpty() {
    return this.items.length === 0;
  }

  add(item) {
    const items = this.items;
    items.push(item);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.compare(items[i], items[parent]) >= 0) break;
      [items[i], items[parent]] = [items[parent], items[i]];
      i = parent;
    }
  }

  poll() {
    const items = this.items;
    if (items.length === 0) return null;
    const top = items[0];
    const last = items.pop();
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let smallest = i;
        if (l < items.length && this.compare(items[l], items[smallest]) < 0) smallest = l;
        if (r < items.length && this.compare(items[r], items[smallest]) < 0) smallest = r;
        if (smallest === i) break;
        [items[i], items[smallest]] = [items[smallest], items[i]];
        i = smallest;
      }
    }
    return top;
  }
}

/**
 * Push the head of every list into a min-heap keyed by value, always popping the smallest and pushing its
 * successor (if any) back in. Heap entries are (value, counter, node) triples -- the counter is a tiebreaker
 * so that equal values are ordered deterministically (first pushed, first popped) instead of depending on
 * the heap's arbitrary choice between equal keys; ListNode itself has no ordering. Existing nodes are
 * relinked, not copied.
 *
 * Time Complexity: O(N log k), where N is the total number of nodes across all lists and k is the number
 * of lists
 * Space Complexity: O(k) for the heap
 */
function mergeKLists(lists) {
  // Heap entry: { value, counter, node }.
  const heap = new PriorityQueue((x, y) => (x.value !== y.value ? x.value - y.value : x.counter - y.counter));
  let counter = 0;
  for (const head of lists) {
    if (head !== null) {
      heap.add({ value: head.val, counter, node: head });
      counter++;
    }
  }

  const dummy = new ListNode(0);
  let tail = dummy;

  while (!heap.isEmpty()) {
    const entry = heap.poll();
    const node = entry.node;
    tail.next = node;
    tail = node;
    if (node.next !== null) {
      heap.add({ value: node.next.val, counter, node: node.next });
      counter++;
    }
  }

  return dummy.next;
}

function toList(head) {
  const values = [];
  while (head !== null) {
    values.push(head.val);
    head = head.next;
  }
  return values;
}

function fromList(...values) {
  const dummy = new ListNode(0);
  let tail = dummy;
  for (const v of values) {
    tail.next = new ListNode(v);
    tail = tail.next;
  }
  return dummy.next;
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

/** Java-style List.toString: [1, 2, 3]. */
function fmt(values) {
  return `[${values.join(", ")}]`;
}

/** Java-style Arrays.deepToString for an array of arrays. */
function deepFmt(arrays) {
  return `[${arrays.map(fmt).join(", ")}]`;
}

function runTests() {
  const listsValues = [
    [[1, 4, 5], [1, 3, 4], [2, 6]],
    [],
    [[]],
    [[1, 2, 3]],
    // Duplicate values spanning multiple lists -- the shape that needs the (value, counter, node)
    // tiebreaker in the heap entries.
    [[5, 5, 5], [5, 5], [5]],
  ];
  const expecteds = [[1, 1, 2, 3, 4, 4, 5, 6], [], [], [1, 2, 3], [5, 5, 5, 5, 5, 5]];

  for (let i = 0; i < listsValues.length; i++) {
    const lists = listsValues[i].map((vals) => fromList(...vals));
    const result = toList(mergeKLists(lists));
    const expected = toList(fromList(...expecteds[i]));
    check(
      i + 1,
      arraysEqual(result, expected),
      `lists=${deepFmt(listsValues[i])} | Expected: ${fmt(expected)}, Got: ${fmt(result)}`,
    );
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
