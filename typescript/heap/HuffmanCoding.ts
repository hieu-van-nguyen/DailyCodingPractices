/*
 * This problem was asked by Amazon.
 *
 * Huffman coding is a method of encoding characters based on their
 * frequency. Each letter is assigned a variable-length binary string, such
 * as 0101 or 111110, where shorter lengths correspond to more common
 * letters. To accomplish this, a binary tree is built such that the path
 * from the root to any leaf uniquely maps to a character. When traversing
 * the path, descending to a left child corresponds to a 0 in the prefix,
 * while descending right corresponds to 1.
 *
 * Here is an example tree (note that only the leaf nodes have letters):
 *
 *         *
 *       /   \
 *     *       *
 *    / \     / \
 *   *   a   t   *
 *  /             \
 * c               s
 *
 * With this encoding, cats would be represented as 0000110111.
 *
 * Given a dictionary of character frequencies, build a Huffman tree, and use
 * it to determine a mapping between characters and their encoded binary
 * strings.
 */

export {};

/** Error types mirroring Java's IllegalArgumentException / NoSuchElementException (tests distinguish them). */
class IllegalArgumentError extends Error {}
class NoSuchElementError extends Error {}

/** Minimal binary heap ordered by a comparator (smallest per comparator on top), like java.util.PriorityQueue. */
class PriorityQueue<T> {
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
    let i = items.length;
    items.push(item);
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
        const l = 2 * i + 1;
        const r = l + 1;
        let best = i;
        if (l < items.length && this.compare(items[l], items[best]) < 0) {
          best = l;
        }
        if (r < items.length && this.compare(items[r], items[best]) < 0) {
          best = r;
        }
        if (best === i) {
          break;
        }
        [items[i], items[best]] = [items[best], items[i]];
        i = best;
      }
    }
    return top;
  }
}

/** Tree node; `ch` is set on leaves only. */
class HuffmanNode {
  readonly ch: string | null;
  readonly left: HuffmanNode | null;
  readonly right: HuffmanNode | null;

  constructor(ch: string | null, left: HuffmanNode | null, right: HuffmanNode | null) {
    this.ch = ch;
    this.left = left;
    this.right = right;
  }

  static leaf(ch: string): HuffmanNode {
    return new HuffmanNode(ch, null, null);
  }

  static node(left: HuffmanNode | null, right: HuffmanNode | null): HuffmanNode {
    return new HuffmanNode(null, left, right);
  }
}

interface Entry {
  weight: number;
  order: number;
  tree: HuffmanNode;
}

/**
 * Greedy merging with a min-heap. Start with one leaf per character, weighted by its frequency. Repeatedly
 * remove the two lightest trees and join them under a new internal node whose weight is their sum, until one
 * tree remains. Rare characters therefore end up deep and common ones near the root, and the result minimises
 * the total encoded length (sum of frequency x code length). The lighter tree becomes the left child (code
 * bit 0). A running counter breaks ties between equal weights, so the output is deterministic and nodes are
 * never compared.
 *
 * Returns the root, or null for an empty map. A single character gets a root that is itself the leaf.
 * Frequencies must be positive (IllegalArgumentError otherwise). Map iteration order is insertion order, so
 * insertion order decides ties (as in Python's dict). Weights are plain numbers: sums stay far below 2^53.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function buildHuffmanTree(frequencies: Map<string, number>): HuffmanNode | null {
  for (const freq of frequencies.values()) {
    if (freq <= 0) {
      throw new IllegalArgumentError("frequencies must be positive");
    }
  }

  const heap = new PriorityQueue<Entry>((x, y) => (x.weight !== y.weight ? x.weight - y.weight : x.order - y.order));
  let order = 0;
  for (const [ch, freq] of frequencies) {
    heap.add({ weight: freq, order: order++, tree: HuffmanNode.leaf(ch) });
  }
  while (heap.size > 1) {
    const a = heap.poll() as Entry;
    const b = heap.poll() as Entry;
    heap.add({ weight: a.weight + b.weight, order: order++, tree: HuffmanNode.node(a.tree, b.tree) });
  }
  return heap.isEmpty() ? null : (heap.poll() as Entry).tree;
}

/**
 * Walks the tree: left is 0, right is 1, and the path to a leaf is its code. A tree that is only a single leaf
 * has an empty path, but a code must have at least one bit, so that lone character gets "0". Works for any
 * tree, including the prompt's (which is not an optimal one).
 *
 * Time Complexity: O(total code length)
 * Space Complexity: O(total code length)
 */
function codesFromTree(root: HuffmanNode | null): Map<string, string> {
  const codes = new Map<string, string>();
  if (root === null) {
    return codes;
  }
  if (root.ch !== null) {
    codes.set(root.ch, "0");
    return codes;
  }

  const stack: Array<[HuffmanNode, string]> = [[root, ""]];
  while (stack.length > 0) {
    const [node, prefix] = stack.pop() as [HuffmanNode, string];
    if (node.ch !== null) {
      codes.set(node.ch, prefix);
      continue;
    }
    if (node.right !== null) {
      stack.push([node.right, prefix + "1"]);
    }
    if (node.left !== null) {
      stack.push([node.left, prefix + "0"]);
    }
  }
  return codes;
}

/** The mapping the prompt asks for: character -> binary string. */
function huffmanCodes(frequencies: Map<string, number>): Map<string, string> {
  return codesFromTree(buildHuffmanTree(frequencies));
}

/** Concatenates the code of every character; a character without a code throws NoSuchElementError. */
function encode(text: string, codes: Map<string, string>): string {
  let bits = "";
  for (const c of text) {
    const code = codes.get(c);
    if (code === undefined) {
      throw new NoSuchElementError(`no code for character '${c}'`);
    }
    bits += code;
  }
  return bits;
}

/** Reads the prefix-free bit string back into text; bits ending mid-code throw IllegalArgumentError. */
function decode(bits: string, codes: Map<string, string>): string {
  const reverse = new Map<string, string>();
  for (const [ch, code] of codes) {
    reverse.set(code, ch);
  }
  let text = "";
  let current = "";
  for (const bit of bits) {
    current += bit;
    const c = reverse.get(current);
    if (c !== undefined) {
      text += c;
      current = "";
    }
  }
  if (current.length > 0) {
    throw new IllegalArgumentError("bits end in the middle of a code");
  }
  return text;
}

/**
 * Independent oracle for the minimum total encoded length: with the classic fact that the cost equals the sum
 * of every merged weight, found here by repeatedly merging the two smallest values of a plain sorted list (no
 * tree, no heap).
 */
function optimalCost(frequencies: Map<string, number>): number {
  let weights: number[] = [...frequencies.values()];
  weights.sort((x, y) => x - y);
  let cost = 0;
  while (weights.length > 1) {
    const merged = weights[0] + weights[1];
    cost += merged;
    weights = weights.slice(2);
    weights.push(merged);
    weights.sort((x, y) => x - y);
  }
  return cost;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java Map.toString style: {a=1, b=2}. */
function fmtMap(map: Map<string, unknown>): string {
  return "{" + [...map].map(([k, v]) => `${k}=${v}`).join(", ") + "}";
}

function mapEquals<V>(a: Map<string, V>, b: Map<string, V>): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const [k, v] of a) {
    if (!b.has(k) || b.get(k) !== v) {
      return false;
    }
  }
  return true;
}

function listEquals(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function prefixFree(codeMap: Map<string, string>): boolean {
  const values = [...codeMap.values()];
  for (let i = 0; i < values.length; i++) {
    for (let j = 0; j < values.length; j++) {
      if (i !== j && values[j].startsWith(values[i])) {
        return false;
      }
    }
  }
  return true;
}

function totalCost(freqs: Map<string, number>, codes: Map<string, string>): number {
  let cost = 0;
  for (const [ch, code] of codes) {
    cost += (freqs.get(ch) as number) * code.length;
  }
  return cost;
}

function freqMap(...pairs: Array<string | number>): Map<string, number> {
  const map = new Map<string, number>();
  for (let i = 0; i < pairs.length; i += 2) {
    map.set(pairs[i] as string, pairs[i + 1] as number);
  }
  return map;
}

function sortedLengths(codes: Map<string, string>): number[] {
  return [...codes.values()].map((code) => code.length).sort((x, y) => x - y);
}

function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function main(): void {
  const c = HuffmanNode.leaf("c");
  const a = HuffmanNode.leaf("a");
  const t = HuffmanNode.leaf("t");
  const s = HuffmanNode.leaf("s");
  const promptTree = HuffmanNode.node(
    HuffmanNode.node(HuffmanNode.node(c, null), a),
    HuffmanNode.node(t, HuffmanNode.node(null, s)),
  );
  let codes = codesFromTree(promptTree);
  const promptCodes = new Map<string, string>([["c", "000"], ["a", "01"], ["t", "10"], ["s", "111"]]);
  check(1, mapEquals(codes, promptCodes) && encode("cats", codes) === "0000110111",
    `the prompt's tree encodes 'cats' as 0000110111 | Got: ${fmtMap(codes)}`);

  const frequencies = freqMap("a", 45, "b", 13, "c", 12, "d", 16, "e", 9, "f", 5);
  codes = huffmanCodes(frequencies);
  const cost = totalCost(frequencies, codes);
  check(2, cost === 224 && cost === optimalCost(frequencies) && listEquals(sortedLengths(codes), [1, 3, 3, 3, 4, 4]),
    `the textbook example: total cost 224 and code lengths 1, 3, 3, 3, 4, 4 | Got: ${fmtMap(codes)}`);

  let maxLen = 0;
  for (const code of codes.values()) {
    maxLen = Math.max(maxLen, code.length);
  }
  let kraftScaled = 0; // sum of 2^-len scaled by 2^maxLen, so the check is exact
  for (const code of codes.values()) {
    kraftScaled += 2 ** (maxLen - code.length);
  }
  check(3, prefixFree(codes) && kraftScaled === 2 ** maxLen,
    `no code is a prefix of another and the code space is exactly full (Kraft sum ${kraftScaled}/${2 ** maxLen})`);

  const text = "abacabadabacabaeabacabadabacabaf";
  const counts = new Map<string, number>();
  for (const ch of text) {
    counts.set(ch, (counts.get(ch) ?? 0) + 1);
  }
  const bits = encode(text, huffmanCodes(counts));
  const ok = decode(bits, huffmanCodes(counts)) === text;
  check(4, ok, `encoding then decoding gives the text back (${bits.length} bits for ${text.length} characters)`);

  check(5, mapEquals(huffmanCodes(freqMap("x", 7)), new Map([["x", "0"]])), "a single character still gets one bit");
  check(6, huffmanCodes(new Map()).size === 0, "no characters, no codes");

  codes = huffmanCodes(freqMap("p", 5, "q", 5, "r", 5, "s", 5));
  check(7, listEquals(sortedLengths(codes), [2, 2, 2, 2]), `four equal frequencies give four 2-bit codes | Got: ${fmtMap(codes)}`);

  check(8, mapEquals(huffmanCodes(frequencies), huffmanCodes(new Map(frequencies))), "the same input always gives the same codes");

  try {
    huffmanCodes(freqMap("a", 0));
    check(9, false, "zero frequency | Expected: IllegalArgumentException");
  } catch (e: unknown) {
    check(9, e instanceof IllegalArgumentError, "non-positive frequency raises IllegalArgumentException");
  }

  const rng = mulberry32(91);
  const nextInt = (n: number): number => Math.floor(rng() * n);
  const bad: Array<Map<string, number>> = [];
  for (let round = 0; round < 300; round++) {
    const freqs = new Map<string, number>();
    const size = 2 + nextInt(8);
    for (let i = 0; i < size; i++) {
      freqs.set(String.fromCharCode(97 + i), 1 + nextInt(30));
    }
    const randomCodes = huffmanCodes(freqs);
    const keysMatch = randomCodes.size === freqs.size && [...randomCodes.keys()].every((k) => freqs.has(k));
    if (totalCost(freqs, randomCodes) !== optimalCost(freqs) || !prefixFree(randomCodes) || !keysMatch) {
      bad.push(freqs);
    }
  }
  check(10, bad.length === 0, "300 seeded random alphabets: prefix-free codes with the minimum possible total "
    + `length | Bad: ${bad.length === 0 ? "[]" : fmtMap(bad[0])}`);

  // Java-specific extras: decode/encode error handling.
  let decodeFails = false;
  try {
    decode("0", new Map([["a", "00"], ["b", "01"]]));
  } catch (e: unknown) {
    decodeFails = e instanceof IllegalArgumentError;
  }
  let encodeFails = false;
  try {
    encode("z", huffmanCodes(frequencies));
  } catch (e: unknown) {
    encodeFails = e instanceof NoSuchElementError;
  }
  check(11, decodeFails && encodeFails,
    "bits ending mid-code raise IllegalArgumentException; an unknown character raises NoSuchElementException");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
