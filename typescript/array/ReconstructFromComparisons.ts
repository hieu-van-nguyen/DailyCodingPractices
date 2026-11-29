/*
 * This problem was asked by Pinterest.
 *
 * The sequence [0, 1, ..., N] has been jumbled, and the only clue you have
 * for its order is an array representing whether each number is larger or
 * smaller than the last. Given this information, reconstruct an array that
 * is consistent with it. For example, given [None, +, +, -, +], you could
 * return [1, 2, 3, 0, 4]
 */

export {};

/** A sign entry: null for the first position, then "+" (larger than the previous) or "-" (smaller). */
type Sign = string | null;

/**
 * Keep the pool of unused numbers as the range lo..hi. For each position look at the sign of the NEXT comparison:
 * if the next number must be larger, this position takes the smallest unused number (lo), leaving everything
 * bigger available; if the next must be smaller, it takes the largest unused number (hi). That keeps the choice
 * for the next position always possible, and the final position gets the single number left (lo == hi). The
 * input uses `null` (Python's None) for the first position (nothing to compare with) and '+' (larger than
 * the previous) or '-' (smaller) afterwards.
 *
 * Any consistent array is accepted by the prompt; this returns one, and not necessarily the prompt's
 * [1, 2, 3, 0, 4] (for that input it gives [0, 1, 4, 2, 3]). A consistent answer always exists. An empty array,
 * a non-null first entry, or any later entry other than '+' / '-' (including null) throws an Error.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n) for the result
 */
function reconstruct(signs: Sign[]): number[] {
  if (signs.length === 0 || signs[0] !== null) {
    throw new Error("expected [null, then '+' or '-' for every later position]");
  }
  for (let i = 1; i < signs.length; i++) {
    if (signs[i] === null || (signs[i] !== "+" && signs[i] !== "-")) {
      throw new Error("expected [null, then '+' or '-' for every later position]");
    }
  }

  let low = 0;
  let high = signs.length - 1;
  const result: number[] = new Array<number>(signs.length);
  for (let i = 1; i < signs.length; i++) {
    if (signs[i] === "+") {
      result[i - 1] = low;
      low++;
    } else {
      result[i - 1] = high;
      high--;
    }
  }
  result[signs.length - 1] = low; // low == high: the last unused number
  return result;
}

/** Independent check: a permutation of 0..N whose neighbours agree with every sign. */
function isConsistent(signs: Sign[], arrangement: number[]): boolean {
  const sorted = arrangement.slice().sort((a, b) => a - b);
  if (sorted.length !== signs.length) {
    return false;
  }
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i] !== i) {
      return false;
    }
  }
  for (let i = 1; i < signs.length; i++) {
    const a = arrangement[i - 1];
    const b = arrangement[i];
    const good = signs[i] === "+" ? b > a : b < a;
    if (!good) {
      return false;
    }
  }
  return true;
}

// --- Test Suite ---

/** Java-style Arrays.toString / List.toString. */
function fmt(v: unknown): string {
  if (Array.isArray(v)) {
    return `[${v.map(fmt).join(", ")}]`;
  }
  return String(v);
}

function arraysEqual(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** Deterministic seeded PRNG (the stream differs from java.util.Random). */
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

function nextInt(rand: () => number, n: number): number {
  return Math.floor(rand() * n);
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Builds [null, c1, c2, ...] from the characters of `rest`. */
function signsOf(rest: string): Sign[] {
  const out: Sign[] = new Array<Sign>(rest.length + 1).fill(null);
  for (let i = 0; i < rest.length; i++) {
    out[i + 1] = rest.charAt(i);
  }
  return out;
}

function main(): void {
  const signs = signsOf("++-+");
  const result = reconstruct(signs);
  check(1, isConsistent(signs, result), `prompt example gives a valid array | Got: ${fmt(result)}`);
  check(2, isConsistent(signs, [1, 2, 3, 0, 4]), "the prompt's own answer [1, 2, 3, 0, 4] satisfies the checker");
  check(
    3,
    arraysEqual(result, [0, 1, 4, 2, 3]),
    `the exact array this method builds | Expected: [0, 1, 4, 2, 3], Got: ${fmt(result)}`,
  );

  check(4, arraysEqual(reconstruct(signsOf("")), [0]), "one element");
  const single = reconstruct(signsOf("-"));
  check(5, arraysEqual(single, [1, 0]), `a single decrease | Got: ${fmt(single)}`);
  const ups = reconstruct(signsOf("+++"));
  check(6, arraysEqual(ups, [0, 1, 2, 3]), `all increases | Got: ${fmt(ups)}`);
  const downs = reconstruct(signsOf("---"));
  check(7, arraysEqual(downs, [3, 2, 1, 0]), `all decreases | Got: ${fmt(downs)}`);

  const errors: string[] = [];
  const names = ["empty", "first not null", "bad symbol", "null in the middle"];
  const badInputs: Sign[][] = [[], ["+", "+"], [null, "+", "x"], [null, "+", null]];
  for (let i = 0; i < badInputs.length; i++) {
    try {
      reconstruct(badInputs[i]);
      errors.push(names[i]);
    } catch (e: unknown) {
      // expected
    }
  }
  check(8, errors.length === 0, `malformed input raises IllegalArgumentException | Not rejected: ${fmt(errors)}`);

  const rng = mulberry32(79);
  const bad: string[] = [];
  for (let round = 0; round < 500; round++) {
    let rest = "";
    const len = nextInt(rng, 13);
    for (let i = 0; i < len; i++) {
      rest += rng() < 0.5 ? "+" : "-";
    }
    const randomSigns = signsOf(rest);
    if (!isConsistent(randomSigns, reconstruct(randomSigns))) {
      bad.push(rest);
    }
  }
  check(
    9,
    bad.length === 0,
    `500 seeded random sign lists: the result is a permutation of 0..N that agrees with every sign | Bad: ${fmt(bad.slice(0, 2))}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
