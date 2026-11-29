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

import java.util.Arrays;

public final class SudokuSolver {

    private SudokuSolver() {
    }

    /** True if placing {@code digit} at (row, col) does not clash with its row, column, or 3x3 box. */
    public static boolean isValidPlacement(int[][] board, int row, int col, int digit) {
        for (int i = 0; i < 9; i++) {
            if (board[row][i] == digit || board[i][col] == digit) {
                return false;
            }
        }

        int boxRow = 3 * (row / 3);
        int boxCol = 3 * (col / 3);
        for (int r = boxRow; r < boxRow + 3; r++) {
            for (int c = boxCol; c < boxCol + 3; c++) {
                if (board[r][c] == digit) {
                    return false;
                }
            }
        }

        return true;
    }

    /**
     * Backtracking: find the next empty cell (0), try each digit 1-9 that doesn't violate the row/column/box
     * constraint, recurse, and undo on failure. Mutates {@code board} in place and returns true if a full
     * solution was found, false if the puzzle is unsolvable (the board is then back to its original contents).
     *
     * <p>Time Complexity: O(9^m) worst case, where m is the number of empty cells (pruned heavily in practice
     * by the constraint check)
     * <p>Space Complexity: O(m) recursion depth
     */
    public static boolean solveSudoku(int[][] board) {
        for (int row = 0; row < 9; row++) {
            for (int col = 0; col < 9; col++) {
                if (board[row][col] == 0) {
                    for (int digit = 1; digit <= 9; digit++) {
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

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static final int[] ONE_TO_NINE = {1, 2, 3, 4, 5, 6, 7, 8, 9};

    private static boolean isOneToNine(int[] values) {
        int[] sorted = values.clone();
        Arrays.sort(sorted);
        return Arrays.equals(sorted, ONE_TO_NINE);
    }

    private static boolean rowsValid(int[][] board) {
        for (int[] row : board) {
            if (!isOneToNine(row)) {
                return false;
            }
        }
        return true;
    }

    private static boolean colsValid(int[][] board) {
        for (int col = 0; col < 9; col++) {
            int[] column = new int[9];
            for (int row = 0; row < 9; row++) {
                column[row] = board[row][col];
            }
            if (!isOneToNine(column)) {
                return false;
            }
        }
        return true;
    }

    private static boolean boxesValid(int[][] board) {
        for (int boxRow = 0; boxRow < 9; boxRow += 3) {
            for (int boxCol = 0; boxCol < 9; boxCol += 3) {
                int[] box = new int[9];
                int k = 0;
                for (int r = boxRow; r < boxRow + 3; r++) {
                    for (int c = boxCol; c < boxCol + 3; c++) {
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

    private static int[][] copyOf(int[][] board) {
        int[][] copy = new int[board.length][];
        for (int i = 0; i < board.length; i++) {
            copy[i] = board[i].clone();
        }
        return copy;
    }

    public static void main(String[] args) {
        int[][] puzzle = {
                {5, 3, 0, 0, 7, 0, 0, 0, 0},
                {6, 0, 0, 1, 9, 5, 0, 0, 0},
                {0, 9, 8, 0, 0, 0, 0, 6, 0},
                {8, 0, 0, 0, 6, 0, 0, 0, 3},
                {4, 0, 0, 8, 0, 3, 0, 0, 1},
                {7, 0, 0, 0, 2, 0, 0, 0, 6},
                {0, 6, 0, 0, 0, 0, 2, 8, 0},
                {0, 0, 0, 4, 1, 9, 0, 0, 5},
                {0, 0, 0, 0, 8, 0, 0, 7, 9},
        };
        int[][] board = copyOf(puzzle);
        boolean solved = solveSudoku(board);
        boolean valid = solved && rowsValid(board) && colsValid(board) && boxesValid(board);
        check(1, valid, "Solvable puzzle | solveSudoku returned true and all rows/cols/boxes contain 1-9");

        boolean givensPreserved = true;
        for (int r = 0; r < 9; r++) {
            for (int c = 0; c < 9; c++) {
                givensPreserved &= puzzle[r][c] == 0 || puzzle[r][c] == board[r][c];
            }
        }
        check(2, givensPreserved, "Original givens preserved in solved board");

        int[][] complete = {
                {5, 3, 4, 6, 7, 8, 9, 1, 2},
                {6, 7, 2, 1, 9, 5, 3, 4, 8},
                {1, 9, 8, 3, 4, 2, 5, 6, 7},
                {8, 5, 9, 7, 6, 1, 4, 2, 3},
                {4, 2, 6, 8, 5, 3, 7, 9, 1},
                {7, 1, 3, 9, 2, 4, 8, 5, 6},
                {9, 6, 1, 5, 3, 7, 2, 8, 4},
                {2, 8, 7, 4, 1, 9, 6, 3, 5},
                {3, 4, 5, 2, 8, 6, 1, 7, 9},
        };
        int[][] completeCopy = copyOf(complete);
        boolean result3 = solveSudoku(completeCopy);
        check(3, result3 && Arrays.deepEquals(completeCopy, complete),
                "Already-complete valid board | Expected: true unchanged, Got: " + result3);

        int[][] unsolvable = copyOf(puzzle);
        unsolvable[0][1] = 5; // row 0 already has a 5 at column 0 -> contradiction
        boolean result4 = solveSudoku(unsolvable);
        check(4, !result4, "Unsolvable puzzle | Expected: false, Got: " + result4);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
