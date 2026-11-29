/*
 * This problem was asked by Amazon.
 *
 * Implement a stack API using only a heap. A stack implements the
 * following methods:
 *
 * push(item), which adds an element to the stack
 * pop(), which removes and returns the most recently added element (or
 * throws an error if there is nothing on the stack)
 * Recall that a heap has the following operations:
 *
 * push(item), which adds a new key to the heap
 * pop(), which removes and returns the max value of the heap
 */

export {};

/** Thrown by pop() on an empty heap or stack (Java: NoSuchElementException). */
class NoSuchElementError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NoSuchElementError";
  }
}

/**
 * The only structure the stack may use: push(item) and pop() returning the maximum. It is a binary max-heap
 * written in-file (Java used a PriorityQueue with a reversed comparator). The heap holds plain numeric keys; the
 * keys used here are small sequence numbers, far below 2^53, so `number` is exact.
 */
class MaxHeap {
  private readonly data: number[] = [];

  push(item: number): void {
    this.data.push(item);
    let i = this.data.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if ((this.data[i] as number) <= (this.data[parent] as number)) {
        break;
      }
      this.swap(i, parent);
      i = parent;
    }
  }

  /** Removes and returns the maximum; throws NoSuchElementError when empty. */
  pop(): number {
    if (this.data.length === 0) {
      throw new NoSuchElementError("pop from empty heap");
    }
    const top = this.data[0] as number;
    const last = this.data.pop() as number;
    if (this.data.length > 0) {
      this.data[0] = last;
      let i = 0;
      const n = this.data.length;
      for (;;) {
        const left = 2 * i + 1;
        const right = left + 1;
        let largest = i;
        if (left < n && (this.data[left] as number) > (this.data[largest] as number)) {
          largest = left;
        }
        if (right < n && (this.data[right] as number) > (this.data[largest] as number)) {
          largest = right;
        }
        if (largest === i) {
          break;
        }
        this.swap(i, largest);
        i = largest;
      }
    }
    return top;
  }

  size(): number {
    return this.data.length;
  }

  private swap(a: number, b: number): void {
    const tmp = this.data[a] as number;
    this.data[a] = this.data[b] as number;
    this.data[b] = tmp;
  }
}

/**
 * "Most recently added" must be the maximum, so each pushed element is paired with a strictly increasing
 * sequence number and the heap is ordered by that number: the newest push always has the largest number and
 * therefore pops first. The heap itself only ever holds those sequence numbers (keeping its contract: push a
 * key, pop the max); a map takes each sequence number back to the real value, so the stack can hold
 * arbitrary, even non-comparable (or null) values.
 *
 * pop() on an empty stack throws NoSuchElementError (Python: IndexError).
 *
 * Time Complexity: O(log n) per push/pop
 * Space Complexity: O(n)
 */
class HeapStack<T> {
  private readonly heap = new MaxHeap();
  private readonly values = new Map<number, T>();
  private counter = 0;

  push(item: T): void {
    this.counter++;
    this.values.set(this.counter, item);
    this.heap.push(this.counter);
  }

  pop(): T {
    if (this.heap.size() === 0) {
      throw new NoSuchElementError("pop from empty stack");
    }
    const key = this.heap.pop();
    const value = this.values.get(key) as T;
    this.values.delete(key);
    return value;
  }
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Seeded PRNG in [0, 1) (the stream differs from Java's Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fmt(a: unknown[]): string {
  return `[${a.join(", ")}]`;
}

function arraysEqual<T>(a: T[], b: T[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function throwsNoSuchElement(action: () => unknown): boolean {
  try {
    action();
    return false;
  } catch (e: unknown) {
    return e instanceof NoSuchElementError;
  }
}

function main(): void {
  const s = new HeapStack<string>();
  s.push("a");
  s.push("b");
  s.push("c");
  const got = [s.pop(), s.pop(), s.pop()];
  check(1, arraysEqual(got, ["c", "b", "a"]), `LIFO order | Expected: [c, b, a], Got: ${fmt(got)}`);

  // Interleaved push/pop is the shape that catches an implementation that only works for
  // push-all-then-pop-all.
  const t = new HeapStack<number>();
  t.push(1);
  t.push(2);
  const first = t.pop();
  t.push(3);
  t.push(4);
  const rest: number[] = [];
  for (let i = 0; i < 3; i++) {
    rest.push(t.pop());
  }
  check(2, first === 2 && arraysEqual(rest, [4, 3, 1]),
    `interleaved push/pop | Expected: 2 then [4, 3, 1], Got: ${first} then ${fmt(rest)}`);

  // Values smaller and larger than earlier ones: order is by arrival, not by value (a plain max-heap of the
  // values would get this wrong).
  const u = new HeapStack<number>();
  for (const value of [50, 10, 99, 1]) {
    u.push(value);
  }
  const gotU: number[] = [];
  for (let i = 0; i < 4; i++) {
    gotU.push(u.pop());
  }
  check(3, arraysEqual(gotU, [1, 99, 10, 50]),
    `order follows arrival, not value | Expected: [1, 99, 10, 50], Got: ${fmt(gotU)}`);

  // Duplicates.
  const v = new HeapStack<string>();
  v.push("x");
  v.push("x");
  check(4, v.pop() === "x" && v.pop() === "x", "duplicate values both returned");

  check(5, throwsNoSuchElement(() => new HeapStack<number>().pop()), "pop on empty throws NoSuchElementError");

  // Emptying the stack and reusing it.
  const w = new HeapStack<number>();
  w.push(1);
  w.pop();
  const emptied = throwsNoSuchElement(() => w.pop());
  w.push(7);
  check(6, emptied && w.pop() === 7, "pop after emptying throws, and the stack is reusable after being emptied");

  // Arbitrary (non-numeric, non-comparable) values work, including null.
  const x = new HeapStack<unknown>();
  const map = new Map<string, number>();
  map.set("k", 1);
  x.push(map);
  x.push(null);
  const second = x.pop();
  const popped = x.pop();
  check(7, second === null && popped instanceof Map && JSON.stringify([...popped]) === JSON.stringify([...map]),
    "non-comparable values (map, null)");

  // Larger run against a plain list used as a reference stack.
  const rng = mulberry32(3);
  const heapStack = new HeapStack<number>();
  const reference: number[] = [];
  let ok = true;
  for (let step = 0; step < 500; step++) {
    if (reference.length > 0 && rng() < 0.45) {
      ok = ok && heapStack.pop() === reference.pop();
    } else {
      const value = Math.floor(rng() * 1001);
      heapStack.push(value);
      reference.push(value);
    }
  }
  check(8, ok, "500 seeded random operations agree with a plain list stack");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
