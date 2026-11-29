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
 * (Synonym pairs are passed as a string[][] of two-element arrays; equivalentTransitive answers the follow-up.)
 */

export {};

const WORD = /[a-z0-9']+/g;

/** Lower-cased words of a sentence; punctuation is dropped ("food." is "food"). */
function wordsOf(sentence: string): string[] {
  return sentence.toLowerCase().match(WORD) ?? [];
}

/** Unordered pair key: the two lower-cased words in sorted order, joined by a separator that cannot occur in a word. */
function pairKey(a: string, b: string): string {
  return a <= b ? `${a}\u0000${b}` : `${b}\u0000${a}`;
}

function pairSet(synonyms: string[][]): Set<string> {
  const result = new Set<string>();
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
function equivalent(first: string, second: string, synonyms: string[][]): boolean {
  const pairs = pairSet(synonyms);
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
  private readonly parent = new Map<string, string>();

  find(item: string): string {
    if (!this.parent.has(item)) {
      this.parent.set(item, item);
    }
    let root = item;
    while (this.parent.get(root) !== root) {
      root = this.parent.get(root) as string;
    }
    let current = item;
    while (this.parent.get(current) !== root) {
      const next = this.parent.get(current) as string;
      this.parent.set(current, root);
      current = next;
    }
    return root;
  }

  union(a: string, b: string): void {
    this.parent.set(this.find(a), this.find(b));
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
function equivalentTransitive(first: string, second: string, synonyms: string[][]): boolean {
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
function equivalentByGraphSearch(first: string, second: string, synonyms: string[][], transitive: boolean): boolean {
  const graph = new Map<string, Set<string>>();
  const link = (from: string, to: string): void => {
    let neighbours = graph.get(from);
    if (neighbours === undefined) {
      neighbours = new Set<string>();
      graph.set(from, neighbours);
    }
    neighbours.add(to);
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

function related(graph: Map<string, Set<string>>, x: string, y: string, transitive: boolean): boolean {
  if (x === y) {
    return true;
  }
  if (!transitive) {
    return graph.get(x)?.has(y) ?? false;
  }
  const seen = new Set<string>([x]);
  const stack: string[] = [x];
  while (stack.length > 0) {
    for (const neighbour of graph.get(stack.pop() as string) ?? []) {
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

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** mulberry32 seeded PRNG returning values in [0, 1). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomSentence(nextInt: (n: number) => number, vocabulary: string[]): string {
  const count = nextInt(4);
  const parts: string[] = [];
  for (let i = 0; i < count; i++) {
    parts.push(vocabulary[nextInt(vocabulary.length)]);
  }
  return parts.join(" ");
}

function main(): void {
  const synonyms = [["big", "large"], ["eat", "consume"]];
  const first = "He wants to eat food.";
  const second = "He wants to consume food.";
  check(1, equivalent(first, second, synonyms), "prompt example: eat / consume | Expected: true");
  check(2, equivalent(second, first, synonyms), "the relation is symmetric");
  check(3, equivalent("A big dog.", "A large dog.", synonyms) && !equivalent("A big dog.", "A tiny dog.", synonyms),
    "big / large works, big / tiny does not");
  check(4, !equivalent("He eats", "He eats food", synonyms), "different numbers of words are never equivalent");
  check(5, equivalent("The BIG one!", "the Large ONE", synonyms), "case and punctuation are ignored");
  check(6, equivalent("same words", "same words", []) && equivalent("", "", []),
    "identical sentences need no synonyms; two empty sentences match");

  const coach = [["coach", "bus"], ["coach", "teacher"]];
  const direct = equivalent("take the bus", "take the teacher", coach);
  const transitive = equivalentTransitive("take the bus", "take the teacher", coach);
  check(7, !direct && transitive,
    "the prompt's coach example: bus / teacher are NOT equivalent directly, but are in the transitive follow-up");
  check(8, equivalent("a coach", "a bus", coach) && equivalent("a coach", "a teacher", coach)
      && equivalentTransitive("a bus", "a coach", coach),
    "the listed pairs themselves work in both versions");

  const chain = [["a", "b"], ["b", "c"], ["c", "d"]];
  check(9, equivalentTransitive("a", "d", chain) && !equivalent("a", "d", chain),
    "a chain a-b-c-d links a and d only in the transitive version");

  const rand = mulberry32(152);
  const nextInt = (n: number): number => Math.floor(rand() * n);
  const vocabulary: string[] = [];
  for (let i = 0; i < 8; i++) {
    vocabulary.push(`w${i}`);
  }
  let bad = 0;
  for (let round = 0; round < 1500; round++) {
    const pairs: string[][] = [];
    const pairCount = nextInt(7);
    for (let p = 0; p < pairCount; p++) {
      const i = nextInt(vocabulary.length);
      let j = nextInt(vocabulary.length - 1);
      if (j >= i) {
        j++;                                   // two distinct words, like sampling without replacement
      }
      pairs.push([vocabulary[i], vocabulary[j]]);
    }
    const s1 = randomSentence(nextInt, vocabulary);
    const s2 = randomSentence(nextInt, vocabulary);
    if (equivalent(s1, s2, pairs) !== equivalentByGraphSearch(s1, s2, pairs, false)
        || equivalentTransitive(s1, s2, pairs) !== equivalentByGraphSearch(s1, s2, pairs, true)) {
      bad++;
    }
  }
  check(10, bad === 0, `1500 seeded random sentence pairs: both versions match a graph-search oracle | Bad: ${bad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
