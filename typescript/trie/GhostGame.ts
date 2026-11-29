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

export {};

class TrieNode {
  // Insertion-ordered; keys are sorted where order matters (Java used a TreeMap).
  readonly children: Map<string, TrieNode> = new Map();
  isWord = false;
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
function winningFirstLetters(dictionary: Iterable<string>): string[] {
  const root = new TrieNode();
  for (const word of dictionary) {
    let node = root;
    for (let i = 0; i < word.length; i++) {
      const c = word.charAt(i);
      let next = node.children.get(c);
      if (next === undefined) {
        next = new TrieNode();
        node.children.set(c, next);
      }
      node = next;
    }
    node.isWord = true;
  }

  const memo = new Map<TrieNode, boolean>();   // keyed by object reference (identity)
  const result: string[] = [];
  const keys = [...root.children.keys()].sort();
  for (const key of keys) {
    const child = root.children.get(key) as TrieNode;
    if (!child.isWord && !moverWins(child, memo)) {
      result.push(key);
    }
  }
  return result;
}

function moverWins(node: TrieNode, memo: Map<TrieNode, boolean>): boolean {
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
function winningFirstLettersByStrings(dictionary: Iterable<string>): string[] {
  const words = new Set<string>(dictionary);
  const firstLetterSet = new Set<string>();
  for (const word of words) {
    firstLetterSet.add(word.charAt(0));
  }
  const firstLetters = [...firstLetterSet].sort();
  const result: string[] = [];
  for (const letter of firstLetters) {
    if (!words.has(letter) && !moverWinsByStrings(words, letter)) {
      result.push(letter);
    }
  }
  return result;
}

function moverWinsByStrings(words: Set<string>, prefix: string): boolean {
  const letterSet = new Set<string>();
  for (const word of words) {
    if (word.startsWith(prefix) && word.length > prefix.length) {
      letterSet.add(word.charAt(prefix.length));
    }
  }
  const letters = [...letterSet].sort();
  for (const letter of letters) {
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

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function fmt(list: string[]): string {
  return `[${list.join(", ")}]`;
}

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

/** Seeded PRNG (the stream differs from Java's Random). */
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

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

function main(): void {
  let result = winningFirstLetters(["cat", "calf", "dog", "bear"]);
  check(1, sameList(result, ["b", "c"]),
    `prompt dictionary: b and c win (the prompt says only b; see the erratum) | Expected: [b, c], Got: ${fmt(result)}`);

  // The prompt's sample game: with "ghost" the fifth letter is typed by Player 1, so Player 1 loses.
  result = winningFirstLetters(["ghost"]);
  check(2, result.length === 0, "one five-letter word: Player 1 types the 1st, 3rd and 5th letters, so Player 1 "
    + `must finish it | Expected: [], Got: ${fmt(result)}`);

  result = winningFirstLetters(["ghos"]);
  check(3, sameList(result, ["g"]),
    `a four-letter word: Player 2 types the last letter and loses | Expected: [g], Got: ${fmt(result)}`);

  result = winningFirstLetters(["a", "bc"]);
  check(4, sameList(result, ["b"]),
    `a one-letter word is a losing start; 'bc' ends on Player 2's letter | Got: ${fmt(result)}`);

  result = winningFirstLetters(["abc", "abd"]);
  check(5, result.length === 0,
    `both words end on the third letter, which Player 1 must type | Expected: [], Got: ${fmt(result)}`);

  check(6, winningFirstLetters([]).length === 0, "empty dictionary");

  result = winningFirstLetters(["car", "cart"]);
  check(7, result.length === 0,
    `a word that is the prefix of another: whoever types the r of car loses | Got: ${fmt(result)}`);

  const rng = mulberry32(78);
  const alphabet = "abc";
  const bad: string[][] = [];
  let nonempty = 0;
  for (let round = 0; round < 500; round++) {
    const unique = new Set<string>();
    const wordCount = nextInt(rng, 8);
    for (let w = 0; w < wordCount; w++) {
      let sb = "";
      const length = 1 + nextInt(rng, 5);
      for (let i = 0; i < length; i++) {
        sb += alphabet.charAt(nextInt(rng, alphabet.length));
      }
      unique.add(sb);
    }
    const words = [...unique];
    const ours = winningFirstLetters(words);
    const theirs = winningFirstLettersByStrings(words);
    if (ours.length > 0) {
      nonempty++;
    }
    if (!sameList(ours, theirs)) {
      bad.push(words);
    }
  }
  const ok = bad.length === 0 && nonempty > 20 && nonempty < 480;
  check(8, ok, `500 seeded random dictionaries match the plain-string game search (${nonempty}`
    + ` have a winning letter) | Bad: [${bad.slice(0, 2).map(fmt).join(", ")}]`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
