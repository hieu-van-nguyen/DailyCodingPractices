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
 * JavaScript has no real pointers/addresses, so getPointer/dereferencePointer
 * are simulated here with an integer "address" table that holds a strong
 * reference to each node. Node identity (a Map keyed by the node object)
 * keeps getPointer a bijection, and the table keeps nodes reachable even
 * though the links only hold XOR'd integers.
 */

"use strict";

/** A list node: the value plus the XOR of the previous and next node addresses. */
class Node {
  constructor(val) {
    this.val = val;
    this.both = 0; // XOR of prev address and next address
  }
}

class XorLinkedList {
  constructor() {
    this.table = [null]; // simulated memory: address -> Node; slot 0 is the null address
    this.reverse = new Map(); // node -> address, keeps getPointer a bijection
    this.nextAddr = 1; // address 0 is reserved for "null"
    this.headAddr = 0;
    this.tailAddr = 0;
  }

  /**
   * Registers a node (once) and returns its simulated address (0 = null). Calling this again on the same node
   * object returns the same address, matching the real pointer semantics the prompt implies.
   */
  getPointer(node) {
    if (node === null || node === undefined) {
      return 0;
    }
    const existing = this.reverse.get(node);
    if (existing !== undefined) {
      return existing;
    }
    const addr = this.nextAddr++;
    this.table.push(node); // index === addr
    this.reverse.set(node, addr);
    return addr;
  }

  /** Returns the node stored at a simulated address (null if 0 or unknown). */
  dereferencePointer(addr) {
    if (!Number.isInteger(addr) || addr <= 0 || addr >= this.table.length) {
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
  add(element) {
    const newNode = new Node(element);
    const newAddr = this.getPointer(newNode);

    if (this.headAddr === 0) {
      this.headAddr = newAddr;
      this.tailAddr = newAddr;
      newNode.both = 0;
      return;
    }

    const tailNode = this.dereferencePointer(this.tailAddr);
    // tailNode currently has next = 0, so XOR-ing in newAddr flips its next from 0 -> newAddr while leaving
    // its prev untouched.
    tailNode.both ^= newAddr;
    // newNode's prev is the old tail, its next is 0 (it's now last).
    newNode.both = this.tailAddr;
    this.tailAddr = newAddr;
  }

  /**
   * Returns the value at index by walking from head, recovering each "next" address as both XOR prev. Throws
   * RangeError for a negative, non-integer or too-large index.
   *
   * Time Complexity: O(n)
   * Space Complexity: O(1)
   */
  get(index) {
    if (!Number.isInteger(index) || index < 0) {
      throw new RangeError("index out of range");
    }

    let prev = 0;
    let cur = this.headAddr;
    for (let i = 0; i < index; i++) {
      if (cur === 0) {
        throw new RangeError("index out of range");
      }
      const node = this.dereferencePointer(cur);
      const nxt = node.both ^ prev;
      prev = cur;
      cur = nxt;
    }

    if (cur === 0) {
      throw new RangeError("index out of range");
    }

    return this.dereferencePointer(cur).val;
  }
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** True when fn() throws an instance of ErrorClass (any other outcome is false). */
function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function toStr(a) {
  return `[${a.join(", ")}]`;
}

function runTests() {
  // Test 1: basic add + get in order
  const lst = new XorLinkedList();
  for (const element of ["a", "b", "c", "d"]) {
    lst.add(element);
  }
  const result = [];
  for (let i = 0; i < 4; i++) {
    result.push(lst.get(i));
  }
  check(1, result.join(",") === "a,b,c,d", `basic add + get in order | Got: ${toStr(result)}`);

  // Test 2: single element
  const single = new XorLinkedList();
  single.add(42);
  check(2, single.get(0) === 42, "single element");

  // Test 3: out-of-range index raises
  check(3, throwsError(() => single.get(5), RangeError), "out-of-range index raises RangeError");

  // Test 4: larger list, spot-check a few indices
  const big = new XorLinkedList();
  for (let n = 0; n < 20; n++) {
    big.add(n);
  }
  check(4, big.get(0) === 0 && big.get(10) === 10 && big.get(19) === 19, "larger list, spot-check indices 0, 10, 19");

  // Extra Java-side checks (the Python suite has only the four above).
  const negativeRaises = throwsError(() => big.get(-1), RangeError);
  const emptyRaises = throwsError(() => new XorLinkedList().get(0), RangeError);
  check(5, negativeRaises && emptyRaises && big.get(19) === 19, "negative index and any index on an empty list raise");

  const pointers = new XorLinkedList();
  const loose = new Node("x");
  const first = pointers.getPointer(loose);
  const stable = first !== 0 && pointers.getPointer(loose) === first && pointers.dereferencePointer(first) === loose
    && pointers.getPointer(null) === 0 && pointers.dereferencePointer(0) === null
    && pointers.dereferencePointer(99) === null;
  check(6, stable, "getPointer is stable per node, 0 means null, and dereferencePointer round-trips");

  const thousand = new XorLinkedList();
  for (let n = 0; n < 1000; n++) {
    thousand.add(n * 3);
  }
  let all = true;
  for (let n = 0; n < 1000; n++) {
    all = all && thousand.get(n) === n * 3;
  }
  const withNull = new XorLinkedList();
  withNull.add(null);
  withNull.add("after");
  check(7, all && withNull.get(0) === null && withNull.get(1) === "after",
    "1000 elements read back in order; null elements are allowed");

  if (failures > 0) process.exitCode = 1;
}

runTests();
