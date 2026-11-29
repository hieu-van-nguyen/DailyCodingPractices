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

"use strict";

/** Tree node; ch is set on leaves only (null on internal nodes). */
class HuffmanNode {
  constructor(ch, left, right) {
    this.ch = ch;
    this.left = left;
    this.right = right;
  }

  static leaf(ch) {
    return new HuffmanNode(ch, null, null);
  }

  static node(left, right) {
    return new HuffmanNode(null, left, right);
  }
}

class NoSuchElementError extends Error {}

/** Small binary min-heap driven by a comparator (stands in for java.util.PriorityQueue). */
class PriorityQueue {
  constructor(comparator) {
    this.comparator = comparator;
    this.items = [];
  }

  size() {
    return this.items.length;
  }

  isEmpty() {
    return this.items.length === 0;
  }

  add(item) {
    const items = this.items;
    items.push(item);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.comparator(items[i], items[parent]) >= 0) {
        break;
      }
      [items[i], items[parent]] = [items[parent], items[i]];
      i = parent;
    }
  }

  poll() {
    const items = this.items;
    if (items.length === 0) {
      return null;
    }
    const top = items[0];
    const last = items.pop();
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let smallest = i;
        if (l < items.length && this.comparator(items[l], items[smallest]) < 0) smallest = l;
        if (r < items.length && this.comparator(items[r], items[smallest]) < 0) smallest = r;
        if (smallest === i) break;
        [items[i], items[smallest]] = [items[smallest], items[i]];
        i = smallest;
      }
    }
    return top;
  }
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
 * Frequencies must be positive (RangeError otherwise). A Map preserves insertion order, which decides ties
 * (as in Python's dict).
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
function buildHuffmanTree(frequencies) {
  for (const freq of frequencies.values()) {
    if (freq <= 0) {
      throw new RangeError("frequencies must be positive");
    }
  }

  const heap = new PriorityQueue((x, y) => x.weight - y.weight || x.order - y.order);
  let order = 0;
  for (const [ch, freq] of frequencies) {
    heap.add({ weight: freq, order: order++, tree: HuffmanNode.leaf(ch) });
  }
  while (heap.size() > 1) {
    const a = heap.poll();
    const b = heap.poll();
    heap.add({ weight: a.weight + b.weight, order: order++, tree: HuffmanNode.node(a.tree, b.tree) });
  }
  return heap.isEmpty() ? null : heap.poll().tree;
}

/**
 * Walks the tree: left is 0, right is 1, and the path to a leaf is its code. A tree that is only a single leaf
 * has an empty path, but a code must have at least one bit, so that lone character gets "0". Works for any
 * tree, including the prompt's (which is not an optimal one).
 *
 * Time Complexity: O(total code length)
 * Space Complexity: O(total code length)
 */
function codesFromTree(root) {
  const codes = new Map();
  if (root === null) {
    return codes;
  }
  if (root.ch !== null) {
    codes.set(root.ch, "0");
    return codes;
  }

  const stack = [[root, ""]];
  while (stack.length > 0) {
    const [node, prefix] = stack.pop();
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
function huffmanCodes(frequencies) {
  return codesFromTree(buildHuffmanTree(frequencies));
}

/** Concatenates the code of every character; a character without a code throws NoSuchElementError. */
function encode(text, codes) {
  const bits = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const code = codes.get(c);
    if (code === undefined) {
      throw new NoSuchElementError(`no code for character '${c}'`);
    }
    bits.push(code);
  }
  return bits.join("");
}

/** Reads the prefix-free bit string back into text; bits ending mid-code throw RangeError. */
function decode(bits, codes) {
  const reverse = new Map();
  for (const [ch, code] of codes) {
    reverse.set(code, ch);
  }
  let text = "";
  let current = "";
  for (let i = 0; i < bits.length; i++) {
    current += bits[i];
    const c = reverse.get(current);
    if (c !== undefined) {
      text += c;
      current = "";
    }
  }
  if (current.length > 0) {
    throw new RangeError("bits end in the middle of a code");
  }
  return text;
}

/**
 * Independent oracle for the minimum total encoded length: with the classic fact that the cost equals the sum
 * of every merged weight, found here by repeatedly merging the two smallest values of a plain sorted list (no
 * tree, no heap).
 */
function optimalCost(frequencies) {
  let weights = Array.from(frequencies.values());
  weights.sort((a, b) => a - b);
  let cost = 0;
  while (weights.length > 1) {
    const merged = weights[0] + weights[1];
    cost += merged;
    weights = weights.slice(2);
    weights.push(merged);
    weights.sort((a, b) => a - b);
  }
  return cost;
}

// --- Test Suite ---

/** Seeded PRNG (mulberry32) standing in for java.util.Random(seed). */
class SeededRandom {
  constructor(seed) {
    this.state = seed >>> 0;
  }
  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }
  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** Order-insensitive Map equality (Java Map.equals semantics). */
function mapsEqual(a, b) {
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

function mapToString(map) {
  return `{${Array.from(map, ([k, v]) => `${k}=${v}`).join(", ")}}`;
}

function prefixFree(codeMap) {
  const values = Array.from(codeMap.values());
  for (let i = 0; i < values.length; i++) {
    for (let j = 0; j < values.length; j++) {
      if (i !== j && values[j].startsWith(values[i])) {
        return false;
      }
    }
  }
  return true;
}

function totalCost(freqs, codes) {
  let cost = 0;
  for (const [ch, code] of codes) {
    cost += freqs.get(ch) * code.length;
  }
  return cost;
}

function freqMap(...pairs) {
  const map = new Map();
  for (let i = 0; i < pairs.length; i += 2) {
    map.set(pairs[i], pairs[i + 1]);
  }
  return map;
}

function sortedLengths(codes) {
  return Array.from(codes.values(), (code) => code.length).sort((a, b) => a - b);
}

function runTests() {
  const c = HuffmanNode.leaf("c");
  const a = HuffmanNode.leaf("a");
  const t = HuffmanNode.leaf("t");
  const s = HuffmanNode.leaf("s");
  const promptTree = HuffmanNode.node(
    HuffmanNode.node(HuffmanNode.node(c, null), a),
    HuffmanNode.node(t, HuffmanNode.node(null, s))
  );
  let codes = codesFromTree(promptTree);
  const promptCodes = new Map([["c", "000"], ["a", "01"], ["t", "10"], ["s", "111"]]);
  check(
    1,
    mapsEqual(codes, promptCodes) && encode("cats", codes) === "0000110111",
    `the prompt's tree encodes 'cats' as 0000110111 | Got: ${mapToString(codes)}`
  );

  const frequencies = freqMap("a", 45, "b", 13, "c", 12, "d", 16, "e", 9, "f", 5);
  codes = huffmanCodes(frequencies);
  const cost = totalCost(frequencies, codes);
  check(
    2,
    cost === 224 && cost === optimalCost(frequencies) && arraysEqual(sortedLengths(codes), [1, 3, 3, 3, 4, 4]),
    `the textbook example: total cost 224 and code lengths 1, 3, 3, 3, 4, 4 | Got: ${mapToString(codes)}`
  );

  let maxLen = 0;
  for (const code of codes.values()) {
    maxLen = Math.max(maxLen, code.length);
  }
  let kraftScaled = 0; // sum of 2^-len scaled by 2^maxLen, so the check is exact
  for (const code of codes.values()) {
    kraftScaled += 2 ** (maxLen - code.length);
  }
  check(
    3,
    prefixFree(codes) && kraftScaled === 2 ** maxLen,
    `no code is a prefix of another and the code space is exactly full (Kraft sum ${kraftScaled}/${2 ** maxLen})`
  );

  const text = "abacabadabacabaeabacabadabacabaf";
  const counts = new Map();
  for (const ch of text) {
    counts.set(ch, (counts.get(ch) || 0) + 1);
  }
  const bits = encode(text, huffmanCodes(counts));
  const ok = decode(bits, huffmanCodes(counts)) === text;
  check(4, ok, `encoding then decoding gives the text back (${bits.length} bits for ${text.length} characters)`);

  check(5, mapsEqual(huffmanCodes(freqMap("x", 7)), new Map([["x", "0"]])), "a single character still gets one bit");
  check(6, huffmanCodes(new Map()).size === 0, "no characters, no codes");

  codes = huffmanCodes(freqMap("p", 5, "q", 5, "r", 5, "s", 5));
  check(7, arraysEqual(sortedLengths(codes), [2, 2, 2, 2]), `four equal frequencies give four 2-bit codes | Got: ${mapToString(codes)}`);

  check(8, mapsEqual(huffmanCodes(frequencies), huffmanCodes(new Map(frequencies))), "the same input always gives the same codes");

  const zeroRaises = throwsError(() => huffmanCodes(freqMap("a", 0)), RangeError);
  check(9, zeroRaises, zeroRaises ? "non-positive frequency raises RangeError" : "zero frequency | Expected: RangeError");

  const rng = new SeededRandom(91);
  const bad = [];
  for (let round = 0; round < 300; round++) {
    const freqs = new Map();
    const size = 2 + rng.nextInt(8);
    for (let i = 0; i < size; i++) {
      freqs.set(String.fromCharCode(97 + i), 1 + rng.nextInt(30));
    }
    const randomCodes = huffmanCodes(freqs);
    const sameKeys = randomCodes.size === freqs.size && Array.from(randomCodes.keys()).every((k) => freqs.has(k));
    if (totalCost(freqs, randomCodes) !== optimalCost(freqs) || !prefixFree(randomCodes) || !sameKeys) {
      bad.push(freqs);
    }
  }
  check(
    10,
    bad.length === 0,
    `300 seeded random alphabets: prefix-free codes with the minimum possible total length | Bad: ${bad.length === 0 ? "[]" : mapToString(bad[0])}`
  );

  // Extras: decode/encode error handling (Java: IllegalArgumentException -> RangeError, NoSuchElementException -> NoSuchElementError).
  const decodeFails = throwsError(() => decode("0", new Map([["a", "00"], ["b", "01"]])), RangeError);
  const encodeFails = throwsError(() => encode("z", huffmanCodes(frequencies)), NoSuchElementError);
  check(
    11,
    decodeFails && encodeFails,
    "bits ending mid-code raise RangeError; an unknown character raises NoSuchElementError"
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
