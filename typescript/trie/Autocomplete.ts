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

export {};

class TrieNode {
  readonly children: Map<string, TrieNode> = new Map();
  isWord = false;
}

class Autocomplete {
  private readonly root = new TrieNode();

  /**
   * Preprocesses the dictionary into a trie so a query only needs to walk down prefix.length characters and
   * then collect everything below that node, instead of scanning every word.
   *
   * Time Complexity: build O(total characters); query O(p + m) where p is the prefix length and m is the
   * number of characters in all matches.
   * Space Complexity: O(total characters) for the trie.
   */
  constructor(words: Iterable<string> | null = null) {
    if (words !== null) {
      for (const word of words) {
        this.add(word);
      }
    }
  }

  add(word: string): void {
    let node = this.root;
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

  /** Returns every stored word that starts with the prefix (the empty prefix matches everything). */
  query(prefix: string): string[] {
    let node: TrieNode | undefined = this.root;
    for (let i = 0; i < prefix.length; i++) {
      node = node.children.get(prefix.charAt(i));
      if (node === undefined) {
        return [];
      }
    }

    const matches: string[] = [];
    this.collect(node, prefix, matches);
    return matches;
  }

  private collect(node: TrieNode, path: string, matches: string[]): void {
    if (node.isWord) {
      matches.push(path);
    }
    for (const [ch, child] of node.children) {
      this.collect(child, path + ch, matches);
    }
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

function sorted(list: string[]): string[] {
  return [...list].sort();
}

function fmt(list: string[]): string {
  return `[${list.join(", ")}]`;
}

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function main(): void {
  const words: string[] = ["dog", "deer", "deal"];
  const ac = new Autocomplete(words);

  const prefixes: string[] = ["de", "d", "dog", "cat", ""];
  const expecteds: string[][] = [
    ["deal", "deer"],
    ["deal", "deer", "dog"],
    ["dog"],
    [],                          // no matches
    ["deal", "deer", "dog"],     // empty prefix matches everything
  ];

  let number = 0;
  for (let i = 0; i < prefixes.length; i++) {
    number++;
    const result = sorted(ac.query(prefixes[i] as string));
    const expected = sorted(expecteds[i] as string[]);
    check(number, sameList(result, expected), `Prefix: '${prefixes[i]}' | Expected: ${fmt(expected)}, Got: ${fmt(result)}`);
  }

  const grown = new Autocomplete(["car", "car", "cart"]);
  grown.add("cat");
  number++;
  check(number, sameList(sorted(grown.query("car")), ["car", "cart"]) && sorted(grown.query("ca")).length === 3
    && grown.query("cars").length === 0, "duplicates are stored once, words can be added later, longer prefix misses");

  number++;
  check(number, new Autocomplete().query("").length === 0 && new Autocomplete().query("a").length === 0,
    "an empty autocomplete returns nothing");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
