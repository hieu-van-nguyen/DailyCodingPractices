/*
 * This problem was asked by Amazon.
 *
 * Given a string s and an integer k, break up the string into multiple
 * lines such that each line has a length of k or less. You must break it
 * up so that words don't break across lines. Each line has to have the
 * maximum possible amount of words. If there's no way to break the text
 * up, then return null.
 *
 * You can assume that there are no spaces at the ends of the string and
 * that there is exactly one space between each word.
 *
 * For example, given the string "the quick brown fox jumps over the lazy
 * dog" and k = 10, you should return: ["the quick", "brown fox", "jumps
 * over", "the lazy", "dog"]. No string in the list has a length of more
 * than 10.
 */

export {};

/**
 * Not the same problem as `TextJustification` -- there is no space padding here, lines are just the
 * greedy maximal run of words that fits within k characters (plus the single separating spaces).
 *
 * Greedy: walk the words left to right, packing as many as possible onto the current line (1 space
 * between consecutive words) before it would exceed k, then start a new line. If any single word is longer
 * than k, it can never fit on a line by itself, so return null.
 *
 * Time Complexity: O(n), where n is the length of s
 * Space Complexity: O(n) for the output lines
 */
function wrapLines(s: string, k: number): string[] | null {
  const words: string[] = s.split(" ");

  for (const word of words) {
    if (word.length > k) {
      return null;
    }
  }

  const lines: string[] = [];
  let currentLine: string[] = [];
  let currentLength = 0;

  for (const word of words) {
    const extra = currentLine.length === 0 ? word.length : word.length + 1;
    if (currentLength + extra > k) {
      lines.push(currentLine.join(" "));
      currentLine = [word];
      currentLength = word.length;
    } else {
      currentLine.push(word);
      currentLength += extra;
    }
  }

  if (currentLine.length > 0) {
    lines.push(currentLine.join(" "));
  }

  return lines;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java List.toString style: [a, b]; null prints as "null". */
function fmt(list: string[] | null): string {
  return list === null ? "null" : `[${list.join(", ")}]`;
}

function sameLines(a: string[] | null, b: string[] | null): boolean {
  if (a === null || b === null) {
    return a === b;
  }
  return a.length === b.length && a.every((line, i) => line === b[i]);
}

function main(): void {
  const inputs: string[] = ["the quick brown fox jumps over the lazy dog", "a", "a b c", "hello", "one two three"];
  const ks: number[] = [10, 1, 1, 3, 100];
  const expecteds: (string[] | null)[] = [
    ["the quick", "brown fox", "jumps over", "the lazy", "dog"],
    ["a"],
    ["a", "b", "c"],
    null, // word longer than k
    ["one two three"],
  ];

  for (let i = 0; i < inputs.length; i++) {
    const result = wrapLines(inputs[i], ks[i]);
    const ok = sameLines(result, expecteds[i]);
    check(i + 1, ok, `s="${inputs[i]}", k=${ks[i]} | Expected: ${fmt(expecteds[i])}, Got: ${fmt(result)}`);
  }

  const lines = wrapLines("the quick brown fox jumps over the lazy dog", 10) as string[];
  let allWithinLimit = true;
  for (const line of lines) {
    allWithinLimit = allWithinLimit && line.length <= 10;
  }
  check(6, allWithinLimit, `All lines <= k=10 chars | Lines: ${fmt(lines)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
