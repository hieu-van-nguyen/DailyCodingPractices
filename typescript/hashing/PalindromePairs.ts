/*
 * This problem was asked by Airbnb.
 *
 * Given a list of words, find all pairs of unique indices such that the
 * concatenation of the two words is a palindrome.
 *
 * For example, given the list ["code", "edoc", "da", "d"], return
 * [(0, 1), (1, 0), (2, 3)]
 *
 * (Each pair is returned as a [i, j] array; the result list is sorted.)
 */

export {};

function isPalindrome(s: string): boolean {
  for (let i = 0, j = s.length - 1; i < j; i++, j--) {
    if (s.charAt(i) !== s.charAt(j)) {
      return false;
    }
  }
  return true;
}

function reverse(s: string): string {
  return s.split("").reverse().join("");
}

/**
 * Pairs are ordered: (i, j) means words[i] + words[j] is a palindrome, and both (0, 1) and (1, 0) are
 * reported when both orders work. The words are assumed distinct (a duplicate word would collapse in the
 * lookup table).
 *
 * For each word, try every split into (left, right). If `left` is itself a palindrome, then any
 * other word equal to reverse(right), placed before this word, completes a palindrome:
 * reverse(right) + left + right. Symmetrically, if `right` is a palindrome, a word equal to
 * reverse(left) placed after works: left + right + reverse(left). The lookup is a hash map from
 * word to index, so each candidate is O(1). Results are collected in a set keyed by i * 2^32 + j
 * (indices are small, so the key stays below 2^53), then sorted numerically and returned in order.
 *
 * Time Complexity: O(n * k^2), where k is the maximum word length
 * Space Complexity: O(n * k)
 */
function palindromePairs(words: string[]): number[][] {
  const indexOf = new Map<string, number>();
  for (let i = 0; i < words.length; i++) {
    indexOf.set(words[i], i);
  }
  const pairs = new Set<number>();

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    for (let cut = 0; cut <= word.length; cut++) {
      const left = word.substring(0, cut);
      const right = word.substring(cut);
      if (isPalindrome(left)) {
        const j = indexOf.get(reverse(right));
        if (j !== undefined && j !== i) {
          pairs.add(encode(j, i));
        }
      }
      if (isPalindrome(right)) {
        const j = indexOf.get(reverse(left));
        if (j !== undefined && j !== i) {
          pairs.add(encode(i, j));
        }
      }
    }
  }
  return decode(pairs);
}

/** Independent O(n^2 * k) oracle used only to cross-check small inputs. */
function palindromePairsBruteForce(words: string[]): number[][] {
  const pairs = new Set<number>();
  for (let i = 0; i < words.length; i++) {
    for (let j = 0; j < words.length; j++) {
      if (i !== j && isPalindrome(words[i] + words[j])) {
        pairs.add(encode(i, j));
      }
    }
  }
  return decode(pairs);
}

function encode(i: number, j: number): number {
  return i * 4294967296 + j;
}

function decode(pairs: Set<number>): number[][] {
  const sorted = [...pairs].sort((x, y) => x - y);
  return sorted.map((pair) => [Math.floor(pair / 4294967296), pair % 4294967296]);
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

function show(pairs: number[][]): string {
  return `[${pairs.map((p) => `(${p[0]}, ${p[1]})`).join(", ")}]`;
}

function main(): void {
  const inputs: string[][] = [
    ["code", "edoc", "da", "d"],
    [],
    ["a"],
    ["abc"],
    ["bat", "tab", "cat"],
    ["abcd", "dcba", "lls", "s", "sssll"],
    ["a", ""],               // the empty word pairs with any palindrome, both orders
    ["race", "car"],         // only one direction works: racecar, not carrace
  ];
  const expecteds = ["[(0, 1), (1, 0), (2, 3)]", "[]", "[]", "[]", "[(0, 1), (1, 0)]",
    "[(0, 1), (1, 0), (2, 4), (3, 2)]", "[(0, 1), (1, 0)]", "[(0, 1)]"];

  let number = 0;
  for (let i = 0; i < inputs.length; i++) {
    number++;
    const result = show(palindromePairs(inputs[i]));
    check(number, result === expecteds[i], `words=[${inputs[i].join(", ")}] | Expected: ${expecteds[i]}, Got: ${result}`);
  }

  number++;
  const rand = mulberry32(8);
  const nextInt = (n: number): number => Math.floor(rand() * n);
  let mismatches = 0;
  const alphabet = "ab";
  for (let round = 0; round < 300; round++) {
    const pool = new Set<string>();
    const draws = nextInt(9);
    for (let d = 0; d < draws; d++) {
      let sb = "";
      const length = nextInt(5);
      for (let c = 0; c < length; c++) {
        sb += alphabet.charAt(nextInt(alphabet.length));
      }
      pool.add(sb);
    }
    const words = [...pool];
    for (let i = words.length - 1; i > 0; i--) {   // Fisher-Yates shuffle
      const j = nextInt(i + 1);
      const tmp = words[i];
      words[i] = words[j];
      words[j] = tmp;
    }
    if (show(palindromePairs(words)) !== show(palindromePairsBruteForce(words))) {
      mismatches++;
    }
  }
  check(number, mismatches === 0, `300 seeded random distinct-word lists match the brute-force oracle | Mismatches: ${mismatches}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
