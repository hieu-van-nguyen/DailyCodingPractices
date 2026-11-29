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

"use strict";

const DIRECTIONS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/**
 * Every distinct set of cells (as a BigInt bitmask, so any board size works) on which `word` can be traced by a
 * path of adjacent tiles, each used once. Returned in ascending mask order (like a Java TreeSet).
 */
function placements(board, word) {
  const n = board.length;
  const found = new Set();
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      extend(board, word, found, r, c, 0, 0n);
    }
  }
  return [...found].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

function extend(board, word, found, r, c, index, maskIn) {
  if (board[r][c] !== word[index]) {
    return;
  }
  const n = board.length;
  const bit = 1n << BigInt(r * n + c);
  const mask = maskIn | bit;
  if (index === word.length - 1) {
    found.add(mask);
    return;
  }
  for (const d of DIRECTIONS) {
    const nr = r + d[0];
    const nc = c + d[1];
    if (nr >= 0 && nr < n && nc >= 0 && nc < n && (mask & (1n << BigInt(nr * n + nc))) === 0n) {
      extend(board, word, found, nr, nc, index + 1, mask);
    }
  }
}

/** Distinct, non-empty dictionary words in sorted (UTF-16 code unit) order, like a Java TreeSet. */
function sortedWords(dictionary) {
  return [...new Set(dictionary)].filter((w) => w.length > 0).sort();
}

/**
 * Two steps. First find, for every dictionary word, every distinct group of tiles it can occupy (a path of
 * horizontally/vertically adjacent tiles, no tile twice), recorded as a bitmask over the n*n tiles. Second,
 * pick the largest set of words with pairwise DISJOINT tiles: a set-packing search over the words, branching
 * for each word on "skip it" or "place it on any placement that avoids the tiles already taken", memoised on
 * (word index, taken tiles). Each dictionary word is used at most once (the prompt counts distinct words from
 * the dictionary).
 *
 * `board` is a square grid of single characters (a non-square board throws RangeError); the dictionary is any
 * iterable of words. Empty words are ignored. Letters match exactly (case-sensitive).
 *
 * The packing is NP-hard in general, so the worst case is exponential; it is fast for the board sizes
 * this puzzle is posed on.
 *
 * Time Complexity: exponential in the number of words in the worst case
 * Space Complexity: O(states memoised)
 */
function maxWordsPacked(board, dictionary) {
  const n = board.length;
  for (const row of board) {
    if (row.length !== n) {
      throw new RangeError("the board must be square");
    }
  }
  const wordsWithOptions = [];
  for (const word of sortedWords(dictionary)) {
    const options = placements(board, word);
    if (options.length > 0) {
      wordsWithOptions.push(options);
    }
  }
  return best(wordsWithOptions, new Map(), 0, 0n);
}

function best(wordsWithOptions, memo, index, taken) {
  if (index === wordsWithOptions.length) {
    return 0;
  }
  const key = `${index},${taken}`;
  const cached = memo.get(key);
  if (cached !== undefined) {
    return cached;
  }
  let result = best(wordsWithOptions, memo, index + 1, taken);
  for (const mask of wordsWithOptions[index]) {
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
function maxWordsByBoardSearch(board, dictionary) {
  const n = board.length;
  const search = new BoardSearch(board, n, sortedWords(dictionary));
  search.go(0, 0);
  return search.best;
}

class BoardSearch {
  constructor(board, n, words) {
    this.board = board;
    this.n = n;
    this.words = words;
    this.taken = Array.from({ length: n }, () => new Array(n).fill(false));
    this.best = 0;
  }

  go(i, count) {
    this.best = Math.max(this.best, count);
    if (i === this.words.length) {
      return;
    }
    this.go(i + 1, count);
    for (let r = 0; r < this.n; r++) {
      for (let c = 0; c < this.n; c++) {
        this.placeWord(this.words[i], 0, r, c, () => this.go(i + 1, count + 1));
      }
    }
  }

  placeWord(word, index, r, c, continuation) {
    if (this.board[r][c] !== word[index] || this.taken[r][c]) {
      return;
    }
    this.taken[r][c] = true;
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
    this.taken[r][c] = false;
  }
}

// --- Test Suite ---

// Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced.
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

function runTests() {
  const board = [
    ["e", "a", "n"],
    ["t", "t", "i"],
    ["a", "r", "a"],
  ];
  const dictionary = new Set(["eat", "rain", "in", "rat"]);
  const result = maxWordsPacked(board, dictionary);
  check(1, result === 3, `prompt example: eat, in and rat fit together; eat + rain only gives 2 | Expected: 3, Got: ${result}`);

  check(2, maxWordsPacked(board, new Set(["eat", "rain"])) === 2, "eat and rain do fit together (2 words), so the answer is 2 here");
  check(
    3,
    maxWordsPacked(board, new Set(["rain"])) === 1 &&
      maxWordsPacked(board, new Set(["xyz"])) === 0 &&
      maxWordsPacked(board, new Set()) === 0,
    "one word, an absent word, an empty dictionary",
  );
  const single = [["a"]];
  check(
    4,
    maxWordsPacked(single, new Set(["a"])) === 1 && maxWordsPacked(single, new Set(["a", "aa"])) === 1,
    "a 1 x 1 board",
  );
  const allA = [
    ["a", "a"],
    ["a", "a"],
  ];
  check(
    5,
    maxWordsPacked(allA, new Set(["a", "aa", "aaa", "aaaa"])) === 2,
    "a 2 x 2 board of a's has 4 tiles: 'a' + 'aaa' (or 'a' + 'aa') fit, but three words would need 1 + 2 + 3 = 6 tiles",
  );

  const raised = throwsError(() => maxWordsPacked([["a", "b"]], new Set(["a"])), RangeError);
  check(6, raised, "a non-square board raises RangeError");

  const rng = new Random(148);
  const bad = [];
  for (let round = 0; round < 150; round++) {
    const n = 1 + rng.nextInt(3);
    const alphabet = 1 + rng.nextInt(3);
    const grid = Array.from({ length: n }, () => new Array(n).fill(""));
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        grid[r][c] = String.fromCharCode(97 + rng.nextInt(alphabet));
      }
    }
    const words = new Set();
    const wordCount = rng.nextInt(6);
    for (let w = 0; w < wordCount; w++) {
      let sb = "";
      const length = 1 + rng.nextInt(4);
      for (let i = 0; i < length; i++) {
        sb += String.fromCharCode(97 + rng.nextInt(alphabet));
      }
      words.add(sb);
    }
    if (maxWordsPacked(grid, words) !== maxWordsByBoardSearch(grid, words)) {
      bad.push(`[${grid.map((row) => `[${row.join(", ")}]`).join(", ")}] [${[...words].sort().join(", ")}]`);
    }
  }
  check(
    7,
    bad.length === 0,
    `150 seeded random boards (up to 3 x 3) match the independent board-search oracle | Bad: [${bad.slice(0, 1).join(", ")}]`,
  );

  if (failures > 0) process.exitCode = 1;
}

runTests();
