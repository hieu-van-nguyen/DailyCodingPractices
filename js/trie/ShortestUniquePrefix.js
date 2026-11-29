/*
 * This problem was asked by Square.
 *
 * Given a list of words, return the shortest unique prefix of each word.
 * For example, given the list:
 *
 * dog
 * cat
 * apple
 * apricot
 * fish
 *
 * Return the list:
 *
 * d
 * c
 * app
 * apr
 * f
 */

"use strict";

class Node {
  constructor() {
    this.children = new Map();
    this.passCount = 0;      // how many words go through this node
  }
}

/**
 * Insert every word into a trie, counting how many words pass through each node. The shortest unique prefix of
 * a word is the path up to and including the first node that only that word passes through (passCount == 1).
 *
 * If no such node exists -- the word is a prefix of another word (e.g. "app" next to "apple") or appears
 * twice -- it cannot be told apart by any proper prefix, so the whole word is returned. The input list is not
 * modified.
 *
 * Time Complexity: O(total characters)
 * Space Complexity: O(total characters)
 */
function shortestUniquePrefixes(words) {
  const root = new Node();
  for (const word of words) {
    let node = root;
    for (let i = 0; i < word.length; i++) {
      let next = node.children.get(word[i]);
      if (next === undefined) {
        next = new Node();
        node.children.set(word[i], next);
      }
      node = next;
      node.passCount++;
    }
  }

  const prefixes = [];
  for (const word of words) {
    let node = root;
    let end = word.length;
    for (let i = 0; i < word.length; i++) {
      node = node.children.get(word[i]);
      if (node.passCount === 1) {
        end = i + 1;
        break;
      }
    }
    prefixes.push(word.substring(0, end));
  }
  return prefixes;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function fmt(list) {
  return `[${list.join(", ")}]`;
}

function countStartingWith(words, prefix) {
  let count = 0;
  for (const other of words) {
    if (other.startsWith(prefix)) {
      count++;
    }
  }
  return count;
}

function runTests() {
  const inputs = [
    ["dog", "cat", "apple", "apricot", "fish"],
    [],
    ["solo"],
    ["abc", "abd"],                // differ only at the last letter
    ["app", "apple"],              // a word that is a prefix of another keeps all of itself
    ["same", "same"],              // duplicates can't be told apart
    ["a", "b", "c"],
    ["zebra", "zoo", "zen"],
  ];
  const expecteds = [
    ["d", "c", "app", "apr", "f"],
    [],
    ["s"],
    ["abc", "abd"],
    ["app", "appl"],
    ["same", "same"],
    ["a", "b", "c"],
    ["zeb", "zo", "zen"],
  ];

  for (let i = 0; i < inputs.length; i++) {
    const words = inputs[i];
    const snapshot = [...words];
    const result = shortestUniquePrefixes(words);
    const ok = arraysEqual(result, expecteds[i]) && arraysEqual(words, snapshot);
    check(i + 1, ok, `words=${fmt(words)} | Expected: ${fmt(expecteds[i])}, Got: ${fmt(result)}`);
  }

  // Every returned prefix of a non-nested, non-duplicate word must really be unique: no other word starts
  // with it.
  const words = ["dog", "cat", "apple", "apricot", "fish", "dove"];
  const prefixes = shortestUniquePrefixes(words);
  let unique = true;
  let shortest = true;
  for (const p of prefixes) {
    unique = unique && countStartingWith(words, p) === 1;
    shortest = shortest && (p.length === 1 || countStartingWith(words, p.substring(0, p.length - 1)) > 1);
  }
  check(inputs.length + 1, unique && shortest,
    `prefixes are unique and one letter shorter would not be | Got: ${fmt(prefixes)}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
