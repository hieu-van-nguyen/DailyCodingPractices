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

export {};

function rstrip(s: string): string {
  let end = s.length;
  while (end > 0 && /\s/.test(s.charAt(end - 1))) {
    end--;
  }
  return s.substring(0, end);
}

/**
 * Character i of the text is printed in column i. Its line follows a bouncing counter: it moves down one
 * line at a time until it reaches line k - 1, then up until line 0, and so on. Each character is written
 * into its line's row of spaces, and every line is returned without trailing spaces. Exactly k lines are
 * returned (lines the text never reaches are empty strings), and k = 1 gives the text itself. Characters are
 * UTF-16 code units.
 *
 * Throws an Error for k < 1.
 *
 * Time Complexity: O(n * k) to build k rows of n cells
 * Space Complexity: O(n * k)
 */
function zigzagLines(text: string, k: number): string[] {
  if (k < 1) {
    throw new Error("k must be at least 1");
  }

  const rows: string[][] = [];
  for (let r = 0; r < k; r++) {
    rows.push(new Array<string>(text.length).fill(" "));
  }
  let line = 0;
  let step = 1;
  for (let column = 0; column < text.length; column++) {
    rows[line][column] = text.charAt(column);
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

/** Prints the zigzag; `log` is injectable so tests can capture the output. */
function printZigzag(text: string, k: number, log: (s: string) => void = (s) => console.log(s)): void {
  for (const line of zigzagLines(text, k)) {
    log(line);
  }
}

/** Independent oracle: the line of character i is its position in the cycle of length 2(k - 1), folded. */
function zigzagLinesByFormula(text: string, k: number): string[] {
  if (k === 1) {
    return [text];
  }
  const period = 2 * (k - 1);
  const rows: string[][] = [];
  for (let r = 0; r < k; r++) {
    rows.push(new Array<string>(text.length).fill(" "));
  }
  for (let i = 0; i < text.length; i++) {
    const position = i % period;
    rows[position < k ? position : period - position][i] = text.charAt(i);
  }
  return rows.map((row) => rstrip(row.join("")));
}

// --- Test Suite ---

/** Seeded PRNG in [0, 1) (the stream differs from java.util.Random). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function ljust(s: string, width: number): string {
  return s + " ".repeat(Math.max(0, width - s.length));
}

/** Java List.toString() style: [a, b]. */
function fmt(list: string[]): string {
  return `[${list.join(", ")}]`;
}

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function main(): void {
  let expected: string[] = ["t     a     g",
    " h   s z   a",
    "  i i   i z",
    "   s     g"];
  let result = zigzagLines("thisisazigzag", 4);
  check(1, sameList(result, expected), `prompt example (k = 4) | Got: ${fmt(result)}`);

  result = zigzagLines("abcdef", 1);
  check(2, sameList(result, ["abcdef"]), `one line is the plain string | Got: ${fmt(result)}`);

  result = zigzagLines("abcde", 2);
  check(3, sameList(result, ["a c e", " b d"]), `two lines alternate | Got: ${fmt(result)}`);

  result = zigzagLines("abc", 5);
  check(4, sameList(result, ["a", " b", "  c", "", ""]),
    `k larger than the text: only the descending diagonal, empty lines after | Got: ${fmt(result)}`);

  result = zigzagLines("", 3);
  check(5, sameList(result, ["", "", ""]), `empty text gives k empty lines | Got: ${fmt(result)}`);

  result = zigzagLines("abcdefg", 3);
  expected = ["a   e", " b d f", "  c   g"];
  check(6, sameList(result, expected), `k = 3 | Expected: ${fmt(expected)}, Got: ${fmt(result)}`);

  let threw = false;
  try {
    zigzagLines("abc", 0);
  } catch (e: unknown) {
    threw = true;
  }
  check(7, threw, "k = 0 raises an Error");

  // System.out capture: the injectable log parameter collects the lines instead.
  let printed = "";
  printZigzag("thisisazigzag", 4, (s) => {
    printed += s + "\n";
  });
  check(8, printed === "t     a     g\n h   s z   a\n  i i   i z\n   s     g\n",
    "printZigzag writes the prompt's picture");

  const rng = mulberry32(72);
  const bad: string[] = [];
  for (let round = 0; round < 300; round++) {
    let text = "";
    const len = nextInt(rng, 26);
    for (let i = 0; i < len; i++) {
      text += "abcdefgh".charAt(nextInt(rng, 8));
    }
    const k = 1 + nextInt(rng, 8);
    const lines = zigzagLines(text, k);
    if (!sameList(lines, zigzagLinesByFormula(text, k)) || lines.length !== k) {
      bad.push(`${text}/${k}`);
    }
    // Reading the picture column by column must give the text back.
    const width = text.length;
    const padded = lines.map((line) => ljust(line, width));
    let reread = "";
    for (let c = 0; c < width; c++) {
      for (const row of padded) {
        if (row.charAt(c) !== " ") {
          reread += row.charAt(c);
          break;
        }
      }
    }
    if (reread !== text) {
      bad.push(`reread ${text}/${k}`);
    }
  }
  check(9, bad.length === 0, "300 seeded random cases match the formula-based layout and re-reading the columns "
    + `gives the text back | Bad: ${fmt(bad.slice(0, 2))}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
