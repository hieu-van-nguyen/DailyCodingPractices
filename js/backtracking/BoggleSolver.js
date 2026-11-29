/*
 * This problem was asked by Facebook.
 *
 * Boggle is a game played on a 4 x 4 grid of letters. The goal is to find
 * as many words as possible that can be formed by a sequence of adjacent
 * letters in the grid, using each cell at most once. Given a game board and
 * a dictionary of valid words, implement a Boggle solver.
 */

"use strict";

const NEIGHBOURS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];

class TrieNode {
  constructor() {
    this.children = new Map();
    this.word = null; // non-null when a dictionary word ends here
  }
}

/** Accepts either an array of equal-length strings or a grid (array of arrays) of single letters. */
function toGrid(board) {
  return board.map((row) => (typeof row === "string" ? row.split("") : row.slice()));
}

/**
 * Build a trie of the dictionary, then run a depth-first search from every cell. The trie is what makes this
 * fast: a path is abandoned the moment its letters are no longer a prefix of any dictionary word, instead of
 * exploring every possible path. Adjacent means any of the 8 surrounding cells (diagonals included, as in real
 * Boggle), a cell is used at most once per word (marked while on the current path), and each distinct word is
 * reported once however many paths spell it.
 *
 * `board` is an array of equal-length strings or an array of arrays of single letters (any rectangular size; a
 * ragged board throws RangeError). `dictionary` is any iterable of strings. Words shorter than `minLength` are
 * ignored (real Boggle uses 3; the default of 1 leaves the dictionary in charge). Empty words are never found.
 * The result is a sorted array.
 *
 * Time Complexity: O(cells * 8^L) in the worst case for the longest word length L, but pruned heavily by
 * the trie in practice
 * Space Complexity: O(total dictionary letters + L)
 */
function solveBoggle(board, dictionary, minLength = 1) {
  const grid = toGrid(board);
  const root = new TrieNode();
  for (const word of dictionary) {
    if (word.length > 0 && word.length >= minLength) {
      let node = root;
      for (let i = 0; i < word.length; i++) {
        let next = node.children.get(word[i]);
        if (next === undefined) {
          next = new TrieNode();
          node.children.set(word[i], next);
        }
        node = next;
      }
      node.word = word;
    }
  }

  const rows = grid.length;
  const columns = rows > 0 ? grid[0].length : 0;
  for (const row of grid) {
    if (row.length !== columns) {
      throw new RangeError("all board rows must have the same length");
    }
  }
  const found = new Set();
  const onPath = Array.from({ length: rows }, () => new Array(columns).fill(false));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      search(grid, onPath, found, r, c, root);
    }
  }
  return Array.from(found).sort(compareStrings);
}

function compareStrings(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function search(board, onPath, found, r, c, node) {
  const child = node.children.get(board[r][c]);
  if (child === undefined) {
    return;
  }
  if (child.word !== null) {
    found.add(child.word);
  }
  onPath[r][c] = true;
  for (const d of NEIGHBOURS) {
    const nr = r + d[0];
    const nc = c + d[1];
    if (nr >= 0 && nr < board.length && nc >= 0 && nc < board[0].length && !onPath[nr][nc]) {
      search(board, onPath, found, nr, nc, child);
    }
  }
  onPath[r][c] = false;
}

/** Independent oracle: is this one word spelled by some path? (Plain DFS per word, no trie.) */
function wordOnBoard(board, word) {
  const grid = toGrid(board);
  if (word.length === 0) {
    return false;
  }
  const used = Array.from({ length: grid.length }, () => new Array(grid.length === 0 ? 0 : grid[0].length).fill(false));
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[0].length; c++) {
      if (extend(grid, word, used, r, c, 0)) {
        return true;
      }
    }
  }
  return false;
}

function extend(board, word, used, r, c, index) {
  if (board[r][c] !== word[index]) {
    return false;
  }
  if (index === word.length - 1) {
    return true;
  }
  used[r][c] = true;
  let result = false;
  for (const d of NEIGHBOURS) {
    const nr = r + d[0];
    const nc = c + d[1];
    if (nr >= 0 && nr < board.length && nc >= 0 && nc < board[0].length && !used[nr][nc]
      && extend(board, word, used, nr, nc, index + 1)) {
      result = true;
      break;
    }
  }
  used[r][c] = false;
  return result;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** Seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced. */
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

function arraysEqual(a, b) {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function fmtList(list) {
  return `[${list.join(", ")}]`;
}

function randomWord(rng, length) {
  let s = "";
  for (let i = 0; i < length; i++) {
    s += "abc"[rng.nextInt(3)];
  }
  return s;
}

function runTests() {
  const board = ["oaan",
                 "etae",
                 "ihkr",
                 "iflv"];

  let result = solveBoggle(board, ["oath", "pea", "eat", "rain"]);
  check(1, arraysEqual(result, ["eat", "oath"]),
    `4x4 board, two of four words are on it | Expected: [eat, oath], Got: ${fmtList(result)}`);

  result = solveBoggle(board, ["tat"]);
  check(2, result.length === 0, `a cell cannot be reused (there is only one t) | Got: ${fmtList(result)}`);

  result = solveBoggle(board, ["aaa", "aaaa"]);
  check(3, arraysEqual(result, ["aaa"]), `three mutually adjacent a's allow aaa but not aaaa | Got: ${fmtList(result)}`);

  result = solveBoggle(board, ["oath", "oath", "oa"]);
  check(4, arraysEqual(result, ["oa", "oath"]),
    `duplicates reported once; a word and its prefix both count | Got: ${fmtList(result)}`);

  result = solveBoggle(board, ["oa", "oath", "eat"], 3);
  check(5, arraysEqual(result, ["eat", "oath"]), `minLength=3 drops 'oa' | Got: ${fmtList(result)}`);

  check(6, solveBoggle([], ["a"]).length === 0 && solveBoggle(board, []).length === 0,
    "empty board or empty dictionary");

  const twoByTwo = [["a", "b"], ["c", "d"]];
  result = solveBoggle(twoByTwo, ["abdc", "acdb", "ad", "ac", "bc", "abcd"]);
  check(7, arraysEqual(result, ["abcd", "abdc", "ac", "acdb", "ad", "bc"]),
    `2x2 board: every cell is adjacent to every other, diagonals included | Got: ${fmtList(result)}`);

  const rng = new Random(46);
  const bad = [];
  for (let round = 0; round < 200; round++) {
    const rows = 1 + rng.nextInt(4);
    const columns = 1 + rng.nextInt(4);
    const grid = [];
    for (let r = 0; r < rows; r++) {
      grid.push(randomWord(rng, columns));
    }
    const words = new Set();
    for (let i = 0; i < 12; i++) {
      words.add(randomWord(rng, 1 + rng.nextInt(5)));
    }
    const expected = [];
    for (const w of words) {
      if (wordOnBoard(grid, w)) {
        expected.push(w);
      }
    }
    expected.sort(compareStrings);
    if (!arraysEqual(solveBoggle(grid, words), expected)) {
      bad.push(`${fmtList(grid)} ${fmtList(Array.from(words))}`);
    }
  }
  check(8, bad.length === 0, `200 seeded random boards match a per-word DFS oracle | Bad: ${bad.length === 0 ? "[]" : bad[0]}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
