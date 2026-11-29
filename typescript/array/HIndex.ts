/*
 * This problem was asked by Palantir.
 *
 * In academia, the h-index is a metric used to calculate the impact of a
 * researcher's papers. It is calculated as follows:
 *
 * A researcher has index h if at least h of her N papers have h citations
 * each. If there are multiple h satisfying this formula, the maximum is
 * chosen.
 *
 * For example, suppose N = 5, and the respective citations of each paper
 * are [4, 3, 0, 1, 5]. Then the h-index would be 3, since the researcher
 * has 3 papers with at least 3 citations.
 *
 * Given a list of paper citations of a researcher, calculate their h-index
 *
 * This problem was asked by Google.
 *
 * The h-index is a metric used to measure the impact and productivity of a scientist or researcher.
 *
 * A scientist has index h if h of their N papers have at least h citations each, and the other N - h papers have no more than h citations each. If there are multiple possible values for h, the maximum value is used.
 *
 * Given an array of natural numbers, with each value representing the number of citations of a researcher's paper, return the h-index of that researcher.
 *
 * For example, if the array was:
 *
 * [4, 0, 0, 2, 3]
 * This means the researcher has 5 papers with 4, 1, 0, 2, and 3 citations respectively.
 *
 * The h-index for this researcher is 2, since they have 2 papers with at least 2 citations and the remaining 3 papers have no more than 2 citations.
 *
 * (The second prompt's example text lists the citations as 4, 1, 0, 2, 3 although the array is [4, 0, 0, 2, 3]; the answer 2 is the same either way. Its extra
 * condition, that the other N - h papers have at most h citations, always holds for the largest valid h, so h_index above solves it unchanged.)
 */

export {};

/**
 * Returns the h-index of the citation counts (0 when no paper has a citation). The input is not modified.
 *
 * Counting sort. The h-index can never exceed N, the number of papers, so any citation count above N
 * may be treated as N. Count how many papers have each (capped) citation total, then walk h downwards from
 * N keeping a running total of papers with at least h citations; the first h where that total reaches h
 * is the answer. Following the prompt's wording ("at least h citations each"), the answer is the largest
 * such h and is 0 when no paper has a citation.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function hIndex(citations: number[]): number {
  const n = citations.length;
  const buckets: number[] = new Array<number>(n + 1).fill(0);
  for (const count of citations) {
    buckets[Math.min(Math.max(count, 0), n)]++;
  }

  let papersWithAtLeast = 0;
  for (let h = n; h >= 1; h--) {
    papersWithAtLeast += buckets[h];
    if (papersWithAtLeast >= h) {
      return h;
    }
  }
  return 0;
}

/**
 * Independent oracle: test every h from N down to 1 against the definition.
 */
function hIndexBruteForce(citations: number[]): number {
  for (let h = citations.length; h >= 1; h--) {
    let atLeast = 0;
    for (const c of citations) {
      if (c >= h) {
        atLeast++;
      }
    }
    if (atLeast >= h) {
      return h;
    }
  }
  return 0;
}

/**
 * Independent oracle for the second prompt: the largest h for which some h papers have at least h
 * citations each and the other N - h have at most h.
 */
function hIndexByDefinition(citations: number[]): number {
  const ordered = citations.slice().sort((a, b) => a - b); // ascending; the top papers are at the end
  const n = ordered.length;
  for (let h = n; h >= 0; h--) {
    let topOk = true;
    for (let i = n - h; i < n; i++) {
      topOk = topOk && ordered[i] >= h;
    }
    let restOk = true;
    for (let i = 0; i < n - h; i++) {
      restOk = restOk && ordered[i] <= h;
    }
    if (topOk && restOk) {
      return h;
    }
  }
  return 0;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Seeded PRNG (the stream differs from java.util.Random). */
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

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

/** Java-style list text: [1, 2, 3]. */
function fmt(values: number[]): string {
  return `[${values.join(", ")}]`;
}

function sameList(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function main(): void {
  const inputs: number[][] = [
    [4, 3, 0, 1, 5],
    [],
    [0],
    [0, 0, 0],
    [1],
    [100], // one paper can give at most h = 1
    [3, 3, 3],
    [10, 8, 5, 4, 3],
    [25, 8, 5, 3, 3],
    [1, 1, 1, 1],
    [5, 5, 5, 5, 5],
  ];
  const expected = [3, 0, 0, 0, 1, 1, 3, 4, 3, 1, 5];

  let testNumber = 0;
  for (let i = 0; i < inputs.length; i++) {
    testNumber++;
    const snapshot = inputs[i].slice();
    const result = hIndex(inputs[i]);
    check(testNumber, result === expected[i] && sameList(inputs[i], snapshot),
      `citations=${fmt(inputs[i])} | Expected: ${expected[i]}, Got: ${result}`);
  }

  testNumber++;
  let rng = mulberry32(61);
  let bad = 0;
  let firstBad = "[]";
  for (let round = 0; round < 500; round++) {
    const citations: number[] = new Array<number>(nextInt(rng, 13)).fill(0);
    for (let i = 0; i < citations.length; i++) {
      citations[i] = nextInt(rng, 13);
    }
    if (hIndex(citations) !== hIndexBruteForce(citations)) {
      if (bad === 0) {
        firstBad = fmt(citations);
      }
      bad++;
    }
  }
  check(testNumber, bad === 0, `500 seeded random lists match the definition checked directly | Bad: ${firstBad}`);

  const second = [4, 0, 0, 2, 3];
  const result = hIndex(second);
  check(testNumber + 1, result === 2 && result === hIndexByDefinition(second),
    `second prompt: [4, 0, 0, 2, 3] has two papers with at least 2 citations and three with at most 2 | Expected: 2, Got: ${result}`);

  rng = mulberry32(375);
  bad = 0;
  firstBad = "[]";
  for (let round = 0; round < 3000; round++) {
    const citations: number[] = new Array<number>(nextInt(rng, 11)).fill(0);
    for (let i = 0; i < citations.length; i++) {
      citations[i] = nextInt(rng, 10);
    }
    if (hIndex(citations) !== hIndexByDefinition(citations)) {
      if (bad === 0) {
        firstBad = fmt(citations);
      }
      bad++;
    }
  }
  testNumber += 2;
  check(testNumber, bad === 0,
    `3000 seeded random citation lists: hIndex equals the largest h satisfying both clauses of the definition | Bad: ${firstBad}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
