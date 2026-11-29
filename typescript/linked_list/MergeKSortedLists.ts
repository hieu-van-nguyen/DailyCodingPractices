/*
 * This problem was asked by Google.
 *
 * Given k sorted singly linked lists, write a function to merge all the
 * lists into one sorted singly linked list.
 */

export {};

class ListNode {
  val: number;
  next: ListNode | null;

  constructor(val: number, next: ListNode | null = null) {
    this.val = val;
    this.next = next;
  }
}

/** Heap entry: (value, counter, node). The counter breaks ties between equal values deterministically. */
interface Entry {
  value: number;
  counter: number;
  node: ListNode;
}

/** Minimal binary min-heap with a comparator (stands in for java.util.PriorityQueue). */
class MinHeap<T> {
  private readonly items: T[] = [];
  private readonly compare: (a: T, b: T) => number;

  constructor(compare: (a: T, b: T) => number) {
    this.compare = compare;
  }

  get size(): number {
    return this.items.length;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  add(item: T): void {
    const items = this.items;
    items.push(item);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.compare(items[i], items[parent]) >= 0) {
        break;
      }
      [items[i], items[parent]] = [items[parent], items[i]];
      i = parent;
    }
  }

  poll(): T | undefined {
    const items = this.items;
    if (items.length === 0) {
      return undefined;
    }
    const top = items[0];
    const last = items.pop() as T;
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const left = 2 * i + 1;
        const right = left + 1;
        let smallest = i;
        if (left < items.length && this.compare(items[left], items[smallest]) < 0) {
          smallest = left;
        }
        if (right < items.length && this.compare(items[right], items[smallest]) < 0) {
          smallest = right;
        }
        if (smallest === i) {
          break;
        }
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
function mergeKLists(lists: (ListNode | null)[]): ListNode | null {
  const heap = new MinHeap<Entry>((x, y) => {
    const byValue = x.value - y.value;
    return byValue !== 0 ? byValue : x.counter - y.counter;
  });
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
    const entry = heap.poll() as Entry;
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

function toList(head: ListNode | null): number[] {
  const values: number[] = [];
  while (head !== null) {
    values.push(head.val);
    head = head.next;
  }
  return values;
}

function fromList(...values: number[]): ListNode | null {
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

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java List toString style: [1, 2]. */
function fmt(values: number[]): string {
  return `[${values.join(", ")}]`;
}

/** Java Arrays.deepToString style for int[][]. */
function fmtDeep(values: number[][]): string {
  return `[${values.map(fmt).join(", ")}]`;
}

function sameArray(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function main(): void {
  const listsValues: number[][][] = [
    [[1, 4, 5], [1, 3, 4], [2, 6]],
    [],
    [[]],
    [[1, 2, 3]],
    // Duplicate values spanning multiple lists -- the shape that needs the (value, counter, node)
    // tiebreaker in the heap entries.
    [[5, 5, 5], [5, 5], [5]],
  ];
  const expecteds: number[][] = [
    [1, 1, 2, 3, 4, 4, 5, 6],
    [],
    [],
    [1, 2, 3],
    [5, 5, 5, 5, 5, 5],
  ];

  for (let i = 0; i < listsValues.length; i++) {
    const lists: (ListNode | null)[] = listsValues[i].map((values) => fromList(...values));
    const result = toList(mergeKLists(lists));
    const expected = toList(fromList(...expecteds[i]));
    check(i + 1, sameArray(result, expected), `lists=${fmtDeep(listsValues[i])} | Expected: ${fmt(expected)}, Got: ${
      fmt(result)}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
