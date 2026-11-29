/*
 * This problem was asked by Google.
 *
 * Given a stack of N elements, interleave the first half of the stack with the second half reversed using only one other queue. This should be done in-place.
 *
 * Recall that you can only push or pop from a stack, and enqueue or dequeue from a queue.
 *
 * For example, if the stack is [1, 2, 3, 4, 5], it should become [1, 5, 2, 4, 3]. If the stack is [1, 2, 3, 4], it should become [1, 4, 2, 3].
 *
 * Hint: Try working backwards from the end state.
 */

export {};

/** The only operations the algorithm may use on the stack: push, pop and size. */
interface Stack<T> {
  push(item: T): void;
  pop(): T;
  size(): number;
}

/**
 * Interleaves the stack in place. Stacks are written bottom to top, so [1, 2, 3, 4, 5] has 5 on top. The only
 * operations used are push, pop and size on the stack, plus enqueue and dequeue on one helper queue. Working
 * backwards from the end state [1, 5, 2, 4, 3] (bottom to top), the pushes must happen in the order
 * s0, s(n-1), s1, s(n-2), ... : alternately the ORIGINAL BOTTOM and the ORIGINAL TOP of what is left.
 * 1. Pop everything into the queue. The queue now reads, front to back, from the old top to the old bottom:
 *    s(n-1), ..., s1, s0.
 * 2. Repeat until the queue is empty: the back of the queue is the next element still at the bottom end, so
 *    rotate the queue (dequeue the front, enqueue it again) size - 1 times to bring it to the front, dequeue it
 *    and push it; the front is then the next element of the old top end: dequeue it and push it (if any is
 *    left).
 *
 * For [1, 2, 3, 4, 5]: queue 5 4 3 2 1; push 1, then 5; queue 4 3 2: push 2, then 4; queue 3: push 3. The
 * stack reads 1 5 2 4 3. Reaching the back of a queue costs a rotation, so the whole thing is O(n^2) queue
 * operations, with no memory besides the one queue.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n) for the queue (the stack itself is reused)
 */
function interleaveStack<T>(stack: Stack<T>): void {
  // The helper queue: enqueue = push at the tail, dequeue = read at the head index (no shift()).
  // Rotation re-enqueues the front element, so the backing array grows; it is compacted per outer round.
  let queue: T[] = [];
  let head = 0;
  const enqueue = (item: T): void => {
    queue.push(item);
  };
  const dequeue = (): T => queue[head++];
  const queueSize = (): number => queue.length - head;

  while (stack.size() > 0) {
    enqueue(stack.pop());
  }
  while (queueSize() > 0) {
    for (let i = queueSize() - 1; i > 0; i--) { // bring the back element to the front
      enqueue(dequeue());
    }
    stack.push(dequeue());
    if (queueSize() > 0) {
      stack.push(dequeue());
    }
    queue = queue.slice(head); // compact so the backing array stays O(n)
    head = 0;
  }
}

/** Convenience overload for an array used as a stack (top = last element: push/pop work at the end). */
function interleaveStackArray<T>(stack: T[]): void {
  interleaveStack<T>({
    push: (item: T): void => {
      stack.push(item);
    },
    pop: (): T => stack.pop() as T,
    size: (): number => stack.length,
  });
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java List.toString style: [a, b]. */
function fmt(items: unknown[]): string {
  return "[" + items.map((x) => (Array.isArray(x) ? fmt(x) : String(x))).join(", ") + "]";
}

function same<T>(a: T[], b: T[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** Seeded PRNG (the stream differs from Java's Random). */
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

/** Builds a stack from bottom-to-top items (the last item ends up on top). */
function stackOf<T>(...bottomToTopItems: T[]): T[] {
  return [...bottomToTopItems];
}

/** The stack's contents read bottom to top (a copy). */
function bottomToTop<T>(stack: T[]): T[] {
  return [...stack];
}

/** A stack that offers only push, pop and size (nothing else can even be called on it). */
class StackOnly<T> implements Stack<T> {
  private readonly items: T[] = [];

  push(item: T): void {
    this.items.push(item);
  }

  pop(): T {
    return this.items.pop() as T;
  }

  size(): number {
    return this.items.length;
  }
}

function main(): void {
  let stack = stackOf(1, 2, 3, 4, 5);
  interleaveStackArray(stack);
  check(1, same(bottomToTop(stack), [1, 5, 2, 4, 3]), `prompt example, odd length | Expected: [1, 5, 2, 4, 3], Got: ${fmt(bottomToTop(stack))}`);

  stack = stackOf(1, 2, 3, 4);
  interleaveStackArray(stack);
  check(2, same(bottomToTop(stack), [1, 4, 2, 3]), `prompt example, even length | Expected: [1, 4, 2, 3], Got: ${fmt(bottomToTop(stack))}`);

  const inputs: string[][] = [[], ["7"], ["1", "2"], ["1", "2", "3"], ["1", "2", "3", "4", "5", "6"], ["a", "b", "c", "d", "e", "f", "g"]];
  const expecteds: string[][] = [[], ["7"], ["1", "2"], ["1", "3", "2"], ["1", "6", "2", "5", "3", "4"], ["a", "g", "b", "f", "c", "e", "d"]];
  let number = 2;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const strings: string[] = [];
    for (const item of inputs[i]) {
      strings.push(item);
    }
    interleaveStackArray(strings);
    check(number, same(bottomToTop(strings), expecteds[i]), `${fmt(inputs[i])} | Expected: ${fmt(expecteds[i])}, Got: ${fmt(bottomToTop(strings))}`);
  }

  number++;
  const restricted = new StackOnly<number>();
  for (let value = 1; value <= 5; value++) {
    restricted.push(value);
  }
  interleaveStack(restricted);
  const popped: number[] = [];
  while (restricted.size() > 0) {
    popped.push(restricted.pop());
  }
  check(number, same(popped, [3, 4, 2, 5, 1]), `the algorithm runs on a stack that only offers push, pop and size (nothing else is available) | Popped: ${fmt(popped)}`);

  number++;
  const rng = mulberry32(573);
  const bad: number[][] = [];
  for (let round = 0; round < 500; round++) {
    const n = nextInt(rng, 26);
    const items: number[] = [];
    for (let i = 0; i < n; i++) {
      items.push(nextInt(rng, 100));
    }
    const expected: number[] = [];
    for (let i = 0; i < n; i++) {
      expected.push(i % 2 === 0 ? items[Math.trunc(i / 2)] : items[n - 1 - Math.trunc(i / 2)]);
    }
    const s: number[] = [];
    for (const item of items) {
      s.push(item);
    }
    interleaveStackArray(s);
    if (!same(bottomToTop(s), expected)) {
      bad.push(items);
    }
  }
  check(number, bad.length === 0, `500 seeded random stacks match the formula s0, s(n-1), s1, s(n-2), ... | Bad: ${fmt(bad.slice(0, 1))}`);

  number++;
  const big: number[] = [];
  for (let i = 0; i < 300; i++) {
    big.push(i);
  }
  const alias = big;
  interleaveStackArray(big);
  const sorted = [...bottomToTop(big)].sort((a, b) => a - b);
  const everyOnce: number[] = [];
  for (let i = 0; i < 300; i++) {
    everyOnce.push(i);
  }
  check(number, big === alias && same(sorted, everyOnce), "it works in place on the same stack object and keeps every element once");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
