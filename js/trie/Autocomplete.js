/*
 * This problem was asked by Twitter.
 *
 * Implement an autocomplete system. That is, given a query string s and a set
 * of all possible query strings, return all strings in the set that have s as
 * a prefix.
 *
 * For example, given the query string de and the set of strings
 * [dog, deer, deal], return [deer, deal].
 *
 * Hint: Try preprocessing the dictionary into a more efficient data structure
 * to speed up queries.
 */

"use strict";

class TrieNode {
  constructor() {
    this.children = new Map(); // insertion ordered, like LinkedHashMap
    this.isWord = false;
  }
}

class Autocomplete {
  /**
   * Preprocesses the dictionary into a trie so a query only needs to walk down prefix.length characters and
   * then collect everything below that node, instead of scanning every word.
   *
   * Time Complexity: build O(total characters); query O(p + m) where p is the prefix length and m is the
   * number of characters in all matches.
   * Space Complexity: O(total characters) for the trie.
   */
  constructor(words = null) {
    this.root = new TrieNode();
    if (words !== null && words !== undefined) {
      for (const word of words) {
        this.add(word);
      }
    }
  }

  add(word) {
    let node = this.root;
    for (let i = 0; i < word.length; i++) {
      const c = word[i];
      let next = node.children.get(c);
      if (next === undefined) {
        next = new TrieNode();
        node.children.set(c, next);
      }
      node = next;
    }
    node.isWord = true;
  }

  /** Returns every stored word that starts with the prefix (the empty prefix matches everything). */
  query(prefix) {
    let node = this.root;
    for (let i = 0; i < prefix.length; i++) {
      node = node.children.get(prefix[i]);
      if (node === undefined) {
        return [];
      }
    }

    const matches = [];
    this.collect(node, [prefix], matches);
    return matches;
  }

  collect(node, path, matches) {
    if (node.isWord) {
      matches.push(path.join(""));
    }
    for (const [ch, child] of node.children) {
      path.push(ch);
      this.collect(child, path, matches);
      path.pop();
    }
  }
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function sorted(list) {
  return [...list].sort();
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function fmt(list) {
  return `[${list.join(", ")}]`;
}

function runTests() {
  const words = ["dog", "deer", "deal"];
  const ac = new Autocomplete(words);

  const prefixes = ["de", "d", "dog", "cat", ""];
  const expecteds = [
    ["deal", "deer"],
    ["deal", "deer", "dog"],
    ["dog"],
    [],                          // no matches
    ["deal", "deer", "dog"],     // empty prefix matches everything
  ];

  let number = 0;
  for (let i = 0; i < prefixes.length; i++) {
    number++;
    const result = sorted(ac.query(prefixes[i]));
    check(number, arraysEqual(result, sorted(expecteds[i])), `Prefix: '${prefixes[i]}' | Expected: ${
      fmt(sorted(expecteds[i]))}, Got: ${fmt(result)}`);
  }

  const grown = new Autocomplete(["car", "car", "cart"]);
  grown.add("cat");
  number++;
  check(number, arraysEqual(sorted(grown.query("car")), ["car", "cart"]) && sorted(grown.query("ca")).length === 3
    && grown.query("cars").length === 0, "duplicates are stored once, words can be added later, longer prefix misses");

  number++;
  check(number, new Autocomplete().query("").length === 0 && new Autocomplete().query("a").length === 0,
    "an empty autocomplete returns nothing");

  if (failures > 0) process.exitCode = 1;
}

runTests();
