/*
 * This problem was asked by Pivotal.
 *
 * A step word is formed by taking a given word, adding a letter, and
 * anagramming the result. For example, starting with the word "APPLE", you
 * can add an "A" and anagram to get "APPEAL".
 *
 * Given a dictionary of words and an input word, create a function that
 * returns all valid step words.
 */

export {};

/** Code points of `s` lower-cased (Java: s.toLowerCase(Locale.ROOT).codePoints()). */
function codePointsOf(s: string): number[] {
  return [...s.toLowerCase()].map((ch) => ch.codePointAt(0) as number);
}

function codePointCount(s: string): number {
  return [...s].length;
}

function letterCounts(s: string): Map<number, number> {
  const counts = new Map<number, number>();
  for (const cp of codePointsOf(s)) {
    counts.set(cp, (counts.get(cp) ?? 0) + 1);
  }
  return counts;
}

/**
 * A dictionary word is a step word of `word` exactly when it is one letter longer and its multiset of
 * letters contains all of the input's letters plus one extra. Compare letter counts rather than trying
 * every added letter and every anagram: subtracting the input's counts from the candidate's must leave
 * exactly one letter, and the input must have nothing left over. An anagram may be the identity
 * arrangement, so "APPLES" (APPLE plus S, in order) counts.
 *
 * Matching is case-insensitive; words are returned as spelled in the dictionary, in dictionary order,
 * without duplicates.
 *
 * Time Complexity: O(D * L) for D dictionary words of length about L
 * Space Complexity: O(alphabet) per comparison
 */
function stepWords(dictionary: string[], word: string): string[] {
  const target = letterCounts(word);
  const size = codePointCount(word) + 1;
  const found: string[] = [];
  const seen = new Set<string>();
  for (const candidate of dictionary) {
    if (codePointCount(candidate) !== size || seen.has(candidate)) {
      continue;
    }
    const counts = letterCounts(candidate);
    let targetCovered = true;                          // target - counts is empty
    for (const [key, value] of target) {
      if ((counts.get(key) ?? 0) < value) {
        targetCovered = false;
        break;
      }
    }
    let extra = 0;                                     // sum of (counts - target)
    for (const [key, value] of counts) {
      extra += Math.max(0, value - (target.get(key) ?? 0));
    }
    if (targetCovered && extra === 1) {
      found.push(candidate);
      seen.add(candidate);
    }
  }
  return found;
}

function sortedLetters(s: string): string {
  const codePoints = codePointsOf(s).sort((x, y) => x - y);
  return String.fromCodePoint(...codePoints);
}

/** Independent oracle: add each letter a-z to the word, sort the letters, and compare with sorted dictionary words. */
function stepWordsByTryingLetters(dictionary: string[], word: string): string[] {
  const reachable = new Set<string>();
  for (let code = "a".charCodeAt(0); code <= "z".charCodeAt(0); code++) {
    reachable.add(sortedLetters(word.toLowerCase() + String.fromCharCode(code)));
  }
  const found: string[] = [];
  const seen = new Set<string>();
  for (const candidate of dictionary) {
    if (reachable.has(sortedLetters(candidate))
        && codePointCount(candidate) === codePointCount(word) + 1
        && !seen.has(candidate)) {
      found.push(candidate);
      seen.add(candidate);
    }
  }
  return found;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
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

/** Java List.toString() style: [a, b]. */
function fmt(items: string[]): string {
  return `[${items.join(", ")}]`;
}

function sameList(x: string[], y: string[]): boolean {
  return x.length === y.length && x.every((item, i) => item === y[i]);
}

function main(): void {
  const dictionary = ["APPEAL", "APPLES", "APPLE", "LAPPED", "PAPALE", "ORANGE", "PEAL", "PAPERS", "APPLY"];
  let result = stepWords(dictionary, "APPLE");
  const expected = ["APPEAL", "APPLES", "LAPPED", "PAPALE"];
  check(1, sameList(result, expected), `prompt word APPLE (APPEAL = APPLE + A) | Expected: ${fmt(expected)}, Got: ${fmt(result)}`);

  result = stepWords(["ABC", "ABCD", "ABDC", "XBCD", "ABCDE"], "ABC");
  check(2, sameList(result, ["ABCD", "ABDC"]), `same letters plus D, in any order | Got: ${fmt(result)}`);

  check(3, stepWords(dictionary, "ZZZZ").length === 0, "no step words");
  check(4, stepWords([], "APPLE").length === 0, "empty dictionary");

  result = stepWords(["aa", "ab", "ba"], "a");
  check(5, sameList(result, ["aa", "ab", "ba"]), `a one-letter word | Got: ${fmt(result)}`);

  result = stepWords(["Apples", "APPLES", "apples"], "apple");
  check(6, sameList(result, ["Apples", "APPLES", "apples"]), `case-insensitive, original spelling kept | Got: ${fmt(result)}`);

  result = stepWords(["APPLES", "APPLES"], "APPLE");
  check(7, sameList(result, ["APPLES"]), `duplicates in the dictionary appear once | Got: ${fmt(result)}`);

  const ok = sameList(stepWords(["ABB"], "AB"), ["ABB"]) && sameList(stepWords(["AAB"], "AB"), ["AAB"])
      && stepWords(["ABC"], "AA").length === 0;
  check(8, ok, "repeated letters need the right counts (ABB from AB, but not ABC from AA)");

  const rand = mulberry32(94);
  const nextInt = (n: number): number => Math.floor(rand() * n);
  let bad = 0;
  for (let round = 0; round < 500; round++) {
    let word = "";
    const length = nextInt(4) + 1;
    for (let i = 0; i < length; i++) {
      word += "abc".charAt(nextInt(3));
    }
    const words: string[] = [];
    for (let w = 0; w < 12; w++) {
      let candidate = "";
      const candidateLength = nextInt(6) + 1;
      for (let i = 0; i < candidateLength; i++) {
        candidate += "abcd".charAt(nextInt(4));
      }
      words.push(candidate);
    }
    if (!sameList(stepWords(words, word), stepWordsByTryingLetters(words, word))) {
      bad++;
    }
  }
  check(9, bad === 0, `500 seeded random cases match the add-a-letter-and-sort oracle | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
