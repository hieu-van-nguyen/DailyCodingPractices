/*
 * This problem was asked by Google.
 *
 * Given a string, split it into as few strings as possible such that each
 * string is a palindrome.
 *
 * For example, given the input string racecarannakayak, return
 * ["racecar", "anna", "kayak"].
 *
 * Given the input string abc, return ["a", "b", "c"]
 */

export {};

/**
 * Two-stage DP.
 * 1. isPal[j][i] says whether s[j..i) is a palindrome, filled from the inside out: s[j..i) is one when its
 *    end characters match and its interior s[j+1..i-1) is one (or has length <= 1).
 * 2. best[i] = fewest pieces for the prefix s[0..i), taken over every split point j with s[j..i) a
 *    palindrome: best[i] = best[j] + 1. previous[i] remembers the chosen j so the pieces can be rebuilt
 *    by walking back from the end.
 *
 * Ties are broken toward the earliest split point j (a longer last piece), so the result is deterministic;
 * the number of pieces is always minimal. An empty string gives an empty list.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n^2) for the palindrome table
 */
function minPalindromePartition(s: string): string[] {
  const n: number = s.length;
  if (n === 0) {
    return [];
  }

  const isPal: boolean[][] = [];
  for (let i = 0; i <= n; i++) {
    isPal.push(new Array<boolean>(n + 1).fill(false));
  }
  for (let i = 0; i <= n; i++) {
    isPal[i][i] = true;                       // empty slice
  }
  for (let length = 1; length <= n; length++) {
    for (let j = 0; j + length <= n; j++) {
      const i: number = j + length;
      if (length === 1) {
        isPal[j][i] = true;
      } else {
        isPal[j][i] = s.charAt(j) === s.charAt(i - 1) && isPal[j + 1][i - 1];
      }
    }
  }

  const best: number[] = new Array<number>(n + 1).fill(n + 1);   // n + 1 = "not reached yet" (n pieces is a real answer, e.g. "abc")
  best[0] = 0;
  const previous: number[] = new Array<number>(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    for (let j = 0; j < i; j++) {
      if (isPal[j][i] && best[j] + 1 < best[i]) {
        best[i] = best[j] + 1;
        previous[i] = j;
      }
    }
  }

  const pieces: string[] = [];
  let i: number = n;
  while (i > 0) {
    pieces.push(s.substring(previous[i], i));
    i = previous[i];
  }
  pieces.reverse();
  return pieces;
}

/** Independent oracle: exhaustively try every first palindrome piece. */
function minPiecesBruteForce(s: string): number {
  if (s.length === 0) {
    return 0;
  }
  let best: number = Number.MAX_SAFE_INTEGER;
  for (let k = 1; k <= s.length; k++) {
    if (isPalindrome(s.substring(0, k))) {
      best = Math.min(best, 1 + minPiecesBruteForce(s.substring(k)));
    }
  }
  return best;
}

function isPalindrome(text: string): boolean {
  return text.split("").reverse().join("") === text;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Small seeded PRNG (the stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a: number = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t: number = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

/** Java List.toString(): [a, b, c]. */
function fmt(list: readonly string[]): string {
  return `[${list.join(", ")}]`;
}

function sameList(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function valid(s: string, pieces: readonly string[]): boolean {
  if (pieces.join("") !== s) {
    return false;
  }
  for (const piece of pieces) {
    if (piece.length === 0 || !isPalindrome(piece)) {
      return false;
    }
  }
  return true;
}

function main(): void {
  let result: string[] = minPalindromePartition("racecarannakayak");
  check(1, sameList(result, ["racecar", "anna", "kayak"]),
    `prompt example | Expected: [racecar, anna, kayak], Got: ${fmt(result)}`);

  result = minPalindromePartition("abc");
  check(2, sameList(result, ["a", "b", "c"]), `no palindromes longer than 1 | Expected: [a, b, c], Got: ${fmt(result)}`);

  check(3, minPalindromePartition("").length === 0, "empty string");
  check(4, sameList(minPalindromePartition("a"), ["a"]), "single character");

  result = minPalindromePartition("level");
  check(5, sameList(result, ["level"]), `whole string is a palindrome | Got: ${fmt(result)}`);

  result = minPalindromePartition("aab");
  check(6, sameList(result, ["aa", "b"]), `Expected: [aa, b], Got: ${fmt(result)}`);

  let s = "abacdc";                // "aba" + "cdc" = 2
  result = minPalindromePartition(s);
  check(7, valid(s, result) && result.length === 2, `two palindromes | Got: ${fmt(result)}`);

  s = "abbaabc";                      // minimality is verified by the oracle
  result = minPalindromePartition(s);
  const ok: boolean = valid(s, result) && result.length === minPiecesBruteForce(s);
  check(8, ok, `"${s}" is minimal and valid | Got: ${fmt(result)}`);

  const rng: () => number = mulberry32(8);
  const alphabet = "abc";
  const bad: string[] = [];
  for (let round = 0; round < 500; round++) {
    let sb = "";
    for (let i = nextInt(rng, 12); i > 0; i--) {
      sb += alphabet.charAt(nextInt(rng, alphabet.length));
    }
    s = sb;
    const pieces: string[] = minPalindromePartition(s);
    if (!valid(s, pieces) || pieces.length !== minPiecesBruteForce(s)) {
      bad.push(`${s} -> ${fmt(pieces)}`);
    }
  }
  check(9, bad.length === 0, `500 seeded random strings: valid pieces and minimal count match the oracle | Bad: ${fmt(bad.slice(0, Math.min(2, bad.length)))}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
