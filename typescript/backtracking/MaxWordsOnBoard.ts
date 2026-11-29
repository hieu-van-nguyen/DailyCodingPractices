/*
 * This problem was asked by Google.
 *
 * You are given an N by N matrix of random letters and a dictionary of words.
 * Find the maximum number of words that can be packed on the board from the
 * given dictionary.
 *
 * A word is considered to be able to be packed on the board if:
 *
 * - It can be found in the dictionary
 * - It can be constructed from untaken letters by other words found so far on
 *   the board
 * - The letters are adjacent to each other (vertically and horizontally, not
 *   diagonally).
 * - Each tile can be visited only once by any word.
 *
 * For example, given the following dictionary:
 *
 * { 'eat', 'rain', 'in', 'rat' }
 *
 * and matrix:
 *
 * [['e', 'a', 'n'],
 *  ['t', 't', 'i'],
 *  ['a', 'r', 'a']]
 *
 * Your function should return 3, since we can make the words 'eat', 'in', and
 * 'rat' without them touching each other. We could have alternatively made
 * 'eat' and 'rain', but that would be incorrect since that's only 2 words.
 */

export {};

const DIRECTIONS: readonly (readonly [number, number])[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function compareBig(a: bigint, b: bigint): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Sorted, de-duplicated words (what Java's TreeSet gives). */
function sortedWords(dictionary: Iterable<string>): string[] {
  return [...new Set(dictionary)].sort();
}

/**
 * Every distinct set of cells (as a bigint bitmask, so any board size works) on which `word` can be
 * traced by a path of adjacent tiles, each used once.
 */
function placements(board: readonly (readonly string[])[], word: string): bigint[] {
  const n = board.length;
  const found = new Set<bigint>();
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      extend(board, word, found, r, c, 0, 0n);
    }
  }
  return [...found].sort(compareBig);
}

function extend(
  board: readonly (readonly string[])[],
  word: string,
  found: Set<bigint>,
  r: number,
  c: number,
  index: number,
  maskIn: bigint,
): void {
  if (board[r]![c] !== word.charAt(index)) {
    return;
  }
  const n = board.length;
  const mask = maskIn | (1n << BigInt(r * n + c));
  if (index === word.length - 1) {
    found.add(mask);
    return;
  }
  for (const d of DIRECTIONS) {
    const nr = r + d[0];
    const nc = c + d[1];
    if (nr >= 0 && nr < n && nc >= 0 && nc < n && ((mask >> BigInt(nr * n + nc)) & 1n) === 0n) {
      extend(board, word, found, nr, nc, index + 1, mask);
    }
  }
}

/**
 * Two steps. First find, for every dictionary word, every distinct group of tiles it can occupy (a path of
 * horizontally/vertically adjacent tiles, no tile twice), recorded as a bitmask over the n*n tiles. Second,
 * pick the largest set of words with pairwise DISJOINT tiles: a set-packing search over the words, branching
 * for each word on "skip it" or "place it on any placement that avoids the tiles already taken", memoised on
 * (word index, taken tiles). Each dictionary word is used at most once (the prompt counts distinct words from
 * the dictionary).
 *
 * `board` is a square grid of single characters (a non-square board throws Error); the dictionary is any
 * iterable of words. Empty words are ignored. Letters match exactly (case-sensitive).
 *
 * The packing is NP-hard in general, so the worst case is exponential; it is fast for the board sizes
 * this puzzle is posed on.
 *
 * Time Complexity: exponential in the number of words in the worst case
 * Space Complexity: O(states memoised)
 */
function maxWordsPacked(board: readonly (readonly string[])[], dictionary: Iterable<string>): number {
  const n = board.length;
  for (const row of board) {
    if (row.length !== n) {
      throw new Error("the board must be square");
    }
  }
  const wordsWithOptions: bigint[][] = [];
  for (const word of sortedWords(dictionary)) {
    if (word.length > 0) {
      const options = placements(board, word);
      if (options.length > 0) {
        wordsWithOptions.push(options);
      }
    }
  }
  return best(wordsWithOptions, new Map<string, number>(), 0, 0n);
}

function best(wordsWithOptions: readonly (readonly bigint[])[], memo: Map<string, number>, index: number, taken: bigint): number {
  if (index === wordsWithOptions.length) {
    return 0;
  }
  const key = `${index}:${taken}`;
  const cached = memo.get(key);
  if (cached !== undefined) {
    return cached;
  }
  let result = best(wordsWithOptions, memo, index + 1, taken);
  for (const mask of wordsWithOptions[index]!) {
    if ((mask & taken) === 0n) {
      result = Math.max(result, 1 + best(wordsWithOptions, memo, index + 1, taken | mask));
    }
  }
  memo.set(key, result);
  return result;
}

/**
 * Independent oracle that works on the board itself rather than on precomputed placements: for each word in
 * turn, either skip it or trace it on the CURRENT set of free tiles (marking tiles taken, backing out on
 * failure) and continue with the remaining words.
 */
function maxWordsByBoardSearch(board: readonly (readonly string[])[], dictionary: Iterable<string>): number {
  const n = board.length;
  const words = sortedWords(dictionary).filter((word) => word.length > 0);
  const search = new BoardSearch(board, n, words);
  search.go(0, 0);
  return search.best;
}

class BoardSearch {
  private readonly board: readonly (readonly string[])[];
  private readonly n: number;
  private readonly words: readonly string[];
  private readonly taken: boolean[][];
  best = 0;

  constructor(board: readonly (readonly string[])[], n: number, words: readonly string[]) {
    this.board = board;
    this.n = n;
    this.words = words;
    this.taken = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  }

  go(i: number, count: number): void {
    this.best = Math.max(this.best, count);
    if (i === this.words.length) {
      return;
    }
    this.go(i + 1, count);
    for (let r = 0; r < this.n; r++) {
      for (let c = 0; c < this.n; c++) {
        this.placeWord(this.words[i]!, 0, r, c, () => this.go(i + 1, count + 1));
      }
    }
  }

  placeWord(word: string, index: number, r: number, c: number, continuation: () => void): void {
    if (this.board[r]![c] !== word.charAt(index) || this.taken[r]![c]) {
      return;
    }
    this.taken[r]![c] = true;
    if (index === word.length - 1) {
      continuation();
    } else {
      for (const d of DIRECTIONS) {
        const nr = r + d[0];
        const nc = c + d[1];
        if (nr >= 0 && nr < this.n && nc >= 0 && nc < this.n) {
          this.placeWord(word, index + 1, nr, nc, continuation);
        }
      }
    }
    this.taken[r]![c] = false;
  }
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Seeded PRNG returning floats in [0, 1) (the stream differs from Java's Random). */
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

function main(): void {
  const board = [["e", "a", "n"], ["t", "t", "i"], ["a", "r", "a"]];
  const dictionary = new Set(["eat", "rain", "in", "rat"]);
  const result = maxWordsPacked(board, dictionary);
  check(1, result === 3, `prompt example: eat, in and rat fit together; eat + rain only gives 2 | Expected: 3, Got: ${result}`);

  check(2, maxWordsPacked(board, new Set(["eat", "rain"])) === 2,
    "eat and rain do fit together (2 words), so the answer is 2 here");
  check(3, maxWordsPacked(board, new Set(["rain"])) === 1 && maxWordsPacked(board, new Set(["xyz"])) === 0
    && maxWordsPacked(board, new Set<string>()) === 0, "one word, an absent word, an empty dictionary");
  const single = [["a"]];
  check(4, maxWordsPacked(single, new Set(["a"])) === 1 && maxWordsPacked(single, new Set(["a", "aa"])) === 1,
    "a 1 x 1 board");
  const allA = [["a", "a"], ["a", "a"]];
  check(5, maxWordsPacked(allA, new Set(["a", "aa", "aaa", "aaaa"])) === 2,
    "a 2 x 2 board of a's has 4 tiles: 'a' + 'aaa' (or 'a' + 'aa') fit, but three words would need "
    + "1 + 2 + 3 = 6 tiles");

  let raised = false;
  try {
    maxWordsPacked([["a", "b"]], new Set(["a"]));
  } catch (e: unknown) {
    raised = e instanceof Error;
  }
  check(6, raised, "a non-square board raises an Error");

  const rng = mulberry32(148);
  const nextInt = (n: number): number => Math.floor(rng() * n);
  const letter = (k: number): string => String.fromCharCode("a".charCodeAt(0) + k);
  const bad: string[] = [];
  for (let round = 0; round < 150; round++) {
    const n = 1 + nextInt(3);
    const alphabet = 1 + nextInt(3);
    const grid: string[][] = [];
    for (let r = 0; r < n; r++) {
      const row: string[] = [];
      for (let c = 0; c < n; c++) {
        row.push(letter(nextInt(alphabet)));
      }
      grid.push(row);
    }
    const words = new Set<string>();
    const wordCount = nextInt(6);
    for (let w = 0; w < wordCount; w++) {
      let word = "";
      const length = 1 + nextInt(4);
      for (let i = 0; i < length; i++) {
        word += letter(nextInt(alphabet));
      }
      words.add(word);
    }
    if (maxWordsPacked(grid, words) !== maxWordsByBoardSearch(grid, words)) {
      bad.push(`[${grid.map((row) => `[${row.join(", ")}]`).join(", ")}] [${sortedWords(words).join(", ")}]`);
    }
  }
  check(7, bad.length === 0, "150 seeded random boards (up to 3 x 3) match the independent board-search oracle "
    + `| Bad: [${bad.slice(0, 1).join(", ")}]`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
