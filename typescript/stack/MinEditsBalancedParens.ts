/*
 * This problem was asked by Facebook.
 *
 * Given a string of parentheses, find the balanced string that can be
 * produced from it using the minimum number of insertions and deletions.
 * If there are multiple solutions, return any of them.
 *
 * For example, given "(()", you could return "(())". Given "))()(", you
 * could return "()()()()"
 */

export {};

/**
 * Scan left to right counting currently unmatched '('. A ')' with nothing to close is a dead end that must be
 * fixed by either deleting it or inserting a '(' before it; a '(' still open at the end must be fixed by
 * deleting it or inserting a ')'. Either way each unmatched character costs exactly one edit, so the minimum
 * number of edits is (unmatched ')') + (unmatched '('), and no edit sequence can do better because every
 * unmatched character needs at least one.
 *
 * This returns the insertion-only repair, which is what the prompt's examples show ("(()" -> "(())",
 * "))()(" -> "()()()()"): insert '(' before each unmatched ')', append ')' for each unmatched '('. (The
 * deletion-only repair, dropping those characters, uses the same number of edits; see
 * `MinParensToRemove.ts` for that variant.) Any other character throws an Error.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function balanceParentheses(s: string): string {
  const result: string[] = [];
  let openCount = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charAt(i);
    if (c === "(") {
      openCount++;
    } else if (c === ")") {
      if (openCount === 0) {
        result.push("(");
      } else {
        openCount--;
      }
    } else {
      throw new Error("unexpected character '" + c + "'");
    }
    result.push(c);
  }
  result.push(")".repeat(openCount));
  return result.join("");
}

/** Minimum insertions plus deletions needed to balance s (without building the string). */
function minEdits(s: string): number {
  let openCount = 0;
  let unmatchedClose = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charAt(i);
    if (c === "(") {
      openCount++;
    } else if (c === ")") {
      if (openCount > 0) {
        openCount--;
      } else {
        unmatchedClose++;
      }
    } else {
      throw new Error("unexpected character '" + c + "'");
    }
  }
  return unmatchedClose + openCount;
}

function isBalanced(s: string): boolean {
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    depth += s.charAt(i) === "(" ? 1 : -1;
    if (depth < 0) {
      return false;
    }
  }
  return depth === 0;
}

/**
 * Independent oracle: the insert+delete distance from s to a target t is len(s) + len(t) - 2 * LCS(s, t).
 * Take the minimum over every balanced t up to twice the length of s (more edits than that is never needed).
 */
function minEditsBruteForce(s: string): number {
  let best = Number.MAX_SAFE_INTEGER;
  for (let length = 0; length <= 2 * s.length; length += 2) {
    const targets: string[] = [];
    if (length === 0) {
      targets.push("");
    } else {
      build("", 0, 0, length / 2, targets);
    }
    for (const t of targets) {
      best = Math.min(best, s.length + t.length - 2 * lcs(s, t));
    }
  }
  return best;
}

function build(prefix: string, opened: number, closed: number, half: number, out: string[]): void {
  if (opened === half && closed === half) {
    out.push(prefix);
    return;
  }
  if (opened < half) {
    build(prefix + "(", opened + 1, closed, half, out);
  }
  if (closed < opened) {
    build(prefix + ")", opened, closed + 1, half, out);
  }
}

function lcs(a: string, b: string): number {
  const table: number[][] = [];
  for (let i = 0; i <= a.length; i++) {
    table.push(new Array<number>(b.length + 1).fill(0));
  }
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      table[i + 1][j + 1] =
        a.charAt(i) === b.charAt(j)
          ? table[i][j] + 1
          : Math.max(table[i][j + 1], table[i + 1][j]);
    }
  }
  return table[a.length][b.length];
}

function isSubsequence(small: string, big: string): boolean {
  let j = 0;
  for (let i = 0; i < big.length && j < small.length; i++) {
    if (big.charAt(i) === small.charAt(j)) {
      j++;
    }
  }
  return j === small.length;
}

// --- Test Suite ---

// mulberry32 PRNG (stream differs from java.util.Random).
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

// List.toString() style: [a, b]
function fmt(items: unknown[]): string {
  return "[" + items.join(", ") + "]";
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  let result = balanceParentheses("(()");
  check(1, result === "(())", `prompt example | Expected: (()), Got: ${result}`);

  result = balanceParentheses("))()(");
  check(2, result === "()()()()", `prompt example | Expected: ()()()(), Got: ${result}`);

  check(3, balanceParentheses("") === "", "empty string");
  check(4, balanceParentheses("()()") === "()()", "already balanced is unchanged");
  check(
    5,
    balanceParentheses(")(") === "()()",
    `wrong order needs two insertions | Got: ${balanceParentheses(")(")}`,
  );

  const ok =
    minEdits("(()") === 1 &&
    minEdits("))()(") === 3 &&
    minEdits("((((") === 4 &&
    minEdits("))))") === 4;
  check(6, ok, "edit counts: 1, 3, 4, 4");

  try {
    balanceParentheses("(a)");
    check(7, false, "invalid character | Expected: Error, Got: no exception");
  } catch (e: unknown) {
    check(7, e instanceof Error, "invalid character raises Error");
  }

  const rng = mulberry32(26);
  const bad: string[] = [];
  for (let round = 0; round < 300; round++) {
    let s = "";
    const len = nextInt(rng, 7);
    for (let i = 0; i < len; i++) {
      s += rng() < 0.5 ? "(" : ")";
    }
    const t = balanceParentheses(s);
    const edits = t.length - s.length;
    if (!isBalanced(t) || !isSubsequence(s, t) || edits !== minEdits(s) || edits !== minEditsBruteForce(s)) {
      bad.push(s + " -> " + t);
    }
  }
  check(
    8,
    bad.length === 0,
    "300 seeded random strings: balanced, contains the original, edit count equals the " +
      `exhaustive minimum | Bad: ${fmt(bad.slice(0, Math.min(2, bad.length)))}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
