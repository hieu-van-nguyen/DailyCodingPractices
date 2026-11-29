/*
 * This problem was asked by Facebook.
 *
 * Given a string and a set of delimiters, reverse the words in the string
 * while maintaining the relative order of the delimiters. For example,
 * given "hello/world:here", return "here/world:hello"
 *
 * Follow-up: Does your solution work for the following cases:
 * "hello/world:here/", "hello//world:here"
 */

export {};

interface Token {
  readonly isDelimiter: boolean;
  readonly text: string;
}

/**
 * Split the string into alternating tokens: runs of word characters and runs of delimiter characters (a run
 * of several consecutive delimiters is one token, so "//" is kept intact). Then reverse only the
 * word tokens and write them back into the word slots, leaving every delimiter token exactly where
 * it was. Leading and trailing delimiters are just delimiter tokens at the ends, so they survive too.
 *
 * Characters are handled as Unicode code points, like Python's str.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function reverseWordsKeepDelimiters(s: string, delimiters: string): string {
  const delimiterSet = new Set<number>();
  for (const ch of delimiters) {
    delimiterSet.add(ch.codePointAt(0) as number);
  }

  const tokens: Token[] = [];
  let run = "";
  let runIsDelimiter = false;
  for (const ch of s) {
    const cp = ch.codePointAt(0) as number;
    const isDelimiter = delimiterSet.has(cp);
    if (run.length > 0 && isDelimiter !== runIsDelimiter) {
      tokens.push({ isDelimiter: runIsDelimiter, text: run });
      run = "";
    }
    runIsDelimiter = isDelimiter;
    run += ch;
  }
  if (run.length > 0) {
    tokens.push({ isDelimiter: runIsDelimiter, text: run });
  }

  const words: string[] = [];
  for (const token of tokens) {
    if (!token.isDelimiter) {
      words.push(token.text);
    }
  }

  let out = "";
  let nextWord = words.length - 1;
  for (const token of tokens) {
    out += token.isDelimiter ? token.text : words[nextWord--];
  }
  return out;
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
  const testCases: string[][] = [
    ["hello/world:here", "/:", "here/world:hello"],
    ["hello/world:here/", "/:", "here/world:hello/"], // trailing delimiter
    ["hello//world:here", "/:", "here//world:hello"], // consecutive delimiters
    ["/hello:world", "/:", "/world:hello"], // leading delimiter
    ["", "/:", ""],
    ["abc", "/:", "abc"], // no delimiters at all
    ["//", "/:", "//"], // only delimiters
    ["a b,c", " ,", "c b,a"],
  ];

  for (let i = 0; i < testCases.length; i++) {
    const tc = testCases[i];
    const result = reverseWordsKeepDelimiters(tc[0], tc[1]);
    check(
      i + 1,
      result === tc[2],
      `s="${tc[0]}", delimiters="${tc[1]}" | Expected: "${tc[2]}", Got: "${result}"`,
    );
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
