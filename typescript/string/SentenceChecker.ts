/*
 * This problem was asked by Nest.
 *
 * Create a basic sentence checker that takes in a stream of characters and
 * determines whether they form valid sentences. If a sentence is valid, the
 * program should print it out.
 *
 * We can consider a sentence valid if it conforms to the following rules:
 *
 * The sentence must start with a capital letter, followed by a lowercase
 * letter or a space.
 * All other characters must be lowercase letters, separators (,,;,:) or
 * terminal marks (.,?,!, and the interrobang U+203D).
 * There must be a single space between each word.
 * The sentence must end with a terminal mark immediately following a word.
 */

export {};

/** A one-shot stream of characters (UTF-16 units, each a one-character string), like Java's Iterator<Character>. */
interface CharIterator {
  hasNext(): boolean;
  next(): string;
}

const TERMINAL_MARKS = ".?!\u203D";
const SEPARATORS = ",;:";

/**
 * The grammar as a regular expression, kept as an independent oracle for isValidSentence: a capital
 * letter that is followed by lowercase letters, or by a space when it is a one-letter word; then any number
 * of (optional separator, single space, lowercase word); then the terminal mark.
 */
const SENTENCE = /^[A-Z](?:[a-z]+|(?= ))(?:[,;:]? [a-z]+)*[.?!\u203D]$/;

function isLower(c: string): boolean {
  return c >= "a" && c <= "z";
}

/**
 * True if text (ending with its terminal mark) satisfies every rule. This is a hand-written
 * linear-time scan of the same grammar as SENTENCE (a regex with a repeated group can overflow the
 * stack on very long sentences).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function isValidSentence(text: string): boolean {
  const n = text.length;
  if (n < 2 || text.charAt(0) < "A" || text.charAt(0) > "Z") {
    return false;
  }
  let i = 1;
  const start = i;
  while (i < n && isLower(text.charAt(i))) {
    i++;
  }
  if (i === start && !(i < n && text.charAt(i) === " ")) {
    return false; // a capital must be followed by a lowercase letter or a space
  }
  while (true) {
    if (i === n - 1 && TERMINAL_MARKS.indexOf(text.charAt(i)) >= 0) {
      return true;
    }
    if (i < n && SEPARATORS.indexOf(text.charAt(i)) >= 0) {
      i++;
    }
    if (i >= n || text.charAt(i) !== " ") {
      return false;
    }
    i++;
    const wordStart = i;
    while (i < n && isLower(text.charAt(i))) {
      i++;
    }
    if (i === wordStart) {
      return false;
    }
  }
}

// Java's Character.isWhitespace || isSpaceChar || U+0085: Unicode separators (Z*) plus the ASCII/C1 whitespace controls.
const SPACE_PATTERN = /^[\p{Z}\t\n\u000B\f\r\u001C-\u001F\u0085]$/u;

/** Python's str.isspace() equivalent for the characters that matter here. */
function isSpace(c: string): boolean {
  return SPACE_PATTERN.test(c);
}

/** Lazy iterator over the valid sentences of a character stream (hasNext()/next() shape, also iterable). */
class SentenceIterator implements Iterator<string> {
  private pending: string | null = null;
  private readonly characters: CharIterator;

  constructor(characters: CharIterator) {
    this.characters = characters;
  }

  hasNext(): boolean {
    if (this.pending === null) {
      this.pending = this.advance();
    }
    return this.pending !== null;
  }

  nextSentence(): string {
    if (!this.hasNext()) {
      throw new Error("NoSuchElementException");
    }
    const result = this.pending as string;
    this.pending = null;
    return result;
  }

  /** Iterator protocol adapter so the instance can be used in for-of / spread. */
  next(): IteratorResult<string> {
    if (!this.hasNext()) {
      return { done: true, value: undefined };
    }
    return { done: false, value: this.nextSentence() };
  }

  [Symbol.iterator](): SentenceIterator {
    return this;
  }

  private advance(): string | null {
    let buffer = "";
    while (this.characters.hasNext()) {
      const c = this.characters.next();
      if (buffer.length === 0 && isSpace(c)) {
        continue;
      }
      buffer += c;
      if (TERMINAL_MARKS.indexOf(c) >= 0) {
        const candidate = buffer;
        buffer = "";
        if (isValidSentence(candidate)) {
          return candidate;
        }
      }
    }
    return null;
  }
}

/** Wraps in-memory text as a one-shot character iterator. */
function charIterator(text: string, counter: number[] | null): CharIterator {
  let index = 0;
  return {
    hasNext(): boolean {
      return index < text.length;
    },
    next(): string {
      if (counter !== null) {
        counter[0]++;
      }
      return text.charAt(index++);
    },
  };
}

/**
 * Reads a stream of characters (consumed one at a time) and yields each valid sentence as soon as its
 * terminal mark arrives; the returned iterator is lazy and never reads past that mark. The input may be a
 * character iterator or text that is already in memory.
 *
 * The stream is cut into candidate sentences at every terminal mark; whitespace between candidates is
 * skipped. A candidate that breaks a rule is simply discarded (and the checker carries on with what follows
 * it). Text that never reaches a terminal mark is not a sentence and is not yielded. Only one candidate is
 * held in memory at a time.
 *
 * Time Complexity: O(total characters)
 * Space Complexity: O(length of the longest candidate)
 */
function validSentences(characters: CharIterator | string): SentenceIterator {
  return new SentenceIterator(typeof characters === "string" ? charIterator(characters, null) : characters);
}

/**
 * Prints each valid sentence from the stream (or in-memory text) to out, as the prompt asks. The default
 * output is standard output.
 */
function checkStream(
  characters: CharIterator | string,
  out: (line: string) => void = (line: string): void => console.log(line),
): void {
  const sentences = validSentences(characters);
  while (sentences.hasNext()) {
    out(sentences.nextSentence());
  }
}

// --- Seeded random (the stream differs from java.util.Random) ---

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

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function collect(iterator: SentenceIterator): string[] {
  const result: string[] = [];
  while (iterator.hasNext()) {
    result.push(iterator.nextSentence());
  }
  return result;
}

/** Java List.toString() format. */
function fmt(list: string[]): string {
  return `[${list.join(", ")}]`;
}

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((v, idx) => v === b[idx]);
}

/** Escapes non-ASCII and control characters so the output does not depend on the console encoding. */
function show(text: string): string {
  let sb = "'";
  for (let idx = 0; idx < text.length; idx++) {
    const c = text.charAt(idx);
    const code = text.charCodeAt(idx);
    if (c === "\n") {
      sb += "\\n";
    } else if (code < 32 || code > 126) {
      sb += "\\u" + code.toString(16).toUpperCase().padStart(4, "0");
    } else {
      sb += c;
    }
  }
  return sb + "'";
}

function main(): void {
  const texts: string[] = [
    "Hello world.",
    "hello world.", // must start with a capital
    "Hello  world.", // two spaces
    "Hello world", // never terminated
    "Hello, world!",
    "Hello world .", // the mark must follow a word directly
    "Is it? Yes it is!",
    "bad one. Good one.",
    "Ok\u203D",
    "I am here.", // a one-letter first word, then a space
    "A.", // a capital must be followed by a lowercase letter or a space
    "Hello World.", // a capital inside a sentence
    "One; two: three, four.",
    "Hi.Bye.",
    "Hello world.\nSecond line here!",
    "Hello1 world.", // digits are not allowed
    "Hello ,world.", // a separator belongs right after a word
    "Wait... what.", // "Wait." is a sentence; ".." and " what." are not
  ];
  const expecteds: string[][] = [
    ["Hello world."],
    [],
    [],
    [],
    ["Hello, world!"],
    [],
    ["Is it?", "Yes it is!"],
    ["Good one."],
    ["Ok\u203D"],
    ["I am here."],
    [],
    [],
    ["One; two: three, four."],
    ["Hi.", "Bye."],
    ["Hello world.", "Second line here!"],
    [],
    [],
    ["Wait."],
  ];

  let testNumber = 0;
  for (let i = 0; i < texts.length; i++) {
    testNumber++;
    const result = collect(validSentences(texts[i]));
    const expected = expecteds[i];
    check(
      testNumber,
      sameList(result, expected),
      `${show(texts[i])} | Expected: ${show(fmt(expected))}, Got: ${show(fmt(result))}`,
    );
  }

  testNumber++;
  const streamText = "Streams work. So do generators!";
  const oneShot = charIterator(streamText, null);
  let ok = sameList(collect(validSentences(oneShot)), ["Streams work.", "So do generators!"]);
  check(testNumber, ok, "the input may be a one-shot iterator of characters");

  testNumber++;
  // System.out capture replaced by an injected output function.
  const captured: string[] = [];
  const source = charIterator("First one. second one. Third one?", null);
  checkStream(source, (line: string): void => {
    captured.push(line);
  });
  check(testNumber, sameList(captured, ["First one.", "Third one?"]), "checkStream prints only the valid sentences");

  testNumber++;
  const read = [0];
  const iterator = validSentences(charIterator("Early one. Late", read));
  const first = iterator.nextSentence();
  check(
    testNumber,
    first === "Early one." && read[0] === "Early one.".length,
    `a sentence is yielded as soon as its mark arrives, without reading further | Read ${read[0]} characters`,
  );

  testNumber++;
  const rng = mulberry32(1234);
  const tokens = ["A", "I", "Hi", "ab", "a", "x", " ", " ", ", ", "; ", ".", "?", "!", "\u203D", "B", ",", "1"];
  let bad = 0;
  let valid = 0;
  for (let round = 0; round < 20000; round++) {
    let text = "";
    const length = nextInt(rng, 9);
    for (let i = 0; i < length; i++) {
      text += tokens[nextInt(rng, tokens.length)];
    }
    const fast = isValidSentence(text);
    if (fast) {
      valid++;
    }
    if (fast !== SENTENCE.test(text)) {
      bad++;
    }
  }
  check(
    testNumber,
    bad === 0 && valid > 30,
    `20000 seeded random strings: the linear scan agrees with the regular-expression grammar (${valid} valid) | Bad: ${bad}`,
  );

  testNumber++;
  const longParts: string[] = ["Many"];
  for (let i = 0; i < 200_000; i++) {
    longParts.push(" word");
  }
  longParts.push(".");
  const longSentence = longParts.join("");
  check(
    testNumber,
    collect(validSentences(longSentence)).length === 1,
    "a 200000-word sentence is validated without stack overflow",
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
