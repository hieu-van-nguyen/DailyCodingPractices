/*
 * This problem was asked by Dropbox.
 *
 * Sudoku is a puzzle where you're given a partially-filled 9 by 9 grid with
 * digits. The objective is to fill the grid with the constraint that every
 * row, column, and box (3 by 3 subgrid) must contain all of the digits
 * from 1 to 9.
 *
 * Implement an efficient sudoku solver.
 */

export {};

/** True if placing digit at (row, col) does not clash with its row, column, or 3x3 box. */
function isValidPlacement(board: number[][], row: number, col: number, digit: number): boolean {
  for (let i = 0; i < 9; i++) {
    if (board[row][i] === digit || board[i][col] === digit) {
      return false;
    }
  }

  const boxRow = 3 * Math.trunc(row / 3);
  const boxCol = 3 * Math.trunc(col / 3);
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      if (board[r][c] === digit) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Backtracking: find the next empty cell (0), try each digit 1-9 that doesn't violate the row/column/box
 * constraint, recurse, and undo on failure. Mutates board in place and returns true if a full
 * solution was found, false if the puzzle is unsolvable (the board is then back to its original contents).
 *
 * Time Complexity: O(9^m) worst case, where m is the number of empty cells (pruned heavily in practice
 * by the constraint check)
 * Space Complexity: O(m) recursion depth
 */
function solveSudoku(board: number[][]): boolean {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (board[row][col] === 0) {
        for (let digit = 1; digit <= 9; digit++) {
          if (isValidPlacement(board, row, col, digit)) {
            board[row][col] = digit;
            if (solveSudoku(board)) {
              return true;
            }
            board[row][col] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

const ONE_TO_NINE: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function arrayEquals(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function deepEquals(a: number[][], b: number[][]): boolean {
  return a.length === b.length && a.every((row, i) => arrayEquals(row, b[i]));
}

function isOneToNine(values: number[]): boolean {
  const sorted = [...values].sort((a, b) => a - b);
  return arrayEquals(sorted, ONE_TO_NINE);
}

function rowsValid(board: number[][]): boolean {
  for (const row of board) {
    if (!isOneToNine(row)) {
      return false;
    }
  }
  return true;
}

function colsValid(board: number[][]): boolean {
  for (let col = 0; col < 9; col++) {
    const column: number[] = new Array<number>(9).fill(0);
    for (let row = 0; row < 9; row++) {
      column[row] = board[row][col];
    }
    if (!isOneToNine(column)) {
      return false;
    }
  }
  return true;
}

function boxesValid(board: number[][]): boolean {
  for (let boxRow = 0; boxRow < 9; boxRow += 3) {
    for (let boxCol = 0; boxCol < 9; boxCol += 3) {
      const box: number[] = new Array<number>(9).fill(0);
      let k = 0;
      for (let r = boxRow; r < boxRow + 3; r++) {
        for (let c = boxCol; c < boxCol + 3; c++) {
          box[k++] = board[r][c];
        }
      }
      if (!isOneToNine(box)) {
        return false;
      }
    }
  }
  return true;
}

function copyOf(board: number[][]): number[][] {
  return board.map((row) => [...row]);
}

function main(): void {
  const puzzle: number[][] = [
    [5, 3, 0, 0, 7, 0, 0, 0, 0],
    [6, 0, 0, 1, 9, 5, 0, 0, 0],
    [0, 9, 8, 0, 0, 0, 0, 6, 0],
    [8, 0, 0, 0, 6, 0, 0, 0, 3],
    [4, 0, 0, 8, 0, 3, 0, 0, 1],
    [7, 0, 0, 0, 2, 0, 0, 0, 6],
    [0, 6, 0, 0, 0, 0, 2, 8, 0],
    [0, 0, 0, 4, 1, 9, 0, 0, 5],
    [0, 0, 0, 0, 8, 0, 0, 7, 9],
  ];
  const board = copyOf(puzzle);
  const solved = solveSudoku(board);
  const valid = solved && rowsValid(board) && colsValid(board) && boxesValid(board);
  check(1, valid, "Solvable puzzle | solveSudoku returned true and all rows/cols/boxes contain 1-9");

  let givensPreserved = true;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      givensPreserved = givensPreserved && (puzzle[r][c] === 0 || puzzle[r][c] === board[r][c]);
    }
  }
  check(2, givensPreserved, "Original givens preserved in solved board");

  const complete: number[][] = [
    [5, 3, 4, 6, 7, 8, 9, 1, 2],
    [6, 7, 2, 1, 9, 5, 3, 4, 8],
    [1, 9, 8, 3, 4, 2, 5, 6, 7],
    [8, 5, 9, 7, 6, 1, 4, 2, 3],
    [4, 2, 6, 8, 5, 3, 7, 9, 1],
    [7, 1, 3, 9, 2, 4, 8, 5, 6],
    [9, 6, 1, 5, 3, 7, 2, 8, 4],
    [2, 8, 7, 4, 1, 9, 6, 3, 5],
    [3, 4, 5, 2, 8, 6, 1, 7, 9],
  ];
  const completeCopy = copyOf(complete);
  const result3 = solveSudoku(completeCopy);
  check(
    3,
    result3 && deepEquals(completeCopy, complete),
    `Already-complete valid board | Expected: true unchanged, Got: ${result3}`,
  );

  const unsolvable = copyOf(puzzle);
  unsolvable[0][1] = 5; // row 0 already has a 5 at column 0 -> contradiction
  const result4 = solveSudoku(unsolvable);
  check(4, !result4, `Unsolvable puzzle | Expected: false, Got: ${result4}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
