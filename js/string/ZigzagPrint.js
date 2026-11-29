/*
 * This problem was asked by PayPal.
 *
 * Given a string and a number of lines k, print the string in zigzag form.
 * In zigzag, characters are printed out diagonally from top left to bottom
 * right until reaching the kth line, then back up to top right, and so on.
 *
 * For example, given the sentence "thisisazigzag" and k = 4, you should
 * print:
 *
 * t     a     g
 *  h   s z   a
 *   i i   i z
 *    s     g
 */

"use strict";

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextUint32() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextDouble() {
    return this.nextUint32() / 4294967296;
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

function rstrip(s) {
  let end = s.length;
  while (end > 0 && /\s/.test(s[end - 1])) {
    end--;
  }
  return s.substring(0, end);
}

function makeRows(k, width) {
  return Array.from({ length: k }, () => new Array(width).fill(" "));
}

/**
 * Character i of the text is printed in column i. Its line follows a bouncing counter: it moves down one
 * line at a time until it reaches line k - 1, then up until line 0, and so on. Each character is written
 * into its line's row of spaces, and every line is returned without trailing spaces. Exactly k lines are
 * returned (lines the text never reaches are empty strings), and k = 1 gives the text itself. Characters are
 * UTF-16 chars.
 *
 * Throws RangeError for k < 1.
 *
 * Time Complexity: O(n * k) to build k rows of n cells
 * Space Complexity: O(n * k)
 */
function zigzagLines(text, k) {
  if (k < 1) {
    throw new RangeError("k must be at least 1");
  }

  const rows = makeRows(k, text.length);
  let line = 0;
  let step = 1;
  for (let column = 0; column < text.length; column++) {
    rows[line][column] = text[column];
    if (k > 1) {
      if (line === 0) {
        step = 1;
      } else if (line === k - 1) {
        step = -1;
      }
      line += step;
    }
  }
  return rows.map((row) => rstrip(row.join("")));
}

function printZigzag(text, k) {
  for (const line of zigzagLines(text, k)) {
    console.log(line);
  }
}

/** Independent oracle: the line of character i is its position in the cycle of length 2(k - 1), folded. */
function zigzagLinesByFormula(text, k) {
  if (k === 1) {
    return [text];
  }
  const period = 2 * (k - 1);
  const rows = makeRows(k, text.length);
  for (let i = 0; i < text.length; i++) {
    const position = i % period;
    rows[position < k ? position : period - position][i] = text[i];
  }
  return rows.map((row) => rstrip(row.join("")));
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function ljust(s, width) {
  return s + " ".repeat(Math.max(0, width - s.length));
}

function runTests() {
  let expected = ["t     a     g", " h   s z   a", "  i i   i z", "   s     g"];
  let result = zigzagLines("thisisazigzag", 4);
  check(1, arraysEqual(result, expected), `prompt example (k = 4) | Got: ${JSON.stringify(result)}`);

  result = zigzagLines("abcdef", 1);
  check(2, arraysEqual(result, ["abcdef"]), `one line is the plain string | Got: ${JSON.stringify(result)}`);

  result = zigzagLines("abcde", 2);
  check(3, arraysEqual(result, ["a c e", " b d"]), `two lines alternate | Got: ${JSON.stringify(result)}`);

  result = zigzagLines("abc", 5);
  check(4, arraysEqual(result, ["a", " b", "  c", "", ""]),
    `k larger than the text: only the descending diagonal, empty lines after | Got: ${JSON.stringify(result)}`);

  result = zigzagLines("", 3);
  check(5, arraysEqual(result, ["", "", ""]), `empty text gives k empty lines | Got: ${JSON.stringify(result)}`);

  result = zigzagLines("abcdefg", 3);
  expected = ["a   e", " b d f", "  c   g"];
  check(6, arraysEqual(result, expected),
    `k = 3 | Expected: ${JSON.stringify(expected)}, Got: ${JSON.stringify(result)}`);

  check(7, throwsError(() => zigzagLines("abc", 0), RangeError), "k = 0 raises RangeError");

  const originalLog = console.log;
  let printed = "";
  console.log = (line) => {
    printed += `${line}\n`;
  };
  try {
    printZigzag("thisisazigzag", 4);
  } finally {
    console.log = originalLog;
  }
  check(8, printed === "t     a     g\n h   s z   a\n  i i   i z\n   s     g\n",
    "printZigzag writes the prompt's picture");

  const rng = new Random(72);
  const bad = [];
  for (let round = 0; round < 300; round++) {
    let text = "";
    const len = rng.nextInt(26);
    for (let i = 0; i < len; i++) {
      text += "abcdefgh"[rng.nextInt(8)];
    }
    const k = 1 + rng.nextInt(8);
    const lines = zigzagLines(text, k);
    if (!arraysEqual(lines, zigzagLinesByFormula(text, k)) || lines.length !== k) {
      bad.push(`${text}/${k}`);
    }
    // Reading the picture column by column must give the text back.
    const width = text.length;
    const padded = lines.map((line) => ljust(line, width));
    let reread = "";
    for (let c = 0; c < width; c++) {
      for (const row of padded) {
        if (row[c] !== " ") {
          reread += row[c];
          break;
        }
      }
    }
    if (reread !== text) {
      bad.push(`reread ${text}/${k}`);
    }
  }
  check(9, bad.length === 0,
    `300 seeded random cases match the formula-based layout and re-reading the columns gives the text back | Bad: ${JSON.stringify(bad.slice(0, 2))}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
