/*
 * This problem was asked by Flexport.
 *
 * Given a string s, rearrange the characters so that any two adjacent characters are not the same. If this is not possible, return null.
 *
 * For example, if s = yyz then return yzy. If s = yyy then return null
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
 * Greedy with a max-heap of (remaining count, character). Repeatedly take the most frequent character that is
 * not the one just placed: pop the top, append it, and hold it back for one step (so it can't be chosen twice
 * in a row) before pushing it back with its count reduced. If the heap is empty while a character is still
 * held back with count left, the same character would have to be adjacent to itself: return null.
 * A rearrangement exists exactly when the most frequent character occurs at most ceil(n / 2) times, i.e.
 * count <= (n + 1) / 2; the greedy achieves it. Ties between characters are broken alphabetically so the
 * result is deterministic (for yyz it is yzy). Characters are UTF-16 units (as with Java's char).
 *
 * Time Complexity: O(n log k) for k distinct characters
 * Space Complexity: O(n)
 */
function reorganize(s: string): string | null {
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
  let held: [number, number] | null = null; // [count, char] of the last placed character
  while (!heap.isEmpty()) {
    const top = heap.poll() as [number, number];
    result.push(String.fromCharCode(top[1]));
    if (held !== null) {
      heap.add(held);
    }
    held = top[0] - 1 > 0 ? [top[0] - 1, top[1]] : null;
  }
  if (held !== null) {
    return null;
  }
  return result.join("");
}

function hasNoEqualNeighbours(text: string): boolean {
  for (let i = 1; i < text.length; i++) {
    if (text.charAt(i) === text.charAt(i - 1)) {
      return false;
    }
  }
  return true;
}

/** Independent oracle: try every distinct permutation. */
function canReorganizeByBruteForce(s: string): boolean {
  const counts: number[] = new Array(128).fill(0);
  for (let i = 0; i < s.length; i++) {
    counts[s.charCodeAt(i)]++;
  }
  return anyPermutationValid(counts, s.length, -1);
}

// Enumerates the distinct permutations (by letter counts), abandoning a branch as soon as it puts equal
// letters side by side; no valid permutation is ever skipped, so this is still an exhaustive search.
function anyPermutationValid(counts: number[], remaining: number, last: number): boolean {
  if (remaining === 0) {
    return true;
  }
  for (let c = 0; c < counts.length; c++) {
    if (counts[c] > 0 && c !== last) {
      counts[c]--;
      const found = anyPermutationValid(counts, remaining - 1, c);
      counts[c]++;
      if (found) {
        return true;
      }
    }
  }
  return false;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function sorted(text: string): string {
  return text.split("").sort().join("");
}

function quote(s: string | null): string {
  return s === null ? "null" : `'${s}'`;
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
  let result = reorganize("yyz");
  check(1, "yzy" === result, `prompt example: yyz -> yzy | Got: ${result}`);

  result = reorganize("yyy");
  check(2, result === null, `prompt example: yyy -> null | Got: ${result}`);

  const testCases: Array<[string, string | null]> = [["", ""], ["a", "a"], ["ab", "ab"], ["aab", "aba"], ["aaab", null],
    ["aabb", "abab"], ["aaabb", "ababa"], ["aaaaabbc", null], ["aaaabbc", "ababaca"]];
  let number = 2;
  for (const [input, expected] of testCases) {
    number++;
    result = reorganize(input);
    check(number, result === expected, `${quote(input)} | Expected: ${quote(expected)}, Got: ${quote(result)}`);
  }

  number++;
  const rng = mulberry32(171);
  const nextInt = (n: number): number => Math.floor(rng() * n);
  const bad: string[] = [];
  let solvable = 0;
  for (let round = 0; round < 1500; round++) {
    const alphabet = 1 + nextInt(4);
    const length = nextInt(8);
    let text = "";
    for (let i = 0; i < length; i++) {
      text += "abcd".charAt(nextInt(alphabet));
    }
    result = reorganize(text);
    const expected = canReorganizeByBruteForce(text);
    if (expected) {
      solvable++;
    }
    if ((result !== null) !== expected
      || (result !== null && (sorted(result) !== sorted(text) || !hasNoEqualNeighbours(result)))) {
      bad.push(text);
    }
  }
  check(number, bad.length === 0 && solvable > 300, "1500 seeded random strings: possible/impossible matches brute "
    + `force (${solvable} possible) and every answer is a valid rearrangement | Bad: [${bad.slice(0, 3).join(", ")}]`);

  number++;
  const text = "ab".repeat(50_000) + "c".repeat(49_999);
  result = reorganize(text);
  const ok = result !== null && sorted(result) === sorted(text) && hasNoEqualNeighbours(result);
  check(number, ok, "150000 characters on the feasibility boundary (a character filling every other slot) in "
    + "n log k");

  number++;
  check(number, reorganize("c".repeat(50_002) + "ab".repeat(25_000)) === null,
    "one character just over the limit (50002 of 100002) is impossible");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
