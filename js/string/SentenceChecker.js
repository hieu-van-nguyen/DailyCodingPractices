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

"use strict";

const TERMINAL_MARKS = ".?!\u203D";
const SEPARATORS = ",;:";

/**
 * The grammar as a regular expression, kept as an independent oracle for isValidSentence: a capital
 * letter that is followed by lowercase letters, or by a space when it is a one-letter word; then any number
 * of (optional separator, single space, lowercase word); then the terminal mark.
 */
const SENTENCE = /^[A-Z](?:[a-z]+|(?= ))(?:[,;:]? [a-z]+)*[.?!\u203D]$/;

function isLower(c) {
  return c >= "a" && c <= "z";
}

/** Java's isWhitespace / isSpaceChar / U+0085 equivalent for the characters that matter here. */
const SPACE = /^[\t\n\u000B\f\r\u001C-\u001F\u0085\p{Zs}\p{Zl}\p{Zp}]$/u;
function isSpace(c) {
  return SPACE.test(c);
}

/**
 * True if text (ending with its terminal mark) satisfies every rule. This is a hand-written
 * linear-time scan of the same grammar as SENTENCE (a regex with a repeated group can overflow the
 * stack on very long sentences).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function isValidSentence(text) {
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

/** One-shot character iterator (Java-style hasNext/next); if counter is non-null, counter[0] counts the characters handed out. */
class CharIterator {
  constructor(text, counter = null) {
    this.text = text;
    this.counter = counter;
    this.index = 0;
  }
  hasNext() {
    return this.index < this.text.length;
  }
  next() {
    if (!this.hasNext()) {
      throw new Error("no such element");
    }
    if (this.counter !== null) {
      this.counter[0]++;
    }
    return this.text.charAt(this.index++);
  }
  *[Symbol.iterator]() {
    while (this.hasNext()) {
      yield this.next();
    }
  }
}

/** Adapts a JS iterable (e.g. a generator) of characters to the hasNext/next API, with one element of look-ahead. */
class IterableCharIterator {
  constructor(iterable) {
    this.source = iterable[Symbol.iterator]();
    this.peeked = null;
  }
  hasNext() {
    if (this.peeked === null) {
      this.peeked = this.source.next();
    }
    return !this.peeked.done;
  }
  next() {
    if (!this.hasNext()) {
      throw new Error("no such element");
    }
    const value = this.peeked.value;
    this.peeked = null;
    return value;
  }
}

function toCharIterator(characters) {
  if (typeof characters === "string") {
    return new CharIterator(characters);
  }
  if (characters !== null && typeof characters.hasNext === "function") {
    return characters;
  }
  return new IterableCharIterator(characters);
}

/** Lazy iterator of valid sentences (hasNext/next API, also iterable with for...of). */
class SentenceIterator {
  constructor(characters) {
    this.characters = characters;
    this.pending = null;
  }

  hasNext() {
    if (this.pending === null) {
      this.pending = this.advance();
    }
    return this.pending !== null;
  }

  next() {
    if (!this.hasNext()) {
      throw new Error("no such element");
    }
    const result = this.pending;
    this.pending = null;
    return result;
  }

  advance() {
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

  *[Symbol.iterator]() {
    while (this.hasNext()) {
      yield this.next();
    }
  }
}

/**
 * Reads a stream of characters (consumed one at a time; a string, a hasNext/next iterator or any JS iterable
 * of characters) and yields each valid sentence as soon as its terminal mark arrives; the returned iterator is
 * lazy and never reads past that mark.
 *
 * The stream is cut into candidate sentences at every terminal mark; whitespace between candidates is
 * skipped. A candidate that breaks a rule is simply discarded (and the checker carries on with what follows
 * it). Text that never reaches a terminal mark is not a sentence and is not yielded. Only one candidate is
 * held in memory at a time.
 *
 * Time Complexity: O(total characters)
 * Space Complexity: O(length of the longest candidate)
 */
function validSentences(characters) {
  return new SentenceIterator(toCharIterator(characters));
}

/** Prints each valid sentence from the stream to out (an object with println; defaults to the console), as the prompt asks. */
function checkStream(characters, out = { println: (s) => console.log(s) }) {
  const sentences = validSentences(characters);
  while (sentences.hasNext()) {
    out.println(sentences.next());
  }
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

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

function collect(iterator) {
  const result = [];
  while (iterator.hasNext()) {
    result.push(iterator.next());
  }
  return result;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** Java List.toString() format. */
function listToString(list) {
  return `[${list.join(", ")}]`;
}

/** Escapes non-ASCII and control characters so the output does not depend on the console encoding. */
function show(text) {
  let sb = "'";
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c === 10) {
      sb += "\\n";
    } else if (c < 32 || c > 126) {
      sb += "\\u" + c.toString(16).toUpperCase().padStart(4, "0");
    } else {
      sb += text[i];
    }
  }
  return sb + "'";
}

function runTests() {
  const texts = [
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
  const expecteds = [
    ["Hello world."], [], [], [], ["Hello, world!"], [], ["Is it?", "Yes it is!"], ["Good one."], ["Ok\u203D"],
    ["I am here."], [], [], ["One; two: three, four."], ["Hi.", "Bye."],
    ["Hello world.", "Second line here!"], [], [], ["Wait."],
  ];

  let testNumber = 0;
  for (let i = 0; i < texts.length; i++) {
    testNumber++;
    const result = collect(validSentences(texts[i]));
    const expected = expecteds[i];
    check(testNumber, arraysEqual(result, expected),
      `${show(texts[i])} | Expected: ${show(listToString(expected))}, Got: ${show(listToString(result))}`);
  }

  testNumber++;
  const streamText = "Streams work. So do generators!";
  const oneShot = new CharIterator(streamText);
  let ok = arraysEqual(collect(validSentences(oneShot)), ["Streams work.", "So do generators!"]);
  check(testNumber, ok, "the input may be a one-shot iterator of characters");

  testNumber++;
  let captured = "";
  const capture = { println: (s) => { captured += s + "\n"; } };
  checkStream(new CharIterator("First one. second one. Third one?"), capture);
  check(testNumber, captured === "First one.\nThird one?\n", "checkStream prints only the valid sentences");

  testNumber++;
  const read = [0];
  const iterator = validSentences(new CharIterator("Early one. Late", read));
  const first = iterator.next();
  check(testNumber, first === "Early one." && read[0] === "Early one.".length,
    `a sentence is yielded as soon as its mark arrives, without reading further | Read ${read[0]} characters`);

  testNumber++;
  const rng = new Random(1234);
  const tokens = ["A", "I", "Hi", "ab", "a", "x", " ", " ", ", ", "; ", ".", "?", "!", "\u203D", "B", ",", "1"];
  let bad = 0;
  let valid = 0;
  for (let round = 0; round < 20000; round++) {
    let sb = "";
    const length = rng.nextInt(9);
    for (let i = 0; i < length; i++) {
      sb += tokens[rng.nextInt(tokens.length)];
    }
    const fast = isValidSentence(sb);
    if (fast) {
      valid++;
    }
    if (fast !== SENTENCE.test(sb)) {
      bad++;
    }
  }
  check(testNumber, bad === 0 && valid > 30, "20000 seeded random strings: the linear scan agrees with the "
    + `regular-expression grammar (${valid} valid) | Bad: ${bad}`);

  testNumber++;
  const parts = ["Many"];
  for (let i = 0; i < 200000; i++) {
    parts.push(" word");
  }
  parts.push(".");
  check(testNumber, collect(validSentences(parts.join(""))).length === 1,
    "a 200000-word sentence is validated without stack overflow");

  if (failures > 0) process.exitCode = 1;
}

runTests();
