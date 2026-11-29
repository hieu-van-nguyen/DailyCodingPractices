"""
This problem was asked by Dropbox.

Sudoku is a puzzle where you're given a partially-filled 9 by 9 grid with
digits. The objective is to fill the grid with the constraint that every
row, column, and box (3 by 3 subgrid) must contain all of the digits
from 1 to 9.

Implement an efficient sudoku solver.
"""


def is_valid_placement(board, row, col, digit):
    for i in range(9):
        if board[row][i] == digit or board[i][col] == digit:
            return False

    box_row, box_col = 3 * (row // 3), 3 * (col // 3)
    for r in range(box_row, box_row + 3):
        for c in range(box_col, box_col + 3):
            if board[r][c] == digit:
                return False

    return True


def solve_sudoku(board):
    """
    Backtracking: find the next empty cell (0), try each digit 1-9 that
    doesn't violate the row/column/box constraint, recurse, and undo on
    failure. Mutates `board` in place and returns True if a full solution
    was found, False if the puzzle is unsolvable.

    Time Complexity: O(9^m) worst case, where m is the number of empty
    cells (pruned heavily in practice by the constraint check)
    Space Complexity: O(m) recursion depth
    """
    for row in range(9):
        for col in range(9):
            if board[row][col] == 0:
                for digit in range(1, 10):
                    if is_valid_placement(board, row, col, digit):
                        board[row][col] = digit
                        if solve_sudoku(board):
                            return True
                        board[row][col] = 0
                return False
    return True


def _rows_valid(board):
    return all(sorted(row) == list(range(1, 10)) for row in board)


def _cols_valid(board):
    for col in range(9):
        column = [board[row][col] for row in range(9)]
        if sorted(column) != list(range(1, 10)):
            return False
    return True


def _boxes_valid(board):
    for box_row in range(0, 9, 3):
        for box_col in range(0, 9, 3):
            box = [
                board[r][c]
                for r in range(box_row, box_row + 3)
                for c in range(box_col, box_col + 3)
            ]
            if sorted(box) != list(range(1, 10)):
                return False
    return True


# --- Test Suite ---

def run_tests():
    # An easy/medium puzzle (solves fast via plain backtracking).
    puzzle = [
        [5, 3, 0, 0, 7, 0, 0, 0, 0],
        [6, 0, 0, 1, 9, 5, 0, 0, 0],
        [0, 9, 8, 0, 0, 0, 0, 6, 0],
        [8, 0, 0, 0, 6, 0, 0, 0, 3],
        [4, 0, 0, 8, 0, 3, 0, 0, 1],
        [7, 0, 0, 0, 2, 0, 0, 0, 6],
        [0, 6, 0, 0, 0, 0, 2, 8, 0],
        [0, 0, 0, 4, 1, 9, 0, 0, 5],
        [0, 0, 0, 0, 8, 0, 0, 7, 9],
    ]
    board = [row[:] for row in puzzle]
    solved = solve_sudoku(board)
    valid = solved and _rows_valid(board) and _cols_valid(board) and _boxes_valid(board)
    print(f"Test 1: {'PASS' if valid else 'FAIL'} | Solvable puzzle | solve_sudoku returned True and all rows/cols/boxes contain 1-9")

    # Original givens must be preserved in the solution.
    givens_preserved = all(
        puzzle[r][c] == 0 or puzzle[r][c] == board[r][c]
        for r in range(9) for c in range(9)
    )
    print(f"Test 2: {'PASS' if givens_preserved else 'FAIL'} | Original givens preserved in solved board")

    # An already-complete, valid board should be reported solvable as-is.
    complete = [
        [5, 3, 4, 6, 7, 8, 9, 1, 2],
        [6, 7, 2, 1, 9, 5, 3, 4, 8],
        [1, 9, 8, 3, 4, 2, 5, 6, 7],
        [8, 5, 9, 7, 6, 1, 4, 2, 3],
        [4, 2, 6, 8, 5, 3, 7, 9, 1],
        [7, 1, 3, 9, 2, 4, 8, 5, 6],
        [9, 6, 1, 5, 3, 7, 2, 8, 4],
        [2, 8, 7, 4, 1, 9, 6, 3, 5],
        [3, 4, 5, 2, 8, 6, 1, 7, 9],
    ]
    complete_copy = [row[:] for row in complete]
    result3 = solve_sudoku(complete_copy)
    print(f"Test 3: {'PASS' if result3 and complete_copy == complete else 'FAIL'} | Already-complete valid board | Expected: True unchanged, Got: {result3}")

    # An unsolvable puzzle (two 5s forced into the same row) returns False.
    unsolvable = [row[:] for row in puzzle]
    unsolvable[0][1] = 5  # row 0 already has a 5 at column 0 -> contradiction
    result4 = solve_sudoku(unsolvable)
    print(f"Test 4: {'PASS' if result4 is False else 'FAIL'} | Unsolvable puzzle | Expected: False, Got: {result4}")


if __name__ == "__main__":
    run_tests()
