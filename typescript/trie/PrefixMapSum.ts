/*
 * This problem was asked by Google.
 *
 * Implement a PrefixMapSum class with the following methods:
 *
 * - insert(String key, long value): Set a given key's value in the map. If
 *   the key already exists, overwrite the value.
 * - sum(String prefix): Return the sum of all values of keys that begin with
 *   a given prefix.
 *
 * For example, you should be able to run the following code:
 *
 * mapsum.insert("columnar", 3);
 * assert mapsum.sum("col") == 3;
 *
 * mapsum.insert("column", 2);
 * assert mapsum.sum("col") == 5;
 */

export {};

// Java longs are 64-bit and the tests rely on overflow detection, so values and totals are bigint.
const LONG_MAX = (1n << 63n) - 1n;
const LONG_MIN = -(1n << 63n);

/** Thrown where Java's Math.addExact / subtractExact throw ArithmeticException. */
class ArithmeticError extends Error {
}

function addExact(a: bigint, b: bigint): bigint {
  const r = a + b;
  if (r > LONG_MAX || r < LONG_MIN) {
    throw new ArithmeticError("long overflow");
  }
  return r;
}

function subtractExact(a: bigint, b: bigint): bigint {
  const r = a - b;
  if (r > LONG_MAX || r < LONG_MIN) {
    throw new ArithmeticError("long overflow");
  }
  return r;
}

class PrefixNode {
  readonly children: Map<string, PrefixNode> = new Map();
  total: bigint = 0n;
}

/**
 * A trie in which every node stores the running total of the values of all keys passing through it, so
 * `sum(prefix)` is a walk down the prefix followed by one read. Overwriting a key adds only the difference
 * between the new and old value to each node on its path, and a separate map remembers the current value of every
 * key. Keys are compared by UTF-16 chars. Values and totals are 64-bit longs (bigint); an update that would
 * overflow a total throws ArithmeticError and leaves the map unchanged.
 *
 * insert: O(len(key)); sum: O(len(prefix)); Space: O(total key length)
 */
class PrefixMapSum {
  private readonly root: PrefixNode = new PrefixNode();
  private readonly values: Map<string, bigint> = new Map();

  insert(key: string, value: bigint): void {
    const delta = subtractExact(value, this.values.get(key) ?? 0n);

    // First pass: make sure no total on the path would overflow, before changing anything.
    addExact(this.root.total, delta);
    let probe: PrefixNode | undefined = this.root;
    for (let i = 0; i < key.length && probe !== undefined; i++) {
      probe = probe.children.get(key.charAt(i));
      if (probe !== undefined) {
        addExact(probe.total, delta);
      }
    }

    this.values.set(key, value);
    let node = this.root;
    node.total += delta;
    for (let i = 0; i < key.length; i++) {
      const c = key.charAt(i);
      let next = node.children.get(c);
      if (next === undefined) {
        next = new PrefixNode();
        node.children.set(c, next);
      }
      node = next;
      node.total += delta;
    }
  }

  /** Sum of the values of every key starting with `prefix` (0 if none; "" means all keys). */
  sum(prefix: string): bigint {
    let node: PrefixNode | undefined = this.root;
    for (let i = 0; i < prefix.length; i++) {
      node = node.children.get(prefix.charAt(i));
      if (node === undefined) {
        return 0n;
      }
    }
    return node.total;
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

/** Seeded PRNG in [0, 1) (the stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

function randomWord(rng: () => number, length: number): string {
  let sb = "";
  for (let i = 0; i < length; i++) {
    sb += "abc".charAt(nextInt(rng, 3));
  }
  return sb;
}

function main(): void {
  const mapsum = new PrefixMapSum();
  mapsum.insert("columnar", 3n);
  let ok = mapsum.sum("col") === 3n;
  mapsum.insert("column", 2n);
  ok = ok && mapsum.sum("col") === 5n;
  check(1, ok, "prompt example: 3, then 5");

  mapsum.insert("columnar", 10n);
  ok = mapsum.sum("col") === 12n && mapsum.sum("columnar") === 10n;
  check(2, ok, `overwriting a key replaces its value rather than adding | Got: ${mapsum.sum("col")}`);

  ok = mapsum.sum("x") === 0n && mapsum.sum("columnarx") === 0n;
  check(3, ok, "unknown prefixes sum to 0");

  check(4, mapsum.sum("") === 12n, `the empty prefix covers every key | Got: ${mapsum.sum("")}`);

  const fresh = new PrefixMapSum();
  fresh.insert("a", 5n);
  fresh.insert("ab", -2n);
  fresh.insert("abc", 4n);
  ok = fresh.sum("a") === 7n && fresh.sum("ab") === 2n && fresh.sum("abc") === 4n;
  check(5, ok, `nested keys and negative values | Got: ${fresh.sum("a")}, ${fresh.sum("ab")}, ${fresh.sum("abc")}`);

  fresh.insert("a", 0n);
  ok = fresh.sum("a") === 2n && fresh.sum("") === 2n;
  check(6, ok, `overwriting with 0 removes the contribution | Got: ${fresh.sum("a")}`);

  const rng = mulberry32(52);
  const random = new PrefixMapSum();
  const reference = new Map<string, bigint>();
  let bad = 0;
  for (let round = 0; round < 2000; round++) {
    if (rng() < 0.6) {
      const key = randomWord(rng, 1 + nextInt(rng, 4));
      const value = BigInt(nextInt(rng, 15) - 5);
      random.insert(key, value);
      reference.set(key, value);
    } else {
      const prefix = randomWord(rng, nextInt(rng, 4));
      let expected = 0n;
      for (const [k, v] of reference) {
        if (k.startsWith(prefix)) {
          expected += v;
        }
      }
      if (random.sum(prefix) !== expected) {
        bad++;
      }
    }
  }
  check(7, bad === 0, `2000 seeded random operations match a plain map scan | Bad: ${bad}`);

  // Extra (Java): an update that would overflow a long total is rejected and changes nothing.
  const huge = new PrefixMapSum();
  huge.insert("k", LONG_MAX);
  let overflowed = false;
  try {
    huge.insert("kk", 1n);
  } catch (e: unknown) {
    overflowed = e instanceof ArithmeticError;
  }
  check(8, overflowed && huge.sum("") === LONG_MAX && huge.sum("kk") === 0n,
    "a long overflow throws ArithmeticError and leaves the map unchanged");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
