/*
 * This problem was asked by Palantir.
 *
 * Write an algorithm to justify text. Given a sequence of words and an
 * integer line length k, return a list of strings which represents each
 * line, fully justified.
 *
 * More specifically, you should have as many words as possible in each
 * line. There should be at least one space between each word. Pad extra
 * spaces when necessary so that each line has exactly length k. Spaces
 * should be distributed as equally as possible, with the extra spaces, if
 * any, distributed starting from the left.
 *
 * If you can only fit one word on a line, then you should pad the
 * right-hand side with spaces.
 *
 * Each word is guaranteed not to be longer than k.
 *
 * For example, given the list of words
 * ["the", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog"]
 * and k = 16, you should return the following:
 *
 * ["the  quick brown",  # 1 extra space on the left
 *  "fox  jumps  over",  # 2 extra spaces distributed evenly
 *  "the   lazy   dog"]  # 4 extra spaces distributed evenly
 */

export {};

/**
 * Greedily packs as many words as fit on each line (word lengths plus one mandatory space per gap), then
 * distributes k minus the words' total length across the gaps as evenly as possible, giving the left-most
 * gaps the extra space when it doesn't divide evenly. Every line -- including the last -- is justified this
 * way; a single-word line has no gaps to distribute into, so it is simply padded on the right.
 *
 * Time Complexity: O(n * k) where n is the number of words
 * Space Complexity: O(n) for the output lines
 */
function justify(words: string[], k: number): string[] {
  const lines: string[] = [];
  let i = 0;
  const n = words.length;

  while (i < n) {
    const lineWords: string[] = [words[i]];
    let length = words[i].length;
    i++;

    while (i < n && length + 1 + words[i].length <= k) {
      length += 1 + words[i].length;
      lineWords.push(words[i]);
      i++;
    }

    const gaps = lineWords.length - 1;
    if (gaps === 0) {
      lines.push(lineWords[0] + " ".repeat(Math.max(0, k - lineWords[0].length)));
      continue;
    }

    let totalLetters = 0;
    for (const w of lineWords) {
      totalLetters += w.length;
    }
    const totalSpaces = k - totalLetters;
    const base = Math.floor(totalSpaces / gaps);
    const extra = ((totalSpaces % gaps) + gaps) % gaps;

    let line = lineWords[0];
    for (let gapIndex = 0; gapIndex < gaps; gapIndex++) {
      const spaces = base + (gapIndex < extra ? 1 : 0);
      line += " ".repeat(Math.max(0, spaces));
      line += lineWords[gapIndex + 1];
    }
    lines.push(line);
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

/** Java List.toString() style: [a, b]. */
function fmt(list: string[]): string {
  return `[${list.join(", ")}]`;
}

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function main(): void {
  const wordLists: string[][] = [
    ["the", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog"],
    ["a"],
    ["hi", "there"],
    [],
  ];
  const ks: number[] = [16, 5, 10, 10];
  const expecteds: string[][] = [
    ["the  quick brown", "fox  jumps  over", "the   lazy   dog"],
    ["a    "], // single word, right-padded
    ["hi   there"], // single line, extra space at the (only) gap
    [], // no words at all
  ];

  for (let i = 0; i < wordLists.length; i++) {
    const result = justify(wordLists[i], ks[i]);
    check(i + 1, sameList(result, expecteds[i]), `Input: ${fmt(wordLists[i])}, k=${ks[i]}`
      + ` | Expected: ${fmt(expecteds[i])}, Got: ${fmt(result)}`);
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
