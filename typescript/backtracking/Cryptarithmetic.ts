/*
 * This problem was asked by Google.
 *
 * A cryptarithmetic puzzle is a mathematical game where the digits of some
 * numbers are represented by letters. Each letter represents a unique digit.
 *
 * For example, a puzzle of the form:
 *
 *   SEND
 * + MORE
 * --------
 *  MONEY
 *
 * may have the solution:
 *
 * {'S': 9, 'E': 5, 'N': 6, 'D': 7, 'M': 1, 'O', 0, 'R': 8, 'Y': 2}
 *
 * Given a three-word puzzle like the one above, create an algorithm that
 * finds a solution.
 */

export {};

/**
 * Finds digits for the letters so that first + second = result, with different letters getting different
 * digits and no multi-letter word starting with 0. Returns a map {letter -> digit}, or `null` if there
 * is no solution.
 *
 * Column-by-column backtracking. Letters are assigned in the order they appear when reading the columns
 * from the rightmost (units) column leftwards. As soon as every letter of a column and all the columns to its
 * right are known, that column's sum (plus the carry from the column before) is checked against its result
 * digit, so wrong choices are cut off after only a few letters instead of after all of them. That is what
 * makes 8 letters (about 1.8 million digit assignments) quick.
 *
 * Words are upper-cased first. If several solutions exist, one is returned. More than 10 distinct letters
 * can never work (`null`).
 *
 * Time Complexity: exponential in the number of letters, heavily pruned
 * Space Complexity: O(letters)
 */
function solveCryptarithm(first: string, second: string, result: string): Map<string, number> | null {
  const words: string[] = [first.toUpperCase(), second.toUpperCase(), result.toUpperCase()];
  const a = words[0]!;
  const b = words[1]!;
  const c = words[2]!;
  const width = c.length;
  if (a.length > width || b.length > width) {
    return null; // the sum cannot be shorter than an addend
  }

  const order: string[] = [];
  for (let column = 0; column < width; column++) {
    for (const word of words) {
      if (column < word.length) {
        const letter = word.charAt(word.length - 1 - column);
        if (!order.includes(letter)) {
          order.push(letter);
        }
      }
    }
  }
  if (order.length > 10) {
    return null;
  }

  const firstLetters = new Set<string>();
  for (const word of words) {
    if (word.length > 1) {
      firstLetters.add(word.charAt(0));
    }
  }

  const assignedColumns: number[] = new Array<number>(order.length).fill(0); // how many columns are fully known after each letter
  const known = new Set<string>();
  for (let i = 0; i < order.length; i++) {
    known.add(order[i]!);
    let complete = -1;
    for (let column = 0; column < width; column++) {
      let allKnown = true;
      for (const word of words) {
        if (column < word.length && !known.has(word.charAt(word.length - 1 - column))) {
          allKnown = false;
        }
      }
      if (allKnown) {
        complete = column;
      } else {
        break;
      }
    }
    assignedColumns[i] = complete;
  }

  const solver = new Solver(a, b, c, width, order, firstLetters, assignedColumns);
  return solver.place(0) ? new Map(solver.values) : null;
}

class Solver {
  private readonly a: string;
  private readonly b: string;
  private readonly c: string;
  private readonly width: number;
  private readonly order: string[];
  private readonly firstLetters: Set<string>;
  private readonly assignedColumns: number[];
  readonly values: Map<string, number> = new Map();
  private readonly used: boolean[] = new Array<boolean>(10).fill(false);

  constructor(
    a: string,
    b: string,
    c: string,
    width: number,
    order: string[],
    firstLetters: Set<string>,
    assignedColumns: number[],
  ) {
    this.a = a;
    this.b = b;
    this.c = c;
    this.width = width;
    this.order = order;
    this.firstLetters = firstLetters;
    this.assignedColumns = assignedColumns;
  }

  private digitAt(word: string, column: number): number {
    return column < word.length ? this.values.get(word.charAt(word.length - 1 - column))! : 0;
  }

  private columnsHold(upto: number): boolean {
    let carry = 0;
    for (let column = 0; column <= upto; column++) {
      const total = this.digitAt(this.a, column) + this.digitAt(this.b, column) + carry;
      if (total % 10 !== this.digitAt(this.c, column)) {
        return false;
      }
      carry = Math.trunc(total / 10);
    }
    return upto < this.width - 1 || carry === 0;
  }

  place(index: number): boolean {
    if (index === this.order.length) {
      return true;
    }
    const letter = this.order[index]!;
    for (let digit = 0; digit < 10; digit++) {
      if (this.used[digit] || (digit === 0 && this.firstLetters.has(letter))) {
        continue;
      }
      this.values.set(letter, digit);
      this.used[digit] = true;
      if ((this.assignedColumns[index]! < 0 || this.columnsHold(this.assignedColumns[index]!)) && this.place(index + 1)) {
        return true;
      }
      this.used[digit] = false;
      this.values.delete(letter);
    }
    return false;
  }
}

/**
 * Numeric value of a word under the given letter-to-digit map; an empty word throws an Error.
 * Values stay below 2^53 (words have at most 10 letters here), so number stands in for Java's long.
 */
function evaluate(word: string, values: Map<string, number>): number {
  if (word.length === 0) {
    throw new Error("empty word");
  }
  let value = 0;
  for (const ch of word.toUpperCase()) {
    value = value * 10 + values.get(ch)!;
  }
  return value;
}

/** Independent oracle (only for few letters): try every injective assignment of digits. */
function solveByPermutations(first: string, second: string, result: string): Map<string, number> | null {
  const words: string[] = [first.toUpperCase(), second.toUpperCase(), result.toUpperCase()];
  const letterSet = new Set<string>();
  for (const word of words) {
    for (const ch of word) {
      letterSet.add(ch);
    }
  }
  if (letterSet.size > 10) {
    return null;
  }
  const letters = [...letterSet].sort();
  return permute(words, letters, 0, new Map(), new Array<boolean>(10).fill(false));
}

function permute(
  words: string[],
  letters: string[],
  index: number,
  values: Map<string, number>,
  used: boolean[],
): Map<string, number> | null {
  if (index === letters.length) {
    for (const w of words) {
      if (w.length > 1 && values.get(w.charAt(0)) === 0) {
        return null;
      }
    }
    if (evaluate(words[0]!, values) + evaluate(words[1]!, values) === evaluate(words[2]!, values)) {
      return new Map(values);
    }
    return null;
  }
  for (let digit = 0; digit < 10; digit++) {
    if (used[digit]) {
      continue;
    }
    used[digit] = true;
    values.set(letters[index]!, digit);
    const found = permute(words, letters, index + 1, values, used);
    values.delete(letters[index]!);
    used[digit] = false;
    if (found !== null) {
      return found;
    }
  }
  return null;
}

/** True when the solution adds up, uses distinct digits and gives no multi-letter word a leading zero. */
function isValidSolution(puzzle: string[], solution: Map<string, number> | null): boolean {
  if (solution === null) {
    return false;
  }
  let ok =
    evaluate(puzzle[0]!, solution) + evaluate(puzzle[1]!, solution) === evaluate(puzzle[2]!, solution) &&
    new Set(solution.values()).size === solution.size;
  for (const w of puzzle) {
    if (w.length > 1 && solution.get(w.charAt(0)) === 0) {
      ok = false;
    }
  }
  return ok;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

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

/** Java-style Map.toString(): {K=1, L=2}; null prints as null. */
function fmtMap(m: Map<string, number> | null): string {
  if (m === null) {
    return "null";
  }
  return `{${[...m].map(([k, v]) => `${k}=${v}`).join(", ")}}`;
}

function mapsEqual(a: Map<string, number>, b: Map<string, number> | null): boolean {
  if (b === null || a.size !== b.size) {
    return false;
  }
  for (const [k, v] of a) {
    if (b.get(k) !== v) {
      return false;
    }
  }
  return true;
}

function main(): void {
  let solution = solveCryptarithm("SEND", "MORE", "MONEY");
  const expected = new Map<string, number>([
    ["S", 9],
    ["E", 5],
    ["N", 6],
    ["D", 7],
    ["M", 1],
    ["O", 0],
    ["R", 8],
    ["Y", 2],
  ]);
  check(1, mapsEqual(expected, solution), `SEND + MORE = MONEY, the prompt's solution | Got: ${fmtMap(solution)}`);

  const puzzles: string[][] = [
    ["TWO", "TWO", "FOUR"],
    ["CROSS", "ROADS", "DANGER"],
    ["A", "B", "C"],
  ];
  let number = 1;
  for (const puzzle of puzzles) {
    number++;
    solution = solveCryptarithm(puzzle[0]!, puzzle[1]!, puzzle[2]!);
    check(
      number,
      isValidSolution(puzzle, solution),
      `${puzzle[0]} + ${puzzle[1]} = ${puzzle[2]} has a valid solution | Got: ${fmtMap(solution)}`,
    );
  }

  check(5, solveCryptarithm("AA", "BB", "CCC") === null, "AA + BB = CCC is impossible | Expected: null");
  check(6, solveCryptarithm("ABC", "D", "EF") === null, "the sum is shorter than an addend | Expected: null");
  check(
    7,
    solveCryptarithm("ABCDEF", "GHIJKL", "MNOPQRS") === null,
    "13 distinct letters cannot get distinct digits | Expected: null",
  );
  check(8, solveCryptarithm("A", "A", "B") !== null, "A + A = B (solutions exist, e.g. 1 + 1 = 2)");

  solution = solveCryptarithm("send", "more", "money");
  check(9, mapsEqual(expected, solution), "lower-case input is accepted");

  const rand = mulberry32(69);
  const nextInt = (n: number): number => Math.floor(rand() * n);
  const bad: string[] = [];
  let sawSolvable = false;
  let sawUnsolvable = false;
  for (let round = 0; round < 80; round++) {
    const words: string[] = [];
    for (let w = 0; w < 3; w++) {
      let sb = "";
      const length = 1 + nextInt(3);
      for (let i = 0; i < length; i++) {
        sb += "ABCDE".charAt(nextInt(5));
      }
      words.push(sb);
    }
    const ours = solveCryptarithm(words[0]!, words[1]!, words[2]!);
    const theirs = solveByPermutations(words[0]!, words[1]!, words[2]!);
    if (theirs !== null) {
      sawSolvable = true;
    } else {
      sawUnsolvable = true;
    }
    const valid = ours === null || isValidSolution(words, ours);
    if ((ours === null) !== (theirs === null) || !valid) {
      bad.push(words.join(" "));
    }
  }
  const ok = bad.length === 0 && sawSolvable && sawUnsolvable;
  check(
    10,
    ok,
    `80 seeded random puzzles agree with the all-assignments search on solvable vs not, and every solution is valid | Bad: [${bad.slice(0, 2).join(", ")}]`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
