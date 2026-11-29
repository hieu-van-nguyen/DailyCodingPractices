/*
 * This problem was asked by Facebook.
 *
 * Given a start word, an end word, and a dictionary of valid words, find
 * the shortest transformation sequence from start to end such that only
 * one letter is changed at each step of the sequence, and each transformed
 * word exists in the dictionary. If there is no possible transformation,
 * return null. Each word in the dictionary have the same length as start
 * and end and is lowercase.
 *
 * For example, given start = "dog", end = "cat", and dictionary =
 * {"dot", "dop", "dat", "cat"}, return ["dog", "dot", "dat", "cat"].
 *
 * Given start = "dog", end = "cat", and dictionary = {"dot", "tod", "dat",
 * "dar"}, return null as there is no possible transformation from dog to
 * cat
 */

export {};

/**
 * Breadth-first search over words, where two words are neighbours if they differ in exactly one letter and
 * the neighbour is in the dictionary. BFS reaches `end` along a shortest sequence, and parent links let
 * us rebuild it. The start word need not be in the dictionary; every later word (including `end`) must
 * be.
 *
 * Several shortest sequences can exist; one of them is returned. start equals end returns [start].
 * Returns null if no sequence exists.
 *
 * Time Complexity: O(n * L * 26), where n is the number of words and L the word length
 * Space Complexity: O(n)
 */
function wordLadder(start: string, end: string, dictionary: Iterable<string>): string[] | null {
  const words = new Set<string>(dictionary);
  if (start === end) {
    return [start];
  }
  if (!words.has(end)) {
    return null;
  }

  const parent = new Map<string, string | null>();
  parent.set(start, null);
  const queue: string[] = [start];
  let head = 0;
  while (head < queue.length) {
    const word = queue[head++];
    const letters = word.split("");
    for (let i = 0; i < letters.length; i++) {
      const original = letters[i];
      for (let code = 97; code <= 122; code++) {
        const letter = String.fromCharCode(code);
        if (letter === original) {
          continue;
        }
        letters[i] = letter;
        const candidate = letters.join("");
        if (words.has(candidate) && !parent.has(candidate)) {
          parent.set(candidate, word);
          if (candidate === end) {
            const path: string[] = [];
            for (let step: string | null = candidate; step !== null; step = parent.get(step) ?? null) {
              path.push(step);
            }
            path.reverse();
            return path;
          }
          queue.push(candidate);
        }
      }
      letters[i] = original;
    }
  }
  return null;
}

function isValidLadder(path: string[], start: string, end: string, dictionary: Set<string>): boolean {
  if (path[0] !== start || path[path.length - 1] !== end) {
    return false;
  }
  for (let i = 1; i < path.length; i++) {
    if (!dictionary.has(path[i])) {
      return false;
    }
  }
  for (let i = 0; i + 1 < path.length; i++) {
    const x = path[i];
    const y = path[i + 1];
    if (x.length !== y.length) {
      return false;
    }
    let differences = 0;
    for (let j = 0; j < x.length; j++) {
      if (x.charAt(j) !== y.charAt(j)) {
        differences++;
      }
    }
    if (differences !== 1) {
      return false;
    }
  }
  return true;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java List.toString() style: [a, b], or "null". */
function fmt(list: string[] | null): string {
  return list === null ? "null" : `[${list.join(", ")}]`;
}

function sameList(a: string[] | null, b: string[]): boolean {
  return a !== null && a.length === b.length && a.every((x, i) => x === b[i]);
}

function main(): void {
  let result = wordLadder("dog", "cat", new Set(["dot", "dop", "dat", "cat"]));
  check(
    1,
    sameList(result, ["dog", "dot", "dat", "cat"]),
    `prompt example | Expected: [dog, dot, dat, cat], Got: ${fmt(result)}`,
  );

  result = wordLadder("dog", "cat", new Set(["dot", "tod", "dat", "dar"]));
  check(2, result === null, `no transformation exists | Expected: null, Got: ${fmt(result)}`);

  let dictionary = new Set(["hot", "dot", "dog", "lot", "log", "cog"]);
  result = wordLadder("hit", "cog", dictionary);
  const ok = result !== null && result.length === 5 && isValidLadder(result, "hit", "cog", dictionary);
  check(3, ok, `several shortest ladders exist: any valid 5-word one | Got: ${fmt(result)}`);

  result = wordLadder("hit", "cog", new Set(["hot", "dot", "dog", "lot", "log"]));
  check(4, result === null, `end word missing from the dictionary | Expected: null, Got: ${fmt(result)}`);

  result = wordLadder("same", "same", new Set<string>());
  check(5, sameList(result, ["same"]), `start equals end | Expected: [same], Got: ${fmt(result)}`);

  result = wordLadder("cat", "cot", new Set(["cot"]));
  check(6, sameList(result, ["cat", "cot"]), `one step | Expected: [cat, cot], Got: ${fmt(result)}`);

  // BFS must return the SHORTEST sequence even when a longer one exists.
  dictionary = new Set(["bat", "bit", "bot", "cot", "cog", "cut", "cat", "cit"]);
  result = wordLadder("bat", "cat", dictionary);
  check(
    7,
    sameList(result, ["bat", "cat"]),
    `shortest wins over a longer path | Expected: [bat, cat], Got: ${fmt(result)}`,
  );

  result = wordLadder("abc", "abd", []);
  check(8, result === null, `empty dictionary | Expected: null, Got: ${fmt(result)}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
