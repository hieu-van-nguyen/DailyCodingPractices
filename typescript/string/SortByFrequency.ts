/*
 * This problem was asked by Twitter.
 *
 * Given a string, sort it in decreasing order based on the frequency of characters. If there are multiple possible solutions, return any of them.
 *
 * For example, given the string tweet, return tteew. eettw would also be acceptable
 *
 * This problem was asked by Twitter.
 *
 * Given a string, sort it in decreasing order based on the frequency of characters. If there are multiple possible solutions, return any of them.
 *
 * For example, given the string tweet, return tteew. eettw would also be acceptable
 */

export {};

function countCodePoints(s: string): Map<number, number> {
  const counts = new Map<number, number>(); // insertion order = first appearance
  for (const ch of s) {
    const cp = ch.codePointAt(0) as number;
    counts.set(cp, (counts.get(cp) ?? 0) + 1);
  }
  return counts;
}

/**
 * Count the characters (Unicode code points), then write each character repeated by its count, most frequent
 * first. Equal counts are ordered by first appearance in the input (the prompt allows any order), which makes
 * the output deterministic: "tweet" -> "tteew" (t and e both occur twice, t came first). All copies of a
 * character stay together, as in the prompt's examples.
 *
 * Time Complexity: O(n + k log k) for k distinct characters
 * Space Complexity: O(n)
 */
function sortByFrequency(s: string): string {
  const counts = countCodePoints(s); // insertion order = first appearance
  const ordered: number[] = [...counts.keys()];
  // Array.prototype.sort is stable: ties keep first-appearance order
  ordered.sort((a, b) => (counts.get(b) as number) - (counts.get(a) as number));
  const parts: string[] = [];
  for (const cp of ordered) {
    parts.push(String.fromCodePoint(cp).repeat(counts.get(cp) as number));
  }
  return parts.join("");
}

function sortedCodePoints(s: string): number[] {
  const out: number[] = [];
  for (const ch of s) {
    out.push(ch.codePointAt(0) as number);
  }
  return out.sort((x, y) => x - y);
}

/** True if result is a rearrangement of original with each character's copies together and counts never increasing. */
function isValidFrequencySort(original: string, result: string): boolean {
  const a = sortedCodePoints(original);
  const b = sortedCodePoints(result);
  if (a.length !== b.length || a.some((v, idx) => v !== b[idx])) {
    return false;
  }
  const counts = countCodePoints(original);
  const groups: number[] = [];
  for (const ch of result) {
    const cp = ch.codePointAt(0) as number;
    if (groups.length === 0 || groups[groups.length - 1] !== cp) {
      groups.push(cp);
    }
  }
  if (groups.length !== counts.size) {
    return false;
  }
  for (let i = 0; i + 1 < groups.length; i++) {
    if ((counts.get(groups[i]) as number) < (counts.get(groups[i + 1]) as number)) {
      return false;
    }
  }
  return true;
}

// --- Seeded random (the stream differs from java.util.Random) ---

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  let result = sortByFrequency("tweet");
  check(1, result === "tteew", `prompt example: tweet -> tteew | Got: ${result}`);

  check(
    2,
    isValidFrequencySort("tweet", "tteew") &&
      isValidFrequencySort("tweet", "eettw") &&
      !isValidFrequencySort("tweet", "tewet") &&
      !isValidFrequencySort("tweet", "wtteee"),
    "sanity check of the validator (the prompt's two answers are valid; split groups and wrong letters are not)",
  );

  const cases: string[][] = [
    ["", ""],
    ["a", "a"],
    ["aab", "aab"],
    ["baa", "aab"],
    ["abc", "abc"],
    ["cccaaa", "cccaaa"],
    ["Aabb", "bbAa"],
    ["112233", "112233"],
    ["mississippi", "iiiissssppm"],
  ];
  let testNumber = 2;
  for (const c of cases) {
    testNumber++;
    result = sortByFrequency(c[0]);
    check(
      testNumber,
      result === c[1] && isValidFrequencySort(c[0], result),
      `'${c[0]}' | Expected: '${c[1]}', Got: '${result}'`,
    );
  }

  testNumber++;
  const rng = mulberry32(189);
  const alphabet = "abcdeAB 1";
  const bad: string[] = [];
  for (let round = 0; round < 2000; round++) {
    let text = "";
    const length = nextInt(rng, 31);
    for (let i = 0; i < length; i++) {
      text += alphabet.charAt(nextInt(rng, alphabet.length));
    }
    if (!isValidFrequencySort(text, sortByFrequency(text))) {
      bad.push(text);
    }
  }
  check(
    testNumber,
    bad.length === 0,
    `2000 seeded random strings give a valid frequency ordering | Bad: [${bad.slice(0, 2).join(", ")}]`,
  );

  testNumber++;
  const bigParts: string[] = [];
  for (let rep = 0; rep < 400; rep++) {
    for (let i = 0; i < 26; i++) {
      bigParts.push(String.fromCharCode(97 + i).repeat(i + 1));
    }
  }
  const text = bigParts.join("");
  result = sortByFrequency(text);
  check(
    testNumber,
    isValidFrequencySort(text, result) && result.charAt(0) === "z",
    `${text.length} characters in O(n + k log k)`,
  );

  testNumber++;
  const emoji = "a\uD83D\uDE00\uD83D\uDE00b";
  const sorted = sortByFrequency(emoji);
  check(
    testNumber,
    sorted === "\uD83D\uDE00\uD83D\uDE00ab" && isValidFrequencySort(emoji, sorted),
    "characters outside the BMP (surrogate pairs) are kept whole",
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
