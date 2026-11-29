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

export {};

class PrefixNode {
  readonly children: Map<string, PrefixNode> = new Map();
  passCount: number = 0;      // how many words go through this node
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
function shortestUniquePrefixes(words: readonly string[]): string[] {
  const root = new PrefixNode();
  for (const word of words) {
    let node = root;
    for (let i = 0; i < word.length; i++) {
      const c = word.charAt(i);
      let next = node.children.get(c);
      if (next === undefined) {
        next = new PrefixNode();
        node.children.set(c, next);
      }
      node = next;
      node.passCount++;
    }
  }

  const prefixes: string[] = [];
  for (const word of words) {
    let node = root;
    let end = word.length;
    for (let i = 0; i < word.length; i++) {
      node = node.children.get(word.charAt(i)) as PrefixNode;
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

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function countStartingWith(words: readonly string[], prefix: string): number {
  let count = 0;
  for (const other of words) {
    if (other.startsWith(prefix)) {
      count++;
    }
  }
  return count;
}

function listEquals(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** Java List.toString() style: [a, b]. */
function fmt(list: readonly string[]): string {
  return `[${list.join(", ")}]`;
}

function main(): void {
  const inputs: string[][] = [
    ["dog", "cat", "apple", "apricot", "fish"],
    [],
    ["solo"],
    ["abc", "abd"],                // differ only at the last letter
    ["app", "apple"],              // a word that is a prefix of another keeps all of itself
    ["same", "same"],              // duplicates can't be told apart
    ["a", "b", "c"],
    ["zebra", "zoo", "zen"],
  ];
  const expecteds: string[][] = [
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
    const ok = listEquals(result, expecteds[i]) && listEquals(words, snapshot);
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

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
