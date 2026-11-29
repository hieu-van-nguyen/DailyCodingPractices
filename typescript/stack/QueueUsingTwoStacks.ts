/*
 * This problem was asked by Apple.
 *
 * Implement a queue using two stacks. Recall that a queue is a FIFO
 * (first-in, first-out) data structure with the following methods:
 * enqueue, which inserts an element into the queue, and dequeue, which
 * removes it.
 */

export {};

/**
 * `inStack` receives every enqueue in LIFO order. `outStack` serves dequeues in FIFO order; it is
 * refilled by reversing `inStack` onto it only when it runs dry. Each element is moved from inStack to
 * outStack at most once, so the amortized cost per operation is O(1) even though a single dequeue can
 * occasionally be O(n). Like the Python original, `dequeue()` returns null on an empty queue.
 *
 * Time Complexity: O(1) amortized per enqueue/dequeue
 * Space Complexity: O(n)
 */
class QueueUsingTwoStacks<T> {
  private readonly inStack: T[] = [];
  private readonly outStack: T[] = [];

  enqueue(value: T): void {
    this.inStack.push(value);
  }

  dequeue(): T | null {
    if (this.outStack.length === 0) {
      while (this.inStack.length > 0) {
        this.outStack.push(this.inStack.pop() as T);
      }
    }
    if (this.outStack.length === 0) {
      return null;
    }
    return this.outStack.pop() as T;
  }
}

// --- Test Suite ---

// Arrays.toString style: [a, b]
function fmt(items: unknown[]): string {
  return "[" + items.map((x) => String(x)).join(", ") + "]";
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const q = new QueueUsingTwoStacks<number>();

  // Interleaved enqueue/dequeue -- this is the shape that catches a broken "only refill when fully empty"
  // implementation, since outStack still holds items when 3 is enqueued.
  q.enqueue(1);
  q.enqueue(2);
  const result1 = q.dequeue();
  check(1, result1 === 1, `dequeue() after enqueue(1),enqueue(2) | Expected: 1, Got: ${result1}`);

  q.enqueue(3);
  const result2 = q.dequeue();
  const result3 = q.dequeue();
  check(2, result2 === 2, `dequeue() | Expected: 2, Got: ${result2}`);
  check(3, result3 === 3, `dequeue() | Expected: 3, Got: ${result3}`);

  // Queue is now empty.
  const result4 = q.dequeue();
  check(4, result4 === null, `dequeue() on empty queue | Expected: null, Got: ${result4}`);

  // Basic FIFO ordering over a longer run.
  const q2 = new QueueUsingTwoStacks<number>();
  for (const v of [10, 20, 30, 40]) {
    q2.enqueue(v);
  }
  const results: (number | null)[] = [];
  for (let i = 0; i < 4; i++) {
    results.push(q2.dequeue());
  }
  const expected = [10, 20, 30, 40];
  check(
    5,
    results.length === expected.length && results.every((v, i) => v === expected[i]),
    `FIFO order | Expected: [10, 20, 30, 40], Got: ${fmt(results)}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
