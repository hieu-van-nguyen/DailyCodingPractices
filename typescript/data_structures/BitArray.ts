/*
 * This problem was asked by Amazon.
 *
 * Implement a bit array.
 *
 * A bit array is a space efficient array that holds a value of 1 or 0 at
 * each index.
 *
 * init(size): initialize the array with size
 * set(i, val): updates index at i with val where val is either 1 or 0.
 * get(i): gets the value at index i
 */

export {};

class IndexOutOfBoundsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IndexOutOfBoundsError";
  }
}

class IllegalArgumentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IllegalArgumentError";
  }
}

/**
 * Packs 8 bits per byte into a Uint8Array, so `size` bits take ceil(size / 8) bytes instead of one object (or
 * even one byte) per bit. Bit i lives in byte floor(i / 8) at position i % 8. The constructor is init(size).
 *
 * All bits start at 0. Out-of-range indices throw IndexOutOfBoundsError and values other than 0
 * or 1 throw IllegalArgumentError; a negative size throws IllegalArgumentError.
 *
 * Time Complexity: O(1) per get/set
 * Space Complexity: O(size / 8)
 */
class BitArray {
  private readonly bitCount: number;
  private readonly bytes: Uint8Array;

  constructor(size: number) {
    if (size < 0) {
      throw new IllegalArgumentError("size must be non-negative");
    }
    this.bitCount = size;
    this.bytes = new Uint8Array(Math.floor((size + 7) / 8));
  }

  /** Number of bits. */
  size(): number {
    return this.bitCount;
  }

  /** Number of bytes backing the array (for tests). */
  byteCount(): number {
    return this.bytes.length;
  }

  private checkIndex(i: number): void {
    if (i < 0 || i >= this.bitCount) {
      throw new IndexOutOfBoundsError(`index ${i} out of range for size ${this.bitCount}`);
    }
  }

  /** Sets the bit at index i to val (0 or 1). The index is validated before the value, as in the Python. */
  set(i: number, val: number): void {
    this.checkIndex(i);
    if (val !== 0 && val !== 1) {
      throw new IllegalArgumentError("val must be 0 or 1");
    }
    const b = Math.floor(i / 8);
    if (val === 1) {
      this.bytes[b] |= 1 << (i % 8);
    } else {
      this.bytes[b] &= ~(1 << (i % 8)) & 0xff;
    }
  }

  /** Returns the bit (0 or 1) at index i. */
  get(i: number): number {
    this.checkIndex(i);
    return (this.bytes[Math.floor(i / 8)] >> (i % 8)) & 1;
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

function render(bits: BitArray): string {
  let sb = "[";
  for (let i = 0; i < bits.size(); i++) {
    sb += (i === 0 ? "" : ", ") + bits.get(i);
  }
  return sb + "]";
}

/** Returns null if call() threw the expected error type, otherwise a description of what happened instead. */
function expectThrows(call: () => void, type: new (message: string) => Error): string | null {
  try {
    call();
    return "no exception";
  } catch (e: unknown) {
    if (e instanceof type) {
      return null;
    }
    return e instanceof Error ? e.constructor.name : String(e);
  }
}

/** mulberry32 seeded PRNG returning values in [0, 1). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function main(): void {
  const bits = new BitArray(20);
  let allZero = true;
  for (let i = 0; i < 20; i++) {
    allZero = allZero && bits.get(i) === 0;
  }
  check(1, allZero, "all bits start at 0");

  for (const i of [0, 7, 8, 19]) {
    bits.set(i, 1);
  }
  let matches = true;
  for (let i = 0; i < 20; i++) {
    const expected = (i === 0 || i === 7 || i === 8 || i === 19) ? 1 : 0;
    matches = matches && bits.get(i) === expected;
  }
  check(2, matches, `bits at byte boundaries (0, 7, 8, 19) | Got: ${render(bits)}`);

  bits.set(7, 0);
  check(3, bits.get(7) === 0 && bits.get(0) === 1 && bits.get(8) === 1, "clearing one bit leaves its neighbours alone");

  bits.set(8, 1);
  bits.set(8, 1);
  check(4, bits.get(8) === 1, "setting an already-set bit is idempotent");

  bits.set(3, 0);
  check(5, bits.get(3) === 0, "clearing an already-clear bit is idempotent");

  check(6, bits.byteCount() === 3, `20 bits use 3 bytes | Got: ${bits.byteCount()}`);

  let problem = expectThrows(() => bits.get(20), IndexOutOfBoundsError);
  check(7, problem === null, "get(20) throws IndexOutOfBoundsException" + (problem === null ? "" : ` | Got: ${problem}`));
  problem = expectThrows(() => bits.set(-1, 1), IndexOutOfBoundsError);
  check(8, problem === null, "set(-1, 1) throws IndexOutOfBoundsException" + (problem === null ? "" : ` | Got: ${problem}`));
  problem = expectThrows(() => bits.set(0, 2), IllegalArgumentError);
  check(9, problem === null, "set(0, 2) throws IllegalArgumentException" + (problem === null ? "" : ` | Got: ${problem}`));

  const empty = new BitArray(0);
  check(10, empty.size() === 0 && empty.byteCount() === 0, "size 0");

  // Extra cases: the top bit of a byte (bit 7, the sign bit of a Java byte), a negative size, and a randomized comparison.
  const signBits = new BitArray(16);
  signBits.set(7, 1);
  signBits.set(15, 1);
  let signOk = signBits.get(7) === 1 && signBits.get(15) === 1 && signBits.get(6) === 0 && signBits.get(14) === 0;
  signBits.set(7, 0);
  signOk = signOk && signBits.get(7) === 0 && signBits.get(15) === 1;
  check(11, signOk, "bit 7 of a byte (the sign bit of a Java byte) sets, reads and clears correctly");

  problem = expectThrows(() => new BitArray(-1), IllegalArgumentError);
  check(12, problem === null, "a negative size throws IllegalArgumentException" + (problem === null ? "" : ` | Got: ${problem}`));

  const rand = mulberry32(88);
  const nextInt = (n: number): number => Math.floor(rand() * n);
  const size = 1003;
  const subject = new BitArray(size);
  const oracle: boolean[] = new Array<boolean>(size).fill(false);
  let bad = 0;
  for (let step = 0; step < 20_000; step++) {
    const i = nextInt(size);
    if (rand() < 0.5) {
      const val = nextInt(2);
      subject.set(i, val);
      oracle[i] = val === 1;
    } else if (subject.get(i) !== (oracle[i] ? 1 : 0)) {
      bad++;
    }
  }
  for (let i = 0; i < size; i++) {
    if (subject.get(i) !== (oracle[i] ? 1 : 0)) {
      bad++;
    }
  }
  check(13, bad === 0 && subject.byteCount() === 126, `20000 seeded random set/get operations match a boolean[] | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
