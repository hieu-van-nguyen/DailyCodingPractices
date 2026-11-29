/*
 * This problem was asked by Zillow.
 *
 * A ternary search tree is a trie-like data structure where each node may
 * have up to three children. Here is an example which represents the words
 * code, cob, be, ax, war, and we.
 *
 *        c
 *     /  |  \
 *    b   o   w
 *  / |   |   |
 * a  e   d   a
 * |    / |   | \
 * x   b  e   r  e
 *
 * The tree is structured according to the following rules:
 *
 * - left child nodes link to words lexicographically earlier than the parent
 *   prefix
 * - right child nodes link to words lexicographically later than the parent
 *   prefix
 * - middle child nodes continue the current word
 *
 * For instance, since code is the first word inserted in the tree, and cob
 * lexicographically precedes cod, cob is represented as a left child
 * extending from cod.
 *
 * Implement insertion and search functions for a ternary search tree.
 */

export {};

class TstNode {
  readonly ch: string;     // exactly one UTF-16 code unit
  left: TstNode | null = null;
  middle: TstNode | null = null;
  right: TstNode | null = null;
  isWord: boolean = false;

  constructor(ch: string) {
    this.ch = ch;
  }
}

interface Frame {
  node: TstNode | null;
  text: string;
  emit: boolean;
}

/**
 * Each node holds ONE character and three links. While matching a word, compare its current character with the
 * node's: smaller goes to the LEFT link, larger to the RIGHT link (both stay on the same character position of the
 * word, just trying a different sibling), and equal follows the MIDDLE link to the next character. A node marked
 * `isWord` ends a stored word, which is how "be" and "bed" can both live on the same path.
 *
 * The shape depends on insertion order, exactly as in the prompt, where code goes in first so its letters form
 * the central spine and the later words hang off it (cob branches left from the 'd' of "cod"). Everything is
 * iterative, so long words cannot overflow the stack. Characters are compared as UTF-16 chars.
 *
 * Words must be non-empty strings (Error otherwise). Insertion is idempotent.
 * n = number of words, L = word length: insert / search / startsWith: O(L + depth of sibling chains), O(log n + L)
 * on average for random insertion order, O(n * L) worst case.
 */
class TernarySearchTree {
  /** Exposed (not private) so the test can check the tree shape, like Java's same-class access. */
  root: TstNode | null = null;
  private count: number = 0;

  /** Number of distinct words stored. */
  size(): number {
    return this.count;
  }

  private static checkWord(word: string | null): asserts word is string {
    if (word === null || word === undefined || word.length === 0) {
      throw new Error("a word must be a non-empty string");
    }
  }

  /** Adds `word`; returns true if it was new, false if it was already stored. */
  insert(word: string | null): boolean {
    TernarySearchTree.checkWord(word);
    if (this.root === null) {
      this.root = new TstNode(word.charAt(0));
    }
    let node: TstNode = this.root;
    let index = 0;
    while (true) {
      const c = word.charAt(index);
      if (c < node.ch) {
        if (node.left === null) {
          node.left = new TstNode(c);
        }
        node = node.left;
      } else if (c > node.ch) {
        if (node.right === null) {
          node.right = new TstNode(c);
        }
        node = node.right;
      } else {
        if (index === word.length - 1) {
          const isNew = !node.isWord;
          node.isWord = true;
          if (isNew) {
            this.count++;
          }
          return isNew;
        }
        index++;
        if (node.middle === null) {
          node.middle = new TstNode(word.charAt(index));
        }
        node = node.middle;
      }
    }
  }

  /** The node reached after matching all of `text` (non-empty), or null. */
  private find(text: string): TstNode | null {
    let node = this.root;
    let index = 0;
    while (node !== null) {
      const c = text.charAt(index);
      if (c < node.ch) {
        node = node.left;
      } else if (c > node.ch) {
        node = node.right;
      } else if (index === text.length - 1) {
        return node;
      } else {
        index++;
        node = node.middle;
      }
    }
    return null;
  }

  /** True if exactly `word` was inserted (a mere prefix of a stored word does not count). */
  search(word: string | null): boolean {
    if (word === null || word.length === 0) {
      return false;
    }
    const node = this.find(word);
    return node !== null && node.isWord;
  }

  /** Same as `search` (the Python `in` operator). */
  contains(word: string | null): boolean {
    return this.search(word);
  }

  /**
   * All stored words beginning with `prefix`, in alphabetical order (the empty prefix lists everything).
   */
  startsWith(prefix: string | null): string[] {
    const words: string[] = [];
    let start: TstNode | null;
    let base: string;
    if (prefix === null || prefix.length === 0) {
      start = this.root;
      base = "";
    } else {
      const node = this.find(prefix);
      if (node === null) {
        return [];
      }
      if (node.isWord) {
        words.push(prefix);
      }
      start = node.middle;
      base = prefix;
    }
    const stack: Frame[] = [];
    stack.push({ node: start, text: base, emit: false });
    // in-order walk: left subtree, this character (and the word ending here), middle subtree, then right subtree
    while (stack.length > 0) {
      const frame = stack.pop() as Frame;
      const node = frame.node;
      if (node === null) {
        continue;
      }
      if (!frame.emit) {
        stack.push({ node: node.right, text: frame.text, emit: false });
        stack.push({ node: node.middle, text: frame.text + node.ch, emit: false });
        if (node.isWord) {
          stack.push({ node, text: frame.text + node.ch, emit: true });
        }
        stack.push({ node: node.left, text: frame.text, emit: false });
      } else {
        words.push(frame.text);
      }
    }
    return words;
  }
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Seeded PRNG in [0, 1) (the stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

function randomWord(rng: () => number, length: number): string {
  let sb = "";
  for (let i = 0; i < length; i++) {
    sb += "abc".charAt(nextInt(rng, 3));
  }
  return sb;
}

function listEquals(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** Java List.toString() style: [a, b]. */
function fmt(list: readonly string[]): string {
  return `[${list.join(", ")}]`;
}

function shapeMatchesPrompt(tree: TernarySearchTree): boolean {
  // Optional chaining plays the role of Java's catch (NullPointerException): a missing link means "no match".
  const r = tree.root;
  return r?.ch === "c" && r.left?.ch === "b" && r.right?.ch === "w" && r.middle?.ch === "o"
    && r.left?.left?.ch === "a" && r.left?.middle?.ch === "e" && r.left?.left?.middle?.ch === "x"
    && r.middle?.middle?.ch === "d" && r.middle?.middle?.left?.ch === "b"
    && r.middle?.middle?.middle?.ch === "e" && r.right?.middle?.ch === "a"
    && r.right?.middle?.middle?.ch === "r" && r.right?.middle?.right?.ch === "e";
}

function main(): void {
  const promptWords = ["code", "cob", "be", "ax", "war", "we"];
  const tree = new TernarySearchTree();
  let allNew = true;
  for (const w of promptWords) {
    allNew = tree.insert(w) && allNew;
  }
  check(1, allNew && tree.size() === 6, "the prompt's six words are all inserted as new");

  let allFound = true;
  for (const w of promptWords) {
    allFound = tree.search(w) && allFound;
  }
  check(2, allFound, "every inserted word is found");

  const absent = ["co", "cod", "codes", "b", "a", "wa", "w", "x", "cat", "zebra", "wars", "web"];
  const wronglyFound: string[] = [];
  for (const w of absent) {
    if (tree.search(w)) {
      wronglyFound.push(w);
    }
  }
  check(3, wronglyFound.length === 0, `prefixes and unrelated words are not found | Wrongly found: ${fmt(wronglyFound)}`);

  check(4, shapeMatchesPrompt(tree), "the tree has exactly the prompt's shape (b, o, w under c; cob hangs LEFT "
    + "of the d in cod; 'we' is the RIGHT sibling of the a in war)");

  check(5, !tree.insert("code") && tree.size() === 6, "inserting a word again is a no-op that reports false");
  tree.insert("codes");
  tree.insert("co");
  check(6, tree.search("co") && tree.search("code") && tree.search("codes") && !tree.search("cod")
      && tree.size() === 8,
    "words that are prefixes of each other coexist (co, code, codes) while the unstored 'cod' is still "
    + "absent");

  check(7, listEquals(tree.startsWith("co"), ["co", "cob", "code", "codes"])
      && listEquals(tree.startsWith("w"), ["war", "we"]) && tree.startsWith("zz").length === 0,
    `prefix listing in alphabetical order | Got: ${fmt(tree.startsWith("co"))}`);
  check(8, listEquals(tree.startsWith(""), ["ax", "be", "co", "cob", "code", "codes", "war", "we"]),
    "the empty prefix lists every word, sorted");

  // The Python test also passes the non-string 5, which Java's types rule out; null is the nearest case.
  const notRaised: string[] = [];
  const badWords: (string | null)[] = ["", null];
  for (const bad of badWords) {
    try {
      tree.insert(bad);
      notRaised.push(String(bad));
    } catch (expected: unknown) {
      // expected
    }
  }
  check(9, notRaised.length === 0 && !tree.search("") && !tree.search(null)
      && !new TernarySearchTree().search("x"),
    "empty and null words raise an Error on insert; searching an empty tree or for \"\" "
    + "is just false");

  const rng = mulberry32(155);
  let bad = 0;
  for (let round = 0; round < 300; round++) {
    const count = nextInt(rng, 26);
    const random = new TernarySearchTree();
    const stored = new Set<string>();
    for (let i = 0; i < count; i++) {
      const word = randomWord(rng, 1 + nextInt(rng, 5));
      random.insert(word);
      stored.add(word);
    }
    const storedSorted = [...stored].sort();
    const probes: string[] = [];
    for (let i = 0; i < 40; i++) {
      probes.push(randomWord(rng, 1 + nextInt(rng, 6)));
    }
    const prefix = probes[nextInt(rng, probes.length)];
    let ok = random.size() === stored.size;
    for (const p of probes) {
      ok = (random.search(p) === stored.has(p)) && ok;
    }
    ok = listEquals(random.startsWith(""), storedSorted) && ok;
    const expectedWithPrefix = storedSorted.filter((w) => w.startsWith(prefix));
    ok = listEquals(random.startsWith(prefix), expectedWithPrefix) && ok;
    if (!ok) {
      bad++;
    }
  }
  check(10, bad === 0, "300 seeded random dictionaries: size, search, prefix listing and full listing all match "
    + `a sorted set | Bad: ${bad}`);

  const longTree = new TernarySearchTree();
  const longWord = "a".repeat(50_000);
  longTree.insert(longWord);
  check(11, longTree.search(longWord) && !longTree.search("a".repeat(49_999)),
    "a 50000-letter word (no recursion)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
