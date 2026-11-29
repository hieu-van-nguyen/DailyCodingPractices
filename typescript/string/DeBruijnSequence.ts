/*
 * This problem was asked by LinkedIn.
 *
 * Given a set of characters C and an integer k, a De Bruijn sequence is a
 * cyclic sequence in which every possible k-length string of characters in C
 * occurs exactly once.
 *
 * For example, suppose C = {0, 1} and k = 3. Then our sequence should
 * contain the substrings {'000', '001', '010', '011', '100', '101', '110',
 * '111'}, and one possible solution would be 00010111.
 *
 * Create an algorithm that finds a De Bruijn sequence.
 */

export {};

/**
 * The classic recursive construction from Lyndon words (the Fredricksen-Kessler-Maiorana algorithm). The
 * sequence is the concatenation, in lexicographic order, of every Lyndon word (a word strictly smaller than
 * all of its rotations) whose length divides k. The recursion below generates exactly those words:
 * `work[1..t]` is the word under construction, `period` the length of the Lyndon prefix it
 * repeats, and a full-length word is emitted only when its period divides k. The result has length
 * |alphabet|^k and, read cyclically, contains each possible k-letter word exactly once.
 *
 * `alphabet` is a string of single characters (duplicates are ignored; the characters are used in
 * sorted order), and k >= 1 (Error for an empty alphabet or k < 1). Returns the
 * sequence as a string. For "01" and k = 3 this is exactly the prompt's 00010111.
 *
 * Time Complexity: O(|alphabet|^k) to produce the output
 * Space Complexity: O(k) recursion plus the output
 */
function deBruijn(alphabet: string, k: number): string {
  // Distinct UTF-16 code units in code-unit order (Java TreeSet<Character>).
  const symbols: string[] = [...new Set(alphabet.split(""))].sort();
  if (symbols.length === 0) {
    throw new Error("alphabet must not be empty");
  }
  if (k < 1) {
    throw new Error("k must be at least 1");
  }

  const work: number[] = new Array<number>(symbols.length * k + 1).fill(0);
  const sequence: string[] = [];
  build(1, 1, k, symbols, work, sequence);
  return sequence.join("");
}

function build(t: number, period: number, k: number, symbols: string[], work: number[], sequence: string[]): void {
  if (t > k) {
    if (k % period === 0) {
      for (let i = 1; i <= period; i++) {
        sequence.push(symbols[work[i]]);
      }
    }
    return;
  }
  work[t] = work[t - period];
  build(t + 1, period, k, symbols, work, sequence);
  for (let symbol = work[t - period] + 1; symbol < symbols.length; symbol++) {
    work[t] = symbol;
    build(t + 1, t, k, symbols, work, sequence);
  }
}

/** Independent check: every cyclic window of length k is distinct, and there are |alphabet|^k of them. */
function coversEveryWordOnce(sequence: string, alphabet: string, k: number): boolean {
  const letters = new Set<string>(alphabet.split(""));
  // Values stay far below 2^53 for the sizes used here, so number is exact.
  let expected = 1;
  for (let i = 0; i < k; i++) {
    expected *= letters.size;
  }
  const length = sequence.length;
  if (length !== expected) {
    return false;
  }
  const windows = new Set<string>();
  for (let i = 0; i < length; i++) {
    let window = "";
    for (let j = 0; j < k; j++) {
      const c = sequence.charAt((i + j) % length);
      if (!letters.has(c)) {
        return false;
      }
      window += c;
    }
    windows.add(window);
  }
  return windows.size === expected;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function throwsIllegalArgument(alphabet: string, k: number): boolean {
  try {
    deBruijn(alphabet, k);
    return false;
  } catch (e: unknown) {
    return e instanceof Error;
  }
}

function main(): void {
  let result = deBruijn("01", 3);
  check(1, result === "00010111", `prompt example | Expected: 00010111, Got: ${result}`);

  result = deBruijn("01", 1);
  check(2, result === "01", `k = 1 lists the alphabet | Got: ${result}`);

  result = deBruijn("ab", 2);
  check(3, result === "aabb", `two letters, k = 2 | Got: ${result}`);

  result = deBruijn("a", 4);
  check(4, result === "a" && coversEveryWordOnce(result, "a", 4), `a one-letter alphabet | Got: ${result}`);

  result = deBruijn("cba", 2);
  const ok = result === deBruijn("abc", 2) && coversEveryWordOnce(result, "abc", 2);
  check(5, ok, `the alphabet order of the input does not matter | Got: ${result}`);

  let bad = 0;
  for (const alphabet of ["01", "012", "0123", "abcde"]) {
    for (let k = 1; k <= 5; k++) {
      if (Math.pow(alphabet.length, k) <= 4096 && !coversEveryWordOnce(deBruijn(alphabet, k), alphabet, k)) {
        bad++;
      }
    }
  }
  check(6, bad === 0, `binary to 5-letter alphabets, k up to 5: every k-letter word appears exactly once cyclically | Bad: ${bad}`);

  result = deBruijn("0123456789", 4);
  check(7, coversEveryWordOnce(result, "0123456789", 4),
    `a 4-digit PIN lock: all 10000 PINs in a 10000-digit sequence | Length: ${result.length}`);

  check(8, throwsIllegalArgument("", 2), "alphabet='', k=2 raises IllegalArgumentException");
  check(9, throwsIllegalArgument("01", 0), "alphabet='01', k=0 raises IllegalArgumentException");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
