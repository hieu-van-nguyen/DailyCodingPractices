/*
 * This problem was asked by Coursera.
 *
 * Given a 2D board of characters and a word, find if the word exists in
 * the grid.
 *
 * The word can be constructed from letters of sequentially adjacent cell,
 * where "adjacent" cells are those horizontally or vertically neighboring.
 * The same letter cell may not be used more than once.
 *
 * For example, given the following board:
 *
 * [
 *   ['A','B','C','E'],
 *   ['S','F','C','S'],
 *   ['A','D','E','E']
 * ]
 *
 * exists(board, "ABCCED") returns true, exists(board, "SEE") returns true,
 * exists(board, "ABCB") returns false.
 *
 * (Unlike `WordSearchStraightLines`'s p63 -- which only allows
 * straight left-to-right/top-to-bottom runs -- this version allows the
 * path to turn in any of the 4 directions at each step, and explicitly
 * forbids revisiting the same cell within one path.)
 */

"use strict";

const DIRECTIONS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * Backtracking DFS from every starting cell: at each step, try extending the current path to each of the 4
 * neighboring cells that matches the next required letter and hasn't been used yet in this path. Mark a
 * cell visited by temporarily overwriting it (and restore it on backtrack) rather than a separate visited
 * set, which is O(1) extra space per step instead of O(path length). The board (array of 1-char strings
 * arrays) is therefore modified temporarily but is identical again when the function returns. An empty word
 * is always found; an empty board never contains a non-empty word. The marker character is '#', so a word
 * containing '#' is not supported.
 *
 * Time Complexity: O(rows * cols * 4^L), where L is the word length
 * Space Complexity: O(L) recursion depth
 */
function exists(board, word) {
  if (word.length === 0) {
    return true;
  }
  if (board.length === 0 || board[0].length === 0) {
    return false;
  }

  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[0].length; c++) {
      if (dfs(board, word, r, c, 0)) {
        return true;
      }
    }
  }
  return false;
}

function dfs(board, word, r, c, index) {
  if (board[r][c] !== word.charAt(index)) {
    return false;
  }
  if (index === word.length - 1) {
    return true;
  }

  const original = board[r][c];
  board[r][c] = "#"; // mark visited for this path

  let found = false;
  for (const d of DIRECTIONS) {
    const nr = r + d[0];
    const nc = c + d[1];
    if (nr >= 0 && nr < board.length && nc >= 0 && nc < board[0].length
        && dfs(board, word, nr, nc, index + 1)) {
      found = true;
      break;
    }
  }

  board[r][c] = original; // restore before returning
  return found;
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function copyOf(board) {
  return board.map((row) => row.slice());
}

function runTests() {
  const board = [
    ["A", "B", "C", "E"],
    ["S", "F", "C", "S"],
    ["A", "D", "E", "E"],
  ];

  const words = ["ABCCED", "SEE", "ABCB", "", "ABCESEEFS"];
  // "ABCB" would need to reuse the 'B' cell -- not allowed
  const expected = [true, true, false, true, false];
  for (let i = 0; i < words.length; i++) {
    const result = exists(copyOf(board), words[i]);
    check(i + 1, result === expected[i], `word='${words[i]}' | Expected: ${expected[i]}, Got: ${result}`);
  }

  const boardCopy2 = copyOf(board);
  exists(boardCopy2, "ABCCED");
  check(6, JSON.stringify(boardCopy2) === JSON.stringify(board), `Board restored after search | Got: ${JSON.stringify(boardCopy2)}`);

  if (failures > 0) process.exitCode = 1;
}

runTests();
