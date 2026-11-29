/*
 * This problem was asked by Two Sigma.
 *
 * Ghost is a two-person word game where players alternate appending letters
 * to a word. The first person who spells out a word, or creates a prefix for
 * which there is no possible continuation, loses. Here is a sample game:
 *
 * Player 1: g
 * Player 2: h
 * Player 1: o
 * Player 2: s
 * Player 1: t [loses]
 *
 * Given a dictionary of words, determine the letters the first player should
 * start with, such that with optimal play they cannot lose.
 *
 * For example, if the dictionary is ["cat", "calf", "dog", "bear"], the only
 * winning start letter would be b
 *
 * Erratum: under the rules as stated the winning start letters for that
 * dictionary are b AND c. After "c" the second player is forced to play "a";
 * the first player then plays "l" (not "t", which spells "cat" and loses),
 * and the second player is forced to finish "calf" and loses. Only "d" loses
 * (d-o-g: the first player is forced to spell "dog"). The tests below
 * confirm this with an independent search that works on plain strings.
 */

"use strict";

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

class TrieNode {
  constructor() {
    this.children = new Map(); // iterated in sorted key order where order matters (Java TreeMap)
    this.isWord = false;
  }
}

/**
 * A game-tree search over a trie of the words. At a prefix, the player to move must append a letter; a letter
 * that completes a dictionary word loses on the spot, and a letter that does not continue towards any word
 * creates a prefix with no continuation and also loses, so only letters that lead to a longer, still
 * incomplete prefix can ever be worth playing. The mover WINS from a prefix if some such letter leads to a
 * prefix from which the opponent loses; a mover with no such letter (every move completes a word) loses. The
 * first player's winning start letters are those first letters whose resulting prefix is a loss for the second
 * player (and which do not themselves spell a one-letter word).
 *
 * Returns the letters as a sorted list (empty if the first player has no safe start). Words are assumed to
 * be non-empty; duplicates are fine.
 *
 * Time Complexity: O(total letters in the dictionary)
 * Space Complexity: O(total letters in the dictionary)
 */
function winningFirstLetters(dictionary) {
  const root = new TrieNode();
  for (const word of dictionary) {
    let node = root;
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

  const memo = new Map(); // identity-keyed (object keys)
  const result = [];
  const keys = [...root.children.keys()].sort();   // sorted, like TreeMap
  for (const key of keys) {
    const child = root.children.get(key);
    if (!child.isWord && !moverWins(child, memo)) {
      result.push(key);
    }
  }
  return result;
}

function moverWins(node, memo) {
  let known = memo.get(node);
  if (known === undefined) {
    let wins = false;
    for (const child of node.children.values()) {
      if (!child.isWord && !moverWins(child, memo)) {
        wins = true;
        break;
      }
    }
    memo.set(node, wins);
    known = wins;
  }
  return known;
}

/**
 * Independent oracle, no trie: the same game played on plain strings, looking up the dictionary by scanning it.
 */
function winningFirstLettersByStrings(dictionary) {
  const words = new Set(dictionary);
  const firstLetters = new Set();
  for (const word of words) {
    firstLetters.add(word[0]);
  }
  const result = [];
  for (const letter of [...firstLetters].sort()) {
    if (!words.has(letter) && !moverWinsByStrings(words, letter)) {
      result.push(letter);
    }
  }
  return result;
}

function moverWinsByStrings(words, prefix) {
  const letters = new Set();
  for (const word of words) {
    if (word.startsWith(prefix) && word.length > prefix.length) {
      letters.add(word[prefix.length]);
    }
  }
  for (const letter of [...letters].sort()) {
    const newPrefix = prefix + letter;
    if (words.has(newPrefix)) {
      continue;                               // spells a word: loses
    }
    if (!moverWinsByStrings(words, newPrefix)) {
      return true;
    }
  }
  return false;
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

function runTests() {
  let result = winningFirstLetters(["cat", "calf", "dog", "bear"]);
  check(1, arraysEqual(result, ["b", "c"]),
    `prompt dictionary: b and c win (the prompt says only b; see the erratum) | Expected: [b, c], Got: ${fmt(result)}`);

  // The prompt's sample game: with "ghost" the fifth letter is typed by Player 1, so Player 1 loses.
  result = winningFirstLetters(["ghost"]);
  check(2, result.length === 0, "one five-letter word: Player 1 types the 1st, 3rd and 5th letters, so Player 1 "
    + `must finish it | Expected: [], Got: ${fmt(result)}`);

  result = winningFirstLetters(["ghos"]);
  check(3, arraysEqual(result, ["g"]),
    `a four-letter word: Player 2 types the last letter and loses | Expected: [g], Got: ${fmt(result)}`);

  result = winningFirstLetters(["a", "bc"]);
  check(4, arraysEqual(result, ["b"]),
    `a one-letter word is a losing start; 'bc' ends on Player 2's letter | Got: ${fmt(result)}`);

  result = winningFirstLetters(["abc", "abd"]);
  check(5, result.length === 0,
    `both words end on the third letter, which Player 1 must type | Expected: [], Got: ${fmt(result)}`);

  check(6, winningFirstLetters([]).length === 0, "empty dictionary");

  result = winningFirstLetters(["car", "cart"]);
  check(7, result.length === 0,
    `a word that is the prefix of another: whoever types the r of car loses | Got: ${fmt(result)}`);

  const rng = new Random(78);
  const alphabet = "abc";
  const bad = [];
  let nonempty = 0;
  for (let round = 0; round < 500; round++) {
    const unique = new Set();
    const wordCount = rng.nextInt(8);
    for (let w = 0; w < wordCount; w++) {
      const sb = [];
      const length = 1 + rng.nextInt(5);
      for (let i = 0; i < length; i++) {
        sb.push(alphabet[rng.nextInt(alphabet.length)]);
      }
      unique.add(sb.join(""));
    }
    const words = [...unique];
    const ours = winningFirstLetters(words);
    const theirs = winningFirstLettersByStrings(words);
    if (ours.length > 0) {
      nonempty++;
    }
    if (!arraysEqual(ours, theirs)) {
      bad.push(words);
    }
  }
  const ok = bad.length === 0 && nonempty > 20 && nonempty < 480;
  check(8, ok, `500 seeded random dictionaries match the plain-string game search (${nonempty
  } have a winning letter) | Bad: ${JSON.stringify(bad.slice(0, 2))}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
