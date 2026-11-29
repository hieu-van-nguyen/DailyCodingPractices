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

"use strict";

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
function reverseWordsKeepDelimiters(s, delimiters) {
  const delimiterSet = new Set(Array.from(delimiters));

  const tokens = []; // { isDelimiter, text }
  let run = [];
  let runIsDelimiter = false;
  for (const cp of Array.from(s)) {
    const isDelimiter = delimiterSet.has(cp);
    if (run.length > 0 && isDelimiter !== runIsDelimiter) {
      tokens.push({ isDelimiter: runIsDelimiter, text: run.join("") });
      run = [];
    }
    runIsDelimiter = isDelimiter;
    run.push(cp);
  }
  if (run.length > 0) {
    tokens.push({ isDelimiter: runIsDelimiter, text: run.join("") });
  }

  const words = [];
  for (const token of tokens) {
    if (!token.isDelimiter) {
      words.push(token.text);
    }
  }

  const out = [];
  let nextWord = words.length - 1;
  for (const token of tokens) {
    out.push(token.isDelimiter ? token.text : words[nextWord--]);
  }
  return out.join("");
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function runTests() {
  const testCases = [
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
    check(i + 1, result === tc[2],
      `s="${tc[0]}", delimiters="${tc[1]}" | Expected: "${tc[2]}", Got: "${result}"`);
  }

  if (failures > 0) process.exitCode = 1;
}

runTests();
