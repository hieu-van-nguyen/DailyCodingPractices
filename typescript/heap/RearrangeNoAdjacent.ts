/*
 * This problem was asked by IBM.
 *
 * Given a string with repeated characters, rearrange the string so that no
 * two adjacent characters are the same. If this is not possible, return
 * null.
 *
 * For example, given "aaabbc", you could return "ababac". Given "aaab",
 * return null
 */

export {};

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

/**
 * Greedy with a max-heap of (remaining count, character). Each step takes the most frequent character that is
 * not the one just placed: pop the top, append it, and hold it OUT of the heap for one step so it cannot be
 * chosen twice in a row; the character held from the previous step goes back in. Always spending the most
 * frequent letter first keeps the remaining counts as even as possible, so a valid arrangement is found
 * exactly when one exists. If the heap is empty while a held character still has copies left, only that
 * character remains and it would have to sit next to itself, so the answer is null.
 *
 * Ties between equal counts are broken alphabetically, which gives the prompt's "ababac" for "aaabbc".
 * Characters are UTF-16 units (as with Java's char); the null input is not allowed.
 *
 * Time Complexity: O(n log k) for k distinct characters
 * Space Complexity: O(k)
 */
function rearrangeNoAdjacent(s: string): string | null {
  const counts = new Map<number, number>();
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  // Entries are [count, char]: larger count first, then smaller char first.
  const heap = new PriorityQueue<[number, number]>((x, y) => (x[0] !== y[0] ? y[0] - x[0] : x[1] - y[1]));
  for (const [ch, count] of counts) {
    heap.add([count, ch]);
  }

  const result: string[] = [];
  let held: [number, number] | null = null; // [count, char] skipped this step
  while (!heap.isEmpty() || held !== null) {
    if (heap.isEmpty()) {
      return null; // only the held character is left
    }
    const top = heap.poll() as [number, number];
    result.push(String.fromCharCode(top[1]));
    if (held !== null) {
      heap.add(held);
    }
    held = top[0] - 1 > 0 ? [top[0] - 1, top[1]] : null;
  }
  return result.join("");
}

/** Independent feasibility rule: the most common character may fill at most every other slot. */
function canRearrange(s: string): boolean {
  if (s.length === 0) {
    return true;
  }
  const counts = new Map<string, number>();
  let max = 0;
  for (const c of s) {
    const n = (counts.get(c) ?? 0) + 1;
    counts.set(c, n);
    max = Math.max(max, n);
  }
  return max <= Math.trunc((s.length + 1) / 2);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function noEqualNeighbours(text: string): boolean {
  for (let i = 1; i < text.length; i++) {
    if (text.charAt(i) === text.charAt(i - 1)) {
      return false;
    }
  }
  return true;
}

function sorted(text: string): string {
  return text.split("").sort().join("");
}

function valid(original: string, result: string): boolean {
  return sorted(result) === sorted(original) && noEqualNeighbours(result);
}

/** Exhaustive search over the distinct permutations of s (counts-based; adjacency checked as they are built). */
function existsByPermutations(s: string): boolean {
  const counts: number[] = new Array(128).fill(0);
  for (let i = 0; i < s.length; i++) {
    counts[s.charCodeAt(i)]++;
  }
  return search(counts, s.length, -1);
}

function search(counts: number[], remaining: number, last: number): boolean {
  if (remaining === 0) {
    return true;
  }
  for (let c = 0; c < counts.length; c++) {
    if (counts[c] > 0 && c !== last) {
      counts[c]--;
      const found = search(counts, remaining - 1, c);
      counts[c]++;
      if (found) {
        return true;
      }
    }
  }
  return false;
}

/** Java List.toString style: [a, b]. */
function fmtList(items: string[]): string {
  return `[${items.join(", ")}]`;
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
  let result = rearrangeNoAdjacent("aaabbc");
  check(1, "ababac" === result, `prompt example | Expected: ababac, Got: ${result}`);

  result = rearrangeNoAdjacent("aaab");
  check(2, result === null, `prompt example, impossible | Expected: null, Got: ${result}`);

  check(3, "" === rearrangeNoAdjacent(""), "empty string");
  check(4, "a" === rearrangeNoAdjacent("a"), "single character");
  check(5, rearrangeNoAdjacent("aa") === null, "two equal characters | Expected: null");

  result = rearrangeNoAdjacent("aab");
  check(6, "aba" === result, `the tightest possible fit | Expected: aba, Got: ${result}`);

  result = rearrangeNoAdjacent("abcabc");
  check(7, result !== null && valid("abcabc", result), `already balanced | Got: ${result}`);

  let bad: string[] = [];
  for (const letters of ["ab", "abc"]) {
    for (let length = 0; length < 8; length++) {
      const total = Math.round(Math.pow(letters.length, length));
      for (let code = 0; code < total; code++) {
        let s = "";
        let rest = code;
        for (let i = 0; i < length; i++) {
          s += letters.charAt(rest % letters.length);
          rest = Math.trunc(rest / letters.length);
        }
        const r = rearrangeNoAdjacent(s);
        const exists = existsByPermutations(s);
        if (exists !== (r !== null) || (r !== null && !valid(s, r))) {
          bad.push(s);
        }
      }
    }
  }
  check(8, bad.length === 0, "every string up to length 7 over 'ab' and 'abc' agrees with an exhaustive search over "
    + `permutations | Bad: ${fmtList(bad.slice(0, 3))}`);

  const rng = mulberry32(51);
  const nextInt = (n: number): number => Math.floor(rng() * n);
  bad = [];
  let possible = 0;
  for (let round = 0; round < 500; round++) {
    let s = "";
    const length = nextInt(31);
    for (let i = 0; i < length; i++) {
      s += "abcde".charAt(nextInt(5));
    }
    const r = rearrangeNoAdjacent(s);
    if (r !== null) {
      possible++;
    }
    if ((r !== null) !== canRearrange(s) || (r !== null && !valid(s, r))) {
      bad.push(s);
    }
  }
  check(9, bad.length === 0, `500 seeded random strings agree with the max-count <= ceil(n/2) rule (${possible}`
    + ` possible) | Bad: ${fmtList(bad.slice(0, 3))}`);

  // Large input on the feasibility boundary.
  let big = "";
  for (let i = 0; i < 100_000; i++) {
    big += i % 2 === 0 ? "a" : "b";
  }
  big += "c".repeat(99_999);
  const bigResult = rearrangeNoAdjacent(big);
  check(10, bigResult !== null && valid(big, bigResult),
    "199999 characters near the feasibility boundary are rearranged validly");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
