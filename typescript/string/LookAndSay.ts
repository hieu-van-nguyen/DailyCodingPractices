/*
 * This problem was asked by Epic.
 *
 * The "look and say" sequence is defined as follows: beginning with the term
 * 1, each subsequent term visually describes the digits appearing in the
 * previous term. The first few terms are as follows:
 *
 * 1
 * 11
 * 21
 * 1211
 * 111221
 *
 * As an example, the fourth term is 1211, since the third term consists of
 * one 2 and one 1.
 *
 * Given an integer N, print the Nth term of this sequence.
 */

export {};

/** Reads a term aloud: each run of equal digits becomes (run length)(digit). */
function nextTerm(term: string): string {
  let out = "";
  let i = 0;
  while (i < term.length) {
    const digit = term.charAt(i);
    let j = i;
    while (j < term.length && term.charAt(j) === digit) {
      j++;
    }
    out += String(j - i) + digit;
    i = j;
  }
  return out;
}

/**
 * The 1st term is "1"; each later term is {@link nextTerm} of the one before. Returns the Nth term as a
 * string (it grows by about 30% per step, and quickly outgrows any integer type, so a string is the natural
 * type). Throws an Error for N < 1.
 *
 * Time Complexity: O(total length of all terms up to N), about O(1.3^N)
 * Space Complexity: O(length of the Nth term)
 */
function lookAndSay(n: number): string {
  if (n < 1) {
    throw new Error("N must be at least 1");
  }
  let term = "1";
  for (let i = 0; i < n - 1; i++) {
    term = nextTerm(term);
  }
  return term;
}

/** Prints the Nth term, as the prompt asks. */
function printNthTerm(n: number): void {
  console.log(lookAndSay(n));
}

const RUN = /((\d)\2*)/g;

/** Independent oracle: the same rewrite done with a regular expression. */
function lookAndSayByRegex(n: number): string {
  let term = "1";
  for (let i = 0; i < n - 1; i++) {
    term = term.replace(RUN, (_match: string, run: string, digit: string) => String(run.length) + digit);
  }
  return term;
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
  const expectedTerms: string[] = ["1", "11", "21", "1211", "111221", "312211", "13112221", "1113213211", "31131211131221"];
  for (let number = 1; number <= expectedTerms.length; number++) {
    const result = lookAndSay(number);
    check(number, result === expectedTerms[number - 1], `term ${number} | Expected: ${expectedTerms[number - 1]}, Got: ${result}`);
  }

  check(10, lookAndSay(4) === "1211", "prompt: the fourth term is 1211 (one 2, one 1 read off '21')");

  check(11, nextTerm("3322") === "2322", "one run of 3s and one run of 2s: 'two 3s, two 2s'");
  check(12, nextTerm("1".repeat(12)) === "121", "a run longer than 9 is written with its full count ('12' then '1')");

  // Capture console.log output (restored in finally).
  const originalLog = console.log;
  const captured: string[] = [];
  console.log = (...args: unknown[]): void => {
    captured.push(args.map(String).join(" "));
  };
  try {
    printNthTerm(5);
  } finally {
    console.log = originalLog;
  }
  check(13, captured.length === 1 && captured[0] === "111221", "printNthTerm prints the term");

  const bad: number[] = [];
  for (let n = 1; n <= 30; n++) {
    if (lookAndSay(n) !== lookAndSayByRegex(n)) {
      bad.push(n);
    }
  }
  check(14, bad.length === 0, `terms 1..30 match the regex implementation | Bad: [${bad.join(", ")}]`);

  const expectedLengths: number[] = [1, 2, 2, 4, 6, 6, 8, 10, 14, 20, 26, 34, 46, 62, 78, 102, 134, 176, 226, 302];
  let lengthsOk = true;
  const lengths: number[] = [];
  for (let n = 1; n <= 20; n++) {
    const length = lookAndSay(n).length;
    lengths.push(length);
    lengthsOk = lengthsOk && length === expectedLengths[n - 1];
  }
  check(15, lengthsOk, `the known term lengths (OEIS A005341) for 1..20 | Got: [${lengths.join(", ")}]`);

  const digitSet = new Set<string>();
  for (let n = 1; n <= 30; n++) {
    for (const c of lookAndSay(n)) {
      digitSet.add(c);
    }
  }
  const digits = [...digitSet].sort();
  const ratio = lookAndSay(41).length / lookAndSay(40).length;
  check(
    16,
    `[${digits.join(", ")}]` === "[1, 2, 3]" && Math.abs(ratio - 1.30357726903429) < 0.01,
    `only digits 1, 2, 3 ever occur, and the length ratio approaches Conway's constant 1.3036 | Digits: [${digits.join(", ")}], ratio: ${ratio.toFixed(4)}`,
  );

  const invalid: number[] = [0, -3];
  for (let offset = 0; offset < invalid.length; offset++) {
    let threw = false;
    try {
      lookAndSay(invalid[offset]);
    } catch (e: unknown) {
      threw = e instanceof Error;
    }
    check(17 + offset, threw, `N=${invalid[offset]} raises IllegalArgumentException`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
