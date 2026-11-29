/*
 * This problem was asked by Dropbox.
 *
 * Given a string s and a list of words words, where each word is the same
 * length, find all starting indices of substrings in s that is a
 * concatenation of every word in words exactly once.
 *
 * For example, given s = "dogcatcatcodecatdog" and words = ["cat", "dog"],
 * return [0, 13], since "dogcat" starts at index 0 and "catdog" starts at
 * index 13.
 *
 * Given s = "barfoobazbitbyte" and words = ["dog", "cat"], return [] since
 * there are no substrings composed of "dog" and "cat" in s.
 *
 * The order of the indices does not matter.
 */

export {};

function countWords(words: readonly string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const word of words) {
    counts.set(word, (counts.get(word) ?? 0) + 1);
  }
  return counts;
}

function sameCounts(a: ReadonlyMap<string, number>, b: ReadonlyMap<string, number>): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const [key, value] of a) {
    if (b.get(key) !== value) {
      return false;
    }
  }
  return true;
}

/**
 * Let L be the common word length and m the number of words. A match is a window of length L * m that splits
 * into m consecutive L-sized chunks whose multiset equals `words`. Any start index falls into one of L
 * residue classes mod L, so slide a word-sized window separately within each class: add the word entering on
 * the right, and whenever a word is over-represented drop words from the left until it is fine again. When
 * the window holds exactly m valid words, record the start. Repeated words in `words` are handled by
 * counting multiplicities, and a word must be used exactly as many times as it appears.
 *
 * Returns the matching start indices in increasing order. An empty `words` list (or an empty
 * string) returns an empty list.
 *
 * Time Complexity: O(n * L) (each of the L offsets scans n / L words in O(L) each)
 * Space Complexity: O(m)
 */
function findConcatenations(s: string, words: readonly string[]): number[] {
  const results: number[] = [];
  if (words.length === 0 || s.length === 0) {
    return results;
  }

  const wordLen = (words[0] as string).length;
  const totalWords = words.length;
  const need = countWords(words);

  for (let offset = 0; offset < wordLen; offset++) {
    let left = offset;
    const window = new Map<string, number>();
    let matched = 0;
    for (let right = offset; right < s.length - wordLen + 1; right += wordLen) {
      const word = s.substring(right, right + wordLen);
      if (need.has(word)) {
        window.set(word, (window.get(word) ?? 0) + 1);
        matched++;
        while ((window.get(word) as number) > (need.get(word) as number)) {
          const dropped = s.substring(left, left + wordLen);
          window.set(dropped, (window.get(dropped) ?? 0) - 1);
          matched--;
          left += wordLen;
        }
        if (matched === totalWords) {
          results.push(left);
          const dropped = s.substring(left, left + wordLen);
          window.set(dropped, (window.get(dropped) ?? 0) - 1);
          matched--;
          left += wordLen;
        }
      } else {
        window.clear();
        matched = 0;
        left = right + wordLen;
      }
    }
  }

  results.sort((a, b) => a - b);
  return results;
}

/** Independent oracle: test every start by chunking and comparing multisets. */
function findConcatenationsBruteForce(s: string, words: readonly string[]): number[] {
  const results: number[] = [];
  if (words.length === 0 || s.length === 0) {
    return results;
  }
  const wordLen = (words[0] as string).length;
  const total = words.length;
  const need = countWords(words);
  for (let i = 0; i <= s.length - wordLen * total; i++) {
    const chunks: string[] = [];
    for (let k = 0; k < total; k++) {
      chunks.push(s.substring(i + k * wordLen, i + (k + 1) * wordLen));
    }
    if (sameCounts(countWords(chunks), need)) {
      results.push(i);
    }
  }
  return results;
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

function sameList(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const cases: [string, string[], number[]][] = [
    ["dogcatcatcodecatdog", ["cat", "dog"], [0, 13]],
    ["barfoobazbitbyte", ["dog", "cat"], []],
    ["barfoothefoobarman", ["foo", "bar"], [0, 9]],
    ["wordgoodgoodgoodbestword", ["word", "good", "best", "word"], []],
    ["wordgoodgoodgoodbestword", ["word", "good", "best", "good"], [8]],
    ["aaaa", ["aa", "aa"], [0]], // non-overlapping chunks only
    ["aaa", ["a", "a"], [0, 1]], // overlapping windows both count
    ["", ["a"], []],
    ["abc", [], []],
    ["lingmindraboofooowingdingbarrwingmonkeypoundcake", ["fooo", "barr", "wing", "ding", "wing"], [13]],
    ["catcat", ["cat", "dog"], []], // each word must be used exactly once
  ];
  let number = 0;
  for (const [s, words, expected] of cases) {
    number++;
    const result = findConcatenations(s, words);
    check(
      number,
      sameList(result, expected),
      `s="${s}", words=${fmt(words)} | Expected: ${fmt(expected)}, Got: ${fmt(result)}`,
    );
  }

  number++;
  const rng = mulberry32(4);
  const mismatches: string[] = [];
  for (let round = 0; round < 400; round++) {
    let s = "";
    const length = nextInt(rng, 15);
    for (let i = 0; i < length; i++) {
      s += rng() < 0.5 ? "a" : "b";
    }
    const wordLen = 1 + nextInt(rng, 2);
    const words: string[] = [];
    const count = 1 + nextInt(rng, 3);
    for (let w = 0; w < count; w++) {
      let word = "";
      for (let i = 0; i < wordLen; i++) {
        word += rng() < 0.5 ? "a" : "b";
      }
      words.push(word);
    }
    if (!sameList(findConcatenations(s, words), findConcatenationsBruteForce(s, words))) {
      mismatches.push(`${s} ${fmt(words)}`);
    }
  }
  check(
    number,
    mismatches.length === 0,
    "400 seeded random cases (repeated words included) match the oracle | " +
      `Mismatches: ${fmt(mismatches.slice(0, 2))}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
