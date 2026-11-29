/*
 * This problem was asked by Amazon.
 *
 * Given an integer k and a string s, find the length of the longest substring
 * that contains at most k distinct characters.
 *
 * For example, given s = "abcba" and k = 2, the longest substring with k
 * distinct characters is "bcb".
 *
 * This problem was asked by Google.
 *
 * A girl is walking along an apple orchard with a bag in each hand. She
 * likes to pick apples from each tree as she goes along, but is meticulous
 * about not putting different kinds of apples in the same bag.
 *
 * Given an input describing the types of apples she will pass on her path,
 * in order, determine the length of the longest portion of her path that
 * consists of just two types of apple trees.
 *
 * For example, given the input [2, 1, 2, 3, 3, 1, 3, 5], the longest
 * portion will involve types 1 and 3, with a length of four.
 *
 * (The orchard is the same problem with k = 2 and a list of tree types
 * instead of a string: the function only indexes and iterates, so any
 * list of items usable as Map keys works.)
 */

export {};

/**
 * Classic variable-size sliding window: expand the right edge, and while the window holds more than k
 * distinct items, shrink from the left until it's back within budget. Returns 0 when k is not positive or
 * the input is empty. Works on any list of items (the orchard version); the string overload treats each
 * UTF-16 char as an item.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(k) for the item-count window
 */
function longestSubstringKDistinctItems<T>(s: readonly T[], k: number): number {
  if (k <= 0 || s.length === 0) {
    return 0;
  }

  const counts = new Map<T, number>();
  let left = 0;
  let best = 0;

  for (let right = 0; right < s.length; right++) {
    const item = s[right] as T;
    counts.set(item, (counts.get(item) ?? 0) + 1);

    while (counts.size > k) {
      const leftItem = s[left] as T;
      const remaining = (counts.get(leftItem) ?? 0) - 1;
      if (remaining === 0) {
        counts.delete(leftItem);
      } else {
        counts.set(leftItem, remaining);
      }
      left++;
    }

    best = Math.max(best, right - left + 1);
  }

  return best;
}

/** The string version of the problem (each UTF-16 char is an item), or any list of items. */
function longestSubstringKDistinct<T>(s: string | readonly T[], k: number): number {
  if (typeof s === "string") {
    const chars: string[] = [];
    for (let i = 0; i < s.length; i++) {
      chars.push(s.charAt(i));
    }
    return longestSubstringKDistinctItems(chars, k);
  }
  return longestSubstringKDistinctItems(s, k);
}

// --- Test Suite ---

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function fmt(values: readonly unknown[]): string {
  return `[${values.join(", ")}]`;
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const strings = ["abcba", "aa", "", "abc", "eceba", "aaaa"];
  const ks = [2, 1, 2, 0, 2, 5];
  const expecteds = [3, 2, 0, 0, 3, 4]; // "bcb", "aa", -, -, "ece", k larger than distinct chars present

  let number = 0;
  for (let i = 0; i < strings.length; i++) {
    number++;
    const result = longestSubstringKDistinct(strings[i] as string, ks[i] as number);
    check(
      number,
      result === expecteds[i],
      `s: "${strings[i]}", k: ${ks[i]} | Expected: ${expecteds[i]}, Got: ${result}`,
    );
  }

  const orchards: number[][] = [
    [2, 1, 2, 3, 3, 1, 3, 5], // the prompt: trees 1 and 3
    [1, 2, 1],
    [0, 1, 2, 2],
    [1, 2, 3, 2, 2],
    [7],
    [],
  ];
  const orchardExpected = [4, 3, 3, 4, 1, 0];
  for (let i = 0; i < orchards.length; i++) {
    number++;
    const orchard = orchards[i] as number[];
    const result = longestSubstringKDistinct(orchard, 2);
    check(
      number,
      result === orchardExpected[i],
      `orchard ${fmt(orchard)}, k=2 | Expected: ${orchardExpected[i]}, Got: ${result}`,
    );
  }

  const rng = mulberry32(81);
  const bad: string[] = [];
  for (let round = 0; round < 500; round++) {
    const trees: number[] = [];
    const length = nextInt(rng, 13);
    for (let i = 0; i < length; i++) {
      trees.push(nextInt(rng, 5));
    }
    const k = 1 + nextInt(rng, 3);
    let expected = 0;
    for (let i = 0; i < trees.length; i++) {
      for (let j = i; j <= trees.length; j++) {
        if (new Set(trees.slice(i, j)).size <= k) {
          expected = Math.max(expected, j - i);
        }
      }
    }
    if (longestSubstringKDistinct(trees, k) !== expected) {
      bad.push(`${fmt(trees)} k=${k}`);
    }
  }
  number++;
  check(
    number,
    bad.length === 0,
    `500 seeded random orchards match checking every window | Bad: ${fmt(bad.slice(0, 2))}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
