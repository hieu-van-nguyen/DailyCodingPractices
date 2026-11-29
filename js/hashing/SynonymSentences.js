/*
 * This problem was asked by Google.
 *
 * You are given a set of synonyms, such as (big, large) and (eat, consume).
 *
 * Using this set, determine if two sentences with the same number of words
 * are equivalent.
 *
 * For example, the following two sentences are equivalent:
 *
 * "He wants to eat food."
 * "He wants to consume food."
 * Note that the synonyms (a, b) and (a, c) do not necessarily imply (b, c):
 * consider the case of (coach, bus) and (coach, teacher).
 *
 * Follow-up: what if we can assume that (a, b) and (a, c) do in fact imply (b,
 * c)?
 *
 * (Synonym pairs are passed as an array of two-element arrays; equivalentTransitive answers the follow-up.)
 */

"use strict";

const WORD = /[a-z0-9']+/g;

/** Lower-cased words of a sentence; punctuation is dropped ("food." is "food"). */
function wordsOf(sentence) {
  return sentence.toLowerCase().match(WORD) || [];
}

/** Unordered pair key: the two lower-cased words in sorted order. */
function pairKey(a, b) {
  return a <= b ? `${a}\u0000${b}` : `${b}\u0000${a}`;
}

function pairsOf(synonyms) {
  const result = new Set();
  for (const pair of synonyms) {
    result.add(pairKey(pair[0].toLowerCase(), pair[1].toLowerCase()));
  }
  return result;
}

/**
 * Two sentences are equivalent when they have the same number of words and, position by position, the two
 * words are identical or are listed together as a synonym pair. Synonymy here is NOT transitive: with
 * (coach, bus) and (coach, teacher), "bus" and "teacher" are not synonyms of each other, so only the listed
 * pairs count. The pairs are kept in a set of unordered pairs so each check is O(1), and the relation is
 * symmetric ((a, b) also means (b, a)). Case and punctuation are ignored.
 *
 * Time Complexity: O(S + n), S = number of synonym pairs, n = words
 * Space Complexity: O(S)
 */
function equivalent(first, second, synonyms) {
  const pairs = pairsOf(synonyms);
  const a = wordsOf(first);
  const b = wordsOf(second);
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    const x = a[i];
    const y = b[i];
    if (x !== y && !pairs.has(pairKey(x, y))) {
      return false;
    }
  }
  return true;
}

class UnionFind {
  constructor() {
    this.parent = new Map();
  }

  find(item) {
    if (!this.parent.has(item)) {
      this.parent.set(item, item);
    }
    let root = item;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root);
    }
    let current = item;
    while (this.parent.get(current) !== root) {
      const next = this.parent.get(current);
      this.parent.set(current, root);
      current = next;
    }
    return root;
  }

  union(a, b) {
    const rootA = this.find(a);
    this.parent.set(rootA, this.find(b));
  }
}

/**
 * The follow-up: if (a, b) and (a, c) imply (b, c), synonymy is an equivalence relation, so words fall into
 * groups of mutual synonyms. A union-find structure merges the words of every pair into one group
 * (near-constant time per operation, no graph search needed), and two words match when they have the same
 * group representative. Everything else is as above.
 *
 * Time Complexity: O((S + n) * alpha)
 * Space Complexity: O(S)
 */
function equivalentTransitive(first, second, synonyms) {
  const groups = new UnionFind();
  for (const pair of synonyms) {
    groups.union(pair[0].toLowerCase(), pair[1].toLowerCase());
  }
  const xWords = wordsOf(first);
  const yWords = wordsOf(second);
  if (xWords.length !== yWords.length) {
    return false;
  }
  for (let i = 0; i < xWords.length; i++) {
    const x = xWords[i];
    const y = yWords[i];
    if (x !== y && groups.find(x) !== groups.find(y)) {
      return false;
    }
  }
  return true;
}

/** Independent oracle: build the synonym graph and either look at direct neighbours or search for a path. */
function equivalentByGraphSearch(first, second, synonyms, transitive) {
  const graph = new Map();
  const link = (from, to) => {
    if (!graph.has(from)) {
      graph.set(from, new Set());
    }
    graph.get(from).add(to);
  };
  for (const pair of synonyms) {
    const a = pair[0].toLowerCase();
    const b = pair[1].toLowerCase();
    link(a, b);
    link(b, a);
  }
  const a = wordsOf(first);
  const b = wordsOf(second);
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (!related(graph, a[i], b[i], transitive)) {
      return false;
    }
  }
  return true;
}

function related(graph, x, y, transitive) {
  if (x === y) {
    return true;
  }
  if (!transitive) {
    const neighbours = graph.get(x);
    return neighbours !== undefined && neighbours.has(y);
  }
  const seen = new Set([x]);
  const stack = [x];
  while (stack.length > 0) {
    const neighbours = graph.get(stack.pop());
    if (neighbours === undefined) {
      continue;
    }
    for (const neighbour of neighbours) {
      if (neighbour === y) {
        return true;
      }
      if (!seen.has(neighbour)) {
        seen.add(neighbour);
        stack.push(neighbour);
      }
    }
  }
  return false;
}

// --- Test Suite ---

/** Seeded PRNG (mulberry32) standing in for java.util.Random(seed). */
class SeededRandom {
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

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function randomSentence(rng, vocabulary) {
  const count = rng.nextInt(4);
  let sb = "";
  for (let i = 0; i < count; i++) {
    sb += (i > 0 ? " " : "") + vocabulary[rng.nextInt(vocabulary.length)];
  }
  return sb;
}

function runTests() {
  const synonyms = [["big", "large"], ["eat", "consume"]];
  const first = "He wants to eat food.";
  const second = "He wants to consume food.";
  check(1, equivalent(first, second, synonyms), "prompt example: eat / consume | Expected: true");
  check(2, equivalent(second, first, synonyms), "the relation is symmetric");
  check(
    3,
    equivalent("A big dog.", "A large dog.", synonyms) && !equivalent("A big dog.", "A tiny dog.", synonyms),
    "big / large works, big / tiny does not"
  );
  check(4, !equivalent("He eats", "He eats food", synonyms), "different numbers of words are never equivalent");
  check(5, equivalent("The BIG one!", "the Large ONE", synonyms), "case and punctuation are ignored");
  check(
    6,
    equivalent("same words", "same words", []) && equivalent("", "", []),
    "identical sentences need no synonyms; two empty sentences match"
  );

  const coach = [["coach", "bus"], ["coach", "teacher"]];
  const direct = equivalent("take the bus", "take the teacher", coach);
  const transitive = equivalentTransitive("take the bus", "take the teacher", coach);
  check(
    7,
    !direct && transitive,
    "the prompt's coach example: bus / teacher are NOT equivalent directly, but are in the transitive follow-up"
  );
  check(
    8,
    equivalent("a coach", "a bus", coach) &&
      equivalent("a coach", "a teacher", coach) &&
      equivalentTransitive("a bus", "a coach", coach),
    "the listed pairs themselves work in both versions"
  );

  const chain = [["a", "b"], ["b", "c"], ["c", "d"]];
  check(
    9,
    equivalentTransitive("a", "d", chain) && !equivalent("a", "d", chain),
    "a chain a-b-c-d links a and d only in the transitive version"
  );

  const rng = new SeededRandom(152);
  const vocabulary = [];
  for (let i = 0; i < 8; i++) {
    vocabulary.push("w" + i);
  }
  let bad = 0;
  for (let round = 0; round < 1500; round++) {
    const pairs = new Array(rng.nextInt(7));
    for (let p = 0; p < pairs.length; p++) {
      const i = rng.nextInt(vocabulary.length);
      let j = rng.nextInt(vocabulary.length - 1);
      if (j >= i) {
        j++; // two distinct words, like sampling without replacement
      }
      pairs[p] = [vocabulary[i], vocabulary[j]];
    }
    const s1 = randomSentence(rng, vocabulary);
    const s2 = randomSentence(rng, vocabulary);
    if (
      equivalent(s1, s2, pairs) !== equivalentByGraphSearch(s1, s2, pairs, false) ||
      equivalentTransitive(s1, s2, pairs) !== equivalentByGraphSearch(s1, s2, pairs, true)
    ) {
      bad++;
    }
  }
  check(10, bad === 0, `1500 seeded random sentence pairs: both versions match a graph-search oracle | Bad: ${bad}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
