/*
 * This problem was asked by Facebook.
 *
 * On a mysterious island there are creatures known as Quxes which come in
 * three colors: red, green, and blue. One power of the Qux is that if two of
 * them are standing next to each other, they can transform into a single
 * creature of the third color.
 *
 * Given N Quxes standing in a line, determine the smallest number of them
 * remaining after any possible sequence of such transformations.
 *
 * For example, given the input ['R', 'G', 'B', 'G', 'B'], it is possible to
 * end up with a single Qux through the following steps:
 *
 *         Arrangement       |   Change
 * ----------------------------------------
 * ['R', 'G', 'B', 'G', 'B'] | (R, G) -> B
 * ['B', 'B', 'G', 'B']      | (B, G) -> R
 * ['B', 'R', 'B']           | (R, B) -> G
 * ['B', 'G']                | (B, G) -> R
 * ['R']                     |
 *
 * (In TypeScript the line of Quxes is a string such as "RGBGB", one character per Qux.)
 */

export {};

/**
 * Closed form, from one invariant. A transformation changes the three colour counts (R, G, B) by
 * (-1, -1, +1) in some order, so every count flips parity at once: the parities of the three counts always
 * differ from each other in the same pattern. If all three counts have the same parity, that stays true
 * after every move; one Qux left would be parities (1, 0, 0), which is impossible, so at least 2 must
 * remain. Otherwise the line can always be reduced to a single Qux.
 * Therefore, with counts r, g, b:
 * - only one colour present (two counts are 0): nothing can combine, the answer is N;
 * - otherwise, if r, g and b all have the same parity: 2;
 * - otherwise: 1.
 * (An empty line has 0.) Characters must be 'R', 'G' or 'B', otherwise an Error is thrown.
 *
 * The answers 1 and 2 rely on a constructive argument (a mixed line can always make progress); the tests
 * confirm the whole formula against an exhaustive search of every line of up to 8 Quxes.
 *
 * Time Complexity: O(N)
 * Space Complexity: O(1)
 */
function minQuxesRemaining(quxes: string): number {
  let r = 0;
  let g = 0;
  let b = 0;
  for (let i = 0; i < quxes.length; i++) {
    switch (quxes.charAt(i)) {
      case "R":
        r++;
        break;
      case "G":
        g++;
        break;
      case "B":
        b++;
        break;
      default:
        throw new Error("quxes must be 'R', 'G' or 'B'");
    }
  }
  const zeros = (r === 0 ? 1 : 0) + (g === 0 ? 1 : 0) + (b === 0 ? 1 : 0);
  if (zeros >= 2) {
    return quxes.length;
  }
  if (r % 2 === g % 2 && g % 2 === b % 2) {
    return 2;
  }
  return 1;
}

/** Independent oracle: try every possible sequence of merges (memoised on the arrangement). */
function minQuxesRemainingBySearch(quxes: string): number {
  return best(quxes, new Map<string, number>());
}

function third(a: string, b: string): string {
  return String.fromCharCode("R".charCodeAt(0) + "G".charCodeAt(0) + "B".charCodeAt(0) - a.charCodeAt(0) - b.charCodeAt(0));
}

function best(line: string, memo: Map<string, number>): number {
  const cached = memo.get(line);
  if (cached !== undefined) {
    return cached;
  }
  let smallest = line.length;
  for (let i = 0; i + 1 < line.length; i++) {
    if (line.charAt(i) !== line.charAt(i + 1)) {
      const merged = line.substring(0, i) + third(line.charAt(i), line.charAt(i + 1)) + line.substring(i + 2);
      smallest = Math.min(smallest, best(merged, memo));
    }
  }
  memo.set(line, smallest);
  return smallest;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Every string over R, G, B of the given length. */
function allLines(prefix: string, length: number, out: string[]): void {
  if (prefix.length === length) {
    out.push(prefix);
    return;
  }
  for (const c of "RGB") {
    allLines(prefix + c, length, out);
  }
}

/** Small deterministic PRNG (stands in for java.util.Random(seed)). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

/** Java List.toString style: [a, b, c]. */
function fmt(items: ReadonlyArray<string | number>): string {
  return `[${items.join(", ")}]`;
}

function main(): void {
  let result = minQuxesRemaining("RGBGB");
  check(1, result === 1, `prompt example reduces to a single Qux | Expected: 1, Got: ${result}`);

  const lines = ["", "R", "RRR", "RG", "RGB", "RRGG", "RRG", "RRGGBB", "RGG"];
  const expected = [0, 1, 3, 1, 2, 2, 1, 2, 1];
  let number = 1;
  for (let i = 0; i < lines.length; i++) {
    number++;
    result = minQuxesRemaining(lines[i]!);
    const oracle = minQuxesRemainingBySearch(lines[i]!);
    check(
      number,
      result === expected[i] && expected[i] === oracle,
      `${lines[i]!.length === 0 ? "(empty)" : lines[i]!} | Expected: ${expected[i]}, Got: ${result}, search says: ${oracle}`,
    );
  }

  number++;
  let bad: string[] = [];
  let total = 0;
  for (let length = 0; length <= 8; length++) {
    const all: string[] = [];
    allLines("", length, all);
    for (const line of all) {
      total++;
      if (minQuxesRemaining(line) !== minQuxesRemainingBySearch(line)) {
        bad.push(line);
      }
    }
  }
  check(
    number,
    bad.length === 0 && total === 9841,
    `all ${total} lines of 0-8 Quxes match exhaustive search | Bad: ${fmt(bad.slice(0, Math.min(3, bad.length)))}`,
  );

  number++;
  const rng = mulberry32(110);
  bad = [];
  for (let round = 0; round < 60; round++) {
    let line = "";
    const length = 9 + nextInt(rng, 3);
    for (let i = 0; i < length; i++) {
      line += "RGB".charAt(nextInt(rng, 3));
    }
    if (minQuxesRemaining(line) !== minQuxesRemainingBySearch(line)) {
      bad.push(line);
    }
  }
  check(
    number,
    bad.length === 0,
    `60 seeded random lines of 9-11 Quxes also match | Bad: ${fmt(bad.slice(0, Math.min(3, bad.length)))}`,
  );

  number++;
  const sixes: string[] = [];
  allLines("", 6, sixes);
  const results = new Set<number>();
  for (const line of sixes) {
    results.add(minQuxesRemaining(line));
  }
  const sortedResults = [...results].sort((x, y) => x - y);
  check(
    number,
    results.size === 3 && results.has(1) && results.has(2) && results.has(6),
    `on 6 Quxes the answers 1, 2 and 6 all occur | Got: ${fmt(sortedResults)}`,
  );

  number++;
  try {
    minQuxesRemaining("RX");
    check(number, false, "colour 'X' | Expected: Error");
  } catch (e: unknown) {
    check(number, e instanceof Error, "an unknown colour raises an Error");
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
