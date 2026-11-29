/*
 * This problem was asked by Microsoft.
 *
 * Implement 3 stacks using a single list:
 *
 * class Stack {
 *     private final List<T> list = new ArrayList<>();
 *
 *     public T pop(int stackNumber);
 *
 *     public void push(T item, int stackNumber);
 * }
 */

/** Thrown when popping from an empty stack (Java's NoSuchElementException). */
class NoSuchElementError extends Error {}

/** Thrown for a stack number outside 0..2 (Java's IllegalArgumentException). */
class IllegalArgumentError extends Error {}

/**
 * Interleaved layout: stack k (0, 1 or 2) stores its i-th element at index 3 * i + k of the single backing
 * list. Each stack's elements are therefore in their own residue class mod 3, so the stacks can never overlap,
 * and each push/pop only touches the end of its own slice.
 *
 * Because the list is contiguous, a shorter stack leaves unused slots ("holes", stored as null) behind a
 * longer one; `sizes` tracks each stack's real length so holes are never read. Trailing holes are
 * trimmed after a pop so the list shrinks when the top of the layout empties.
 *
 * pop() on an empty stack throws NoSuchElementError; stack numbers outside 0..2 throw
 * IllegalArgumentError. Null items may be stored and are returned unchanged.
 *
 * Time Complexity: O(1) amortized for both operations
 * Space Complexity: O(3 * max stack size) -- the price of interleaving when one stack grows much larger
 * than the others
 */
class ThreeStacksOneList<T> {
  private readonly list: (T | null)[] = [];
  private readonly sizes: number[] = [0, 0, 0];

  /** Read-only view of the single backing list (including holes as null). */
  backingList(): readonly (T | null)[] {
    return this.list.slice();
  }

  private static checkStackNumber(stackNumber: number): void {
    if (stackNumber < 0 || stackNumber > 2) {
      throw new IllegalArgumentError("stackNumber must be 0, 1 or 2");
    }
  }

  push(item: T | null, stackNumber: number): void {
    ThreeStacksOneList.checkStackNumber(stackNumber);
    const index = 3 * this.sizes[stackNumber] + stackNumber;
    while (this.list.length <= index) {
      this.list.push(null);
    }
    this.list[index] = item;
    this.sizes[stackNumber]++;
  }

  pop(stackNumber: number): T | null {
    ThreeStacksOneList.checkStackNumber(stackNumber);
    if (this.sizes[stackNumber] === 0) {
      throw new NoSuchElementError("pop from empty stack " + stackNumber);
    }
    this.sizes[stackNumber]--;
    const index = 3 * this.sizes[stackNumber] + stackNumber;
    const item = this.list[index];
    this.list[index] = null;
    const end = this.liveEnd();
    while (this.list.length > end) {
      this.list.pop();
    }
    return item;
  }

  /** Smallest list length that still covers every live element. */
  private liveEnd(): number {
    let end = 0;
    for (let k = 0; k < 3; k++) {
      if (this.sizes[k] > 0) {
        end = Math.max(end, 3 * this.sizes[k] - 3 + k + 1);
      }
    }
    return end;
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

/** Java-style List.toString(). */
function fmt(items: readonly unknown[]): string {
  return "[" + items.map((x) => String(x)).join(", ") + "]";
}

function sameList(a: readonly unknown[], b: readonly unknown[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function main(): void {
  const s = new ThreeStacksOneList<string>();
  s.push("a1", 0);
  s.push("b1", 1);
  s.push("c1", 2);
  s.push("a2", 0);
  s.push("a3", 0);
  s.push("b2", 1);

  const got = [s.pop(0), s.pop(1), s.pop(2), s.pop(0), s.pop(1), s.pop(0)];
  const expected = ["a3", "b2", "c1", "a2", "b1", "a1"];
  check(1, sameList(got, expected), `interleaved pushes, per-stack LIFO order | Expected: ${fmt(expected)}, Got: ${fmt(got)}`);

  const t = new ThreeStacksOneList<number>();
  t.push(1, 0);
  t.push(2, 1);
  t.push(3, 2);
  check(2, sameList(t.backingList(), [1, 2, 3]), `one backing list holds all three | Got: ${fmt(t.backingList())}`);

  t.push(4, 0);
  t.push(5, 0);
  let ok = t.pop(1) === 2 && t.pop(0) === 5 && t.pop(0) === 4 && t.pop(0) === 1 && t.pop(2) === 3;
  check(3, ok, "stacks are independent: popping one doesn't disturb the others");
  check(4, t.backingList().length === 0, `list shrinks back to empty | Got: ${fmt(t.backingList())}`);

  const u = new ThreeStacksOneList<unknown>();
  for (let i = 0; i < 5; i++) {
    u.push(i, 1);
  }
  u.push("x", 0);
  ok = true;
  for (let i = 4; i >= 0; i--) {
    ok = u.pop(1) === i && ok;
  }
  ok = u.pop(0) === "x" && ok;
  check(5, ok, "one deep stack beside shallow ones");

  let threw = false;
  try {
    new ThreeStacksOneList<number>().pop(0);
  } catch (e: unknown) {
    threw = e instanceof NoSuchElementError;
  }
  check(6, threw, "pop from empty raises NoSuchElementException");

  threw = false;
  try {
    new ThreeStacksOneList<number>().push(1, 3);
  } catch (e: unknown) {
    threw = e instanceof IllegalArgumentError;
  }
  check(7, threw, "bad stack number raises IllegalArgumentException");

  const v = new ThreeStacksOneList<unknown>();
  v.push(null, 0);
  v.push(null, 0);
  ok = v.pop(0) === null && v.pop(0) === null;
  check(8, ok, "null values are stored and returned, not mistaken for holes");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
