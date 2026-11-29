/*
 * This problem was asked by Robinhood.
 *
 * Given an array of strings, group anagrams together.
 *
 * For example, given the following array:
 *
 * ["eat", "ate", "apt", "pat", "tea", "now"]
 *
 * Return:
 *
 * [["eat", "ate", "tea"],
 *  ["apt", "pat"],
 *  ["now"]]
 */

export {};

function codePointsOf(word: string): number[] {
  return Array.from(word, (ch) => ch.codePointAt(0) as number);
}

/**
 * Two words are anagrams exactly when they have the same letters in some order, i.e. the same sorted
 * letters. Use the sorted letters as a map key and collect words under it. A Map keeps insertion
 * order, so groups appear in the order their first word appeared and words inside a group keep input order:
 * for the prompt's list this reproduces its answer exactly. Repeated words are kept (each occurrence is
 * listed). Matching is case sensitive. Letters are Unicode code points.
 *
 * Time Complexity: O(n * k log k) for n words of length up to k
 * Space Complexity: O(n * k)
 */
function groupAnagrams(words: string[]): string[][] {
  const groups = new Map<string, string[]>();
  for (const word of words) {
    const key = String.fromCodePoint(...codePointsOf(word).sort((a, b) => a - b));
    const group = groups.get(key);
    if (group === undefined) {
      groups.set(key, [word]);
    } else {
      group.push(word);
    }
  }
  return [...groups.values()];
}

/**
 * Same grouping with an O(k) key per word instead of sorting: a map of letter counts (for any characters, the
 * code point to count pairs listed in code point order). Used as the independent check.
 */
function groupAnagramsByCounts(words: string[]): string[][] {
  const groups = new Map<string, string[]>();
  for (const word of words) {
    const counts = new Map<number, number>();
    for (const cp of codePointsOf(word)) {
      counts.set(cp, (counts.get(cp) ?? 0) + 1);
    }
    const key = [...counts.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([cp, n]) => `${cp}:${n}`)
      .join(",");
    const group = groups.get(key);
    if (group === undefined) {
      groups.set(key, [word]);
    } else {
      group.push(word);
    }
  }
  return [...groups.values()];
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function sortedLetters(word: string): string {
  return word.split("").sort().join("");
}

function listEqual(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function groupsEqual(a: string[][], b: string[][]): boolean {
  return a.length === b.length && a.every((x, i) => listEqual(x, b[i]));
}

/** Java List.toString style: [a, b] and [[a, b], [c]]. */
function fmt(value: string | string[] | string[][]): string {
  if (typeof value === "string") {
    return value;
  }
  return `[${(value as (string | string[])[]).map((x) => fmt(x)).join(", ")}]`;
}

/** Seeded PRNG returning values in [0, 1). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function main(): void {
  const words = ["eat", "ate", "apt", "pat", "tea", "now"];
  let result = groupAnagrams(words);
  check(1, groupsEqual(result, [["eat", "ate", "tea"], ["apt", "pat"], ["now"]]), `prompt example | Got: ${fmt(result)}`);

  const itemsList: string[][] = [[], ["a"], ["", ""], ["ab", "ba", "ab"], ["abc", "abd"], ["Ab", "bA", "ab"], ["aab", "aba", "abb"]];
  const expecteds: string[][][] = [
    [],
    [["a"]],
    [["", ""]],
    [["ab", "ba", "ab"]],
    [["abc"], ["abd"]],
    [["Ab", "bA"], ["ab"]],
    [["aab", "aba"], ["abb"]],
  ];
  let testNumber = 1;
  for (let i = 0; i < itemsList.length; i++) {
    testNumber++;
    const items = itemsList[i];
    const expected = expecteds[i];
    result = groupAnagrams(items);
    check(
      testNumber,
      groupsEqual(result, expected) && groupsEqual(expected, groupAnagramsByCounts(items)),
      `${fmt(items)} | Expected: ${fmt(expected)}, Got: ${fmt(result)}`,
    );
  }

  testNumber++;
  const rng = mulberry32(195);
  const bad: string[][] = [];
  for (let round = 0; round < 1500; round++) {
    const items: string[] = [];
    const count = nextInt(rng, 13);
    for (let w = 0; w < count; w++) {
      let word = "";
      const length = nextInt(rng, 5);
      for (let c = 0; c < length; c++) {
        word += "abc".charAt(nextInt(rng, 3));
      }
      items.push(word);
    }
    result = groupAnagrams(items);
    const flat: string[] = [];
    let sameGroupOk = true;
    const keys = new Set<string>();
    for (const group of result) {
      flat.push(...group);
      for (const w of group) {
        sameGroupOk = sameGroupOk && sortedLetters(w) === sortedLetters(group[0]);
      }
      keys.add(sortedLetters(group[0]));
    }
    const sortedItems = [...items];
    flat.sort();
    sortedItems.sort();
    const distinctGroupsOk = keys.size === result.length;
    if (!groupsEqual(result, groupAnagramsByCounts(items)) || !listEqual(flat, sortedItems) || !sameGroupOk || !distinctGroupsOk) {
      bad.push(items);
    }
  }
  check(
    testNumber,
    bad.length === 0,
    "1500 seeded random word lists: every word appears once, each group holds " +
      "true anagrams, no two groups are anagrams of each other, and the count-key method agrees | Bad: " +
      fmt(bad.slice(0, 1)),
  );

  testNumber++;
  const many: string[] = [];
  for (let i = 0; i < 50_000; i++) {
    const letters = "abcdefghij".split("");
    const shuffleRng = mulberry32(i % 500);
    for (let j = letters.length - 1; j > 0; j--) {
      const k = nextInt(shuffleRng, j + 1);
      [letters[j], letters[k]] = [letters[k], letters[j]];
    }
    many.push(letters.slice(0, 6).join(""));
  }
  let placed = 0;
  for (const group of groupAnagrams(many)) {
    placed += group.length;
  }
  check(testNumber, placed === 50_000, "50000 words are all placed");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
