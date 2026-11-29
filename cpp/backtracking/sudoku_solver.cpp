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

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <iostream>
#include <string>
#include <vector>

using Board = std::vector<std::vector<int32_t>>;

static std::size_t idx(int32_t i) {
    return static_cast<std::size_t>(i);
}

/** True if placing `digit` at (row, col) does not clash with its row, column, or 3x3 box. */
static bool isValidPlacement(const Board& board, int32_t row, int32_t col, int32_t digit) {
    for (int32_t i = 0; i < 9; i++) {
        if (board[idx(row)][idx(i)] == digit || board[idx(i)][idx(col)] == digit) {
            return false;
        }
    }

    const int32_t boxRow = 3 * (row / 3);
    const int32_t boxCol = 3 * (col / 3);
    for (int32_t r = boxRow; r < boxRow + 3; r++) {
        for (int32_t c = boxCol; c < boxCol + 3; c++) {
            if (board[idx(r)][idx(c)] == digit) {
                return false;
            }
        }
    }

    return true;
}

/**
 * Backtracking: find the next empty cell (0), try each digit 1-9 that doesn't violate the row/column/box
 * constraint, recurse, and undo on failure. Mutates `board` in place and returns true if a full
 * solution was found, false if the puzzle is unsolvable (the board is then back to its original contents).
 *
 * Time Complexity: O(9^m) worst case, where m is the number of empty cells (pruned heavily in practice
 * by the constraint check)
 * Space Complexity: O(m) recursion depth
 */
static bool solveSudoku(Board& board) {
    for (int32_t row = 0; row < 9; row++) {
        for (int32_t col = 0; col < 9; col++) {
            if (board[idx(row)][idx(col)] == 0) {
                for (int32_t digit = 1; digit <= 9; digit++) {
                    if (isValidPlacement(board, row, col, digit)) {
                        board[idx(row)][idx(col)] = digit;
                        if (solveSudoku(board)) {
                            return true;
                        }
                        board[idx(row)][idx(col)] = 0;
                    }
                }
                return false;
            }
        }
    }
    return true;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static const std::vector<int32_t> ONE_TO_NINE = {1, 2, 3, 4, 5, 6, 7, 8, 9};

static bool isOneToNine(std::vector<int32_t> values) {
    std::sort(values.begin(), values.end());
    return values == ONE_TO_NINE;
}

static bool rowsValid(const Board& board) {
    for (const std::vector<int32_t>& row : board) {
        if (!isOneToNine(row)) {
            return false;
        }
    }
    return true;
}

static bool colsValid(const Board& board) {
    for (int32_t col = 0; col < 9; col++) {
        std::vector<int32_t> column(9);
        for (int32_t row = 0; row < 9; row++) {
            column[idx(row)] = board[idx(row)][idx(col)];
        }
        if (!isOneToNine(column)) {
            return false;
        }
    }
    return true;
}

static bool boxesValid(const Board& board) {
    for (int32_t boxRow = 0; boxRow < 9; boxRow += 3) {
        for (int32_t boxCol = 0; boxCol < 9; boxCol += 3) {
            std::vector<int32_t> box(9);
            std::size_t k = 0;
            for (int32_t r = boxRow; r < boxRow + 3; r++) {
                for (int32_t c = boxCol; c < boxCol + 3; c++) {
                    box[k++] = board[idx(r)][idx(c)];
                }
            }
            if (!isOneToNine(box)) {
                return false;
            }
        }
    }
    return true;
}

int main() {
    const Board puzzle = {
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
    Board board = puzzle;
    const bool solved = solveSudoku(board);
    const bool valid = solved && rowsValid(board) && colsValid(board) && boxesValid(board);
    check(1, valid, "Solvable puzzle | solveSudoku returned true and all rows/cols/boxes contain 1-9");

    bool givensPreserved = true;
    for (std::size_t r = 0; r < 9; r++) {
        for (std::size_t c = 0; c < 9; c++) {
            givensPreserved = givensPreserved && (puzzle[r][c] == 0 || puzzle[r][c] == board[r][c]);
        }
    }
    check(2, givensPreserved, "Original givens preserved in solved board");

    const Board complete = {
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
    Board completeCopy = complete;
    const bool result3 = solveSudoku(completeCopy);
    check(3, result3 && completeCopy == complete,
          std::string("Already-complete valid board | Expected: true unchanged, Got: ") + (result3 ? "true" : "false"));

    Board unsolvable = puzzle;
    unsolvable[0][1] = 5;  // row 0 already has a 5 at column 0 -> contradiction
    const bool result4 = solveSudoku(unsolvable);
    check(4, !result4, std::string("Unsolvable puzzle | Expected: false, Got: ") + (result4 ? "true" : "false"));

    return failures > 0 ? 1 : 0;
}
