/*
 * This problem was asked by Google.
 *
 * An XOR linked list is a more memory efficient doubly linked list. Instead
 * of each node holding next and prev fields, it holds a field named both,
 * which is an XOR of the next node and the previous node. Implement an XOR
 * linked list; it has an add(element) which adds the element to the end, and
 * a get(index) which returns the node at index.
 *
 * If using a language that has no pointers (such as Java), you can assume
 * you have access to getPointer and dereferencePointer functions that
 * convert between nodes and memory addresses.
 *
 * Java has no real pointers/addresses, so getPointer/dereferencePointer
 * are simulated here with an integer "address" table that holds a strong
 * reference to each node. This avoids using identityHashCode (which is not
 * guaranteed unique/dereferenceable and would let nodes be garbage collected
 * once only referenced via XOR'd integers).
 */

export {};

/** Mirrors java.lang.IndexOutOfBoundsException. */
class IndexOutOfBoundsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IndexOutOfBoundsError";
  }
}

/** A list node: the value plus the XOR of the previous and next node addresses. */
class XorNode<T> {
  readonly val: T;
  both: number;   // XOR of prev address and next address

  constructor(val: T) {
    this.val = val;
    this.both = 0;
  }
}

class XorLinkedList<T> {
  private readonly table: (XorNode<T> | null)[] = [];              // simulated memory: address -> Node
  private readonly reverse: Map<XorNode<T>, number> = new Map();   // node -> address (reference identity), keeps getPointer a bijection
  private nextAddr = 1;                                            // address 0 is reserved for "null"
  private headAddr_ = 0;
  private tailAddr_ = 0;

  constructor() {
    this.table.push(null);   // slot 0 is the null address
  }

  headAddr(): number {
    return this.headAddr_;
  }

  tailAddr(): number {
    return this.tailAddr_;
  }

  /**
   * Registers a node (once) and returns its simulated address (0 = null). Calling this again on the same node
   * object returns the same address, matching the real pointer semantics the prompt implies.
   */
  getPointer(node: XorNode<T> | null): number {
    if (node === null) {
      return 0;
    }
    const existing = this.reverse.get(node);
    if (existing !== undefined) {
      return existing;
    }
    const addr = this.nextAddr++;
    this.table.push(node);   // index == addr
    this.reverse.set(node, addr);
    return addr;
  }

  /** Returns the node stored at a simulated address (null if 0 or unknown). */
  dereferencePointer(addr: number): XorNode<T> | null {
    if (addr <= 0 || addr >= this.table.length) {
      return null;
    }
    return this.table[addr];
  }

  /**
   * Appends element to the end of the list.
   *
   * Time Complexity: O(1)
   * Space Complexity: O(1) per call (amortized over the list, O(n) total)
   */
  add(element: T): void {
    const newNode = new XorNode<T>(element);
    const newAddr = this.getPointer(newNode);

    if (this.headAddr_ === 0) {
      this.headAddr_ = newAddr;
      this.tailAddr_ = newAddr;
      newNode.both = 0;
      return;
    }

    const tailNode = this.dereferencePointer(this.tailAddr_) as XorNode<T>;
    // tailNode currently has next = 0, so XOR-ing in newAddr flips its next from 0 -> newAddr while leaving
    // its prev untouched.
    tailNode.both ^= newAddr;
    // newNode's prev is the old tail, its next is 0 (it's now last).
    newNode.both = this.tailAddr_;
    this.tailAddr_ = newAddr;
  }

  /**
   * Returns the value at index by walking from head, recovering each "next" address as both XOR prev. Throws
   * IndexOutOfBoundsError for a negative or too-large index.
   *
   * Time Complexity: O(n)
   * Space Complexity: O(1)
   */
  get(index: number): T {
    if (index < 0) {
      throw new IndexOutOfBoundsError("index out of range");
    }

    let prev = 0;
    let cur = this.headAddr_;
    for (let i = 0; i < index; i++) {
      if (cur === 0) {
        throw new IndexOutOfBoundsError("index out of range");
      }
      const node = this.dereferencePointer(cur) as XorNode<T>;
      const nxt = node.both ^ prev;
      prev = cur;
      cur = nxt;
    }

    if (cur === 0) {
      throw new IndexOutOfBoundsError("index out of range");
    }

    return (this.dereferencePointer(cur) as XorNode<T>).val;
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

/** Runs fn and reports whether it threw IndexOutOfBoundsError. */
function raisesIndexError(fn: () => unknown): boolean {
  try {
    fn();
    return false;
  } catch (e: unknown) {
    return e instanceof IndexOutOfBoundsError;
  }
}

function main(): void {
  // Test 1: basic add + get in order
  const lst = new XorLinkedList<string>();
  for (const element of ["a", "b", "c", "d"]) {
    lst.add(element);
  }
  const result: string[] = [];
  for (let i = 0; i < 4; i++) {
    result.push(lst.get(i));
  }
  check(1, JSON.stringify(result) === JSON.stringify(["a", "b", "c", "d"]), `basic add + get in order | Got: [${result.join(", ")}]`);

  // Test 2: single element
  const single = new XorLinkedList<number>();
  single.add(42);
  check(2, single.get(0) === 42, "single element");

  // Test 3: out-of-range index raises
  const raised = raisesIndexError(() => single.get(5));
  check(3, raised, "out-of-range index raises IndexOutOfBoundsException");

  // Test 4: larger list, spot-check a few indices
  const big = new XorLinkedList<number>();
  for (let n = 0; n < 20; n++) {
    big.add(n);
  }
  check(4, big.get(0) === 0 && big.get(10) === 10 && big.get(19) === 19, "larger list, spot-check indices 0, 10, 19");

  // Extra Java-side checks (the Python suite has only the four above).
  const negativeRaises = raisesIndexError(() => big.get(-1));
  const emptyRaises = raisesIndexError(() => new XorLinkedList<number>().get(0));
  check(5, negativeRaises && emptyRaises && big.get(19) === 19, "negative index and any index on an empty list raise");

  const pointers = new XorLinkedList<string>();
  const loose = new XorNode<string>("x");
  const first = pointers.getPointer(loose);
  const stable = first !== 0 && pointers.getPointer(loose) === first && pointers.dereferencePointer(first) === loose
    && pointers.getPointer(null) === 0 && pointers.dereferencePointer(0) === null
    && pointers.dereferencePointer(99) === null;
  check(6, stable, "getPointer is stable per node, 0 means null, and dereferencePointer round-trips");

  const thousand = new XorLinkedList<number>();
  for (let n = 0; n < 1000; n++) {
    thousand.add(n * 3);
  }
  let all = true;
  for (let n = 0; n < 1000; n++) {
    all = all && thousand.get(n) === n * 3;
  }
  const withNull = new XorLinkedList<string | null>();
  withNull.add(null);
  withNull.add("after");
  check(7, all && withNull.get(0) === null && "after" === withNull.get(1),
    "1000 elements read back in order; null elements are allowed");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
