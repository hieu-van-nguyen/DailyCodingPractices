/*
 * This problem was asked by Dropbox.
 *
 * Given a list of words, determine whether the words can be chained to form
 * a circle. A word X can be placed in front of another word Y in a circle if
 * the last character of X is same as the first character of Y.
 *
 * For example, the words ['chair', 'height', 'racket', touch', 'tunic'] can
 * form the following circle: chair --> racket --> touch --> height --> tunic
 * --> chair
 */

export {};

interface Step {
  readonly letter: number;
  readonly via: number;
}

/** Code point of the first character of a non-empty string (Java codePointAt(0)). */
function firstCodePoint(word: string): number {
  return word.codePointAt(0) as number;
}

/** Code point that ends a non-empty string (Java codePointBefore(length)). */
function lastCodePoint(word: string): number {
  const n = word.length;
  const low = word.charCodeAt(n - 1);
  if (low >= 0xdc00 && low <= 0xdfff && n >= 2) {
    const high = word.charCodeAt(n - 2);
    if (high >= 0xd800 && high <= 0xdbff) {
      return (high - 0xd800) * 0x400 + (low - 0xdc00) + 0x10000;
    }
  }
  return low;
}

/**
 * Model every word as a directed edge from its first letter to its last letter (letters are Unicode code
 * points). Chaining all the words into a circle is then an Eulerian circuit: a closed walk that uses every
 * edge exactly once. Such a circuit exists exactly when
 * 1. every letter has as many words starting with it as ending with it (in-degree equals out-degree),
 *    and
 * 2. all the words are connected to one another through shared letters.
 *
 * When both hold, Hierholzer's algorithm builds the circuit: walk along unused edges until stuck (back at
 * the start, because degrees balance), and splice in sub-loops while backing out.
 *
 * Returns the words in circle order (the last word's final letter equals the first word's first letter),
 * or null if no circle exists. The circle starts with the first word of the input. An empty list returns
 * null (there is nothing to form a circle with), and an empty (or null) string in the list raises
 * an Error (Java IllegalArgumentException).
 *
 * Time Complexity: O(n) edges and letters
 * Space Complexity: O(n)
 */
function wordCircle(words: (string | null)[]): string[] | null {
  for (const word of words) {
    if (word === null || word === undefined || word.length === 0) {
      throw new Error("words must not be empty");
    }
  }
  if (words.length === 0) {
    return null;
  }
  const list = words as string[];

  const balance = new Map<number, number>();
  const adjacent = new Map<number, number[]>();
  for (let index = 0; index < list.length; index++) {
    const word = list[index];
    const first = firstCodePoint(word);
    const last = lastCodePoint(word);
    balance.set(first, (balance.get(first) ?? 0) + 1);
    balance.set(last, (balance.get(last) ?? 0) - 1);
    const edges = adjacent.get(first);
    if (edges === undefined) {
      adjacent.set(first, [index]);
    } else {
      edges.push(index);
    }
  }
  for (const value of balance.values()) {
    if (value !== 0) {
      return null;
    }
  }

  const stack: Step[] = [{ letter: firstCodePoint(list[0]), via: -1 }];
  const circuit: number[] = [];
  while (stack.length > 0) {
    const top = stack[stack.length - 1];
    const unused = adjacent.get(top.letter);
    if (unused !== undefined && unused.length > 0) {
      const index = unused.pop() as number;
      stack.push({ letter: lastCodePoint(list[index]), via: index });
    } else {
      stack.pop();
      if (top.via !== -1) {
        circuit.push(top.via);
      }
    }
  }

  if (circuit.length !== list.length) {
    return null; // some words are not connected to the rest
  }
  const result: string[] = [];
  for (let i = circuit.length - 1; i >= 0; i--) {
    result.push(list[circuit[i]]);
  }
  return result;
}

function canFormCircle(words: string[]): boolean {
  return wordCircle(words) !== null;
}

/** Independent oracle: try every ordering of the words and test the circle condition. */
function canFormCircleBruteForce(words: string[]): boolean {
  if (words.length === 0) {
    return false;
  }
  return anyOrderingCloses(words, [], new Array<boolean>(words.length).fill(false));
}

function anyOrderingCloses(words: string[], order: string[], used: boolean[]): boolean {
  const n = words.length;
  if (order.length === n) {
    for (let i = 0; i < n; i++) {
      const current = order[i];
      const next = order[(i + 1) % n];
      if (lastCodePoint(current) !== firstCodePoint(next)) {
        return false;
      }
    }
    return true;
  }
  for (let i = 0; i < n; i++) {
    if (!used[i]) {
      used[i] = true;
      order.push(words[i]);
      const found = anyOrderingCloses(words, order, used);
      order.pop();
      used[i] = false;
      if (found) {
        return true;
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

/** mulberry32 PRNG returning values in [0, 1); the stream differs from Java's Random. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

/** Java List.toString() style: [a, b], or "null". */
function fmt(list: string[] | null): string {
  return list === null ? "null" : `[${list.join(", ")}]`;
}

function isValidCircle(words: string[], circle: string[]): boolean {
  const sortedWords = [...words].sort();
  const sortedCircle = [...circle].sort();
  if (sortedWords.length !== sortedCircle.length || sortedWords.some((w, i) => w !== sortedCircle[i])) {
    return false;
  }
  for (let i = 0; i < circle.length; i++) {
    const current = circle[i];
    const next = circle[(i + 1) % circle.length];
    if (current.charAt(current.length - 1) !== next.charAt(0)) {
      return false;
    }
  }
  return true;
}

function main(): void {
  let words = ["chair", "height", "racket", "touch", "tunic"];
  let circle = wordCircle(words);
  const ok = circle !== null && isValidCircle(words, circle) && circle[0] === "chair";
  check(1, ok, `prompt example | Got: ${fmt(circle)}`);

  check(2, wordCircle(["ab", "bc", "cd"]) === null, "a chain that does not close | Expected: null");
  check(3, wordCircle(["ab", "bc", "ca"]) !== null, "a triangle of letters | Expected: a circle");
  const single = wordCircle(["aba"]);
  check(
    4,
    single !== null && single.length === 1 && single[0] === "aba",
    "a word that starts and ends with the same letter is a circle by itself",
  );
  check(5, wordCircle(["ab"]) === null, "a lone word with different ends | Expected: null");
  check(6, wordCircle([]) === null, "empty list | Expected: null");

  // Degrees are balanced, but {a, b} and {c, d} never meet: two separate circles, not one.
  check(7, wordCircle(["ab", "ba", "cd", "dc"]) === null, "balanced degrees but disconnected | Expected: null");

  words = ["ab", "ba", "ab", "ba"];
  circle = wordCircle(words);
  check(8, circle !== null && isValidCircle(words, circle), `repeated words are used once each | Got: ${fmt(circle)}`);

  // A figure of eight: two loops sharing the letter 'a' must be spliced together.
  words = ["ab", "ba", "ac", "ca"];
  circle = wordCircle(words);
  check(
    9,
    circle !== null && isValidCircle(words, circle),
    `two loops through one letter are spliced into one circle | Got: ${fmt(circle)}`,
  );

  let raised = false;
  try {
    wordCircle(["ab", ""]);
  } catch (e: unknown) {
    if (e instanceof Error) {
      raised = true;
    }
  }
  check(10, raised, "empty word raises IllegalArgumentException");

  const rng = mulberry32(65);
  let bad = 0;
  let sawTrue = false;
  let sawFalse = false;
  let firstBad = "";
  const alphabet = "abc";
  for (let round = 0; round < 500; round++) {
    const count = nextInt(rng, 7);
    const random: string[] = [];
    for (let w = 0; w < count; w++) {
      let sb = "";
      const length = 1 + nextInt(rng, 3);
      for (let c = 0; c < length; c++) {
        sb += alphabet.charAt(nextInt(rng, alphabet.length));
      }
      random.push(sb);
    }
    const found = wordCircle(random);
    if (found !== null) {
      sawTrue = true;
    } else {
      sawFalse = true;
    }
    if ((found !== null) !== canFormCircleBruteForce(random) || (found !== null && !isValidCircle(random, found))) {
      if (bad === 0) {
        firstBad = fmt(random);
      }
      bad++;
    }
  }
  check(
    11,
    bad === 0 && sawTrue && sawFalse,
    `500 seeded random word lists match an all-orderings search; every circle returned is valid | Bad: ${bad} ${firstBad}`,
  );

  // Extra (beyond the Python suite): a long chain of words closing into one big circle.
  const ring: string[] = [];
  const size = 50_000;
  const firsts = ["a", "b", "c"];
  const lasts = ["b", "c", "a"];
  for (let i = 0; i < size; i++) {
    ring.push(firsts[i % 3] + lasts[i % 3]);
  }
  const ringCircle = wordCircle(ring);
  check(
    12,
    size % 3 === 2 ? ringCircle === null : ringCircle !== null && isValidCircle(ring, ringCircle),
    "50000 words around the letters a, b, c are chained (or rejected when the cycle does not close)",
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
