// This problem was asked by Dropbox.
//
// Sudoku is a puzzle where you're given a partially-filled 9 by 9 grid with
// digits. The objective is to fill the grid with the constraint that every
// row, column, and box (3 by 3 subgrid) must contain all of the digits
// from 1 to 9.
//
// Implement an efficient sudoku solver.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// True if placing `digit` at (row, col) does not clash with its row, column, or 3x3 box.
pub fn is_valid_placement(board: &Vec<Vec<i32>>, row: usize, col: usize, digit: i32) -> bool {
    for i in 0..9 {
        if board[row][i] == digit || board[i][col] == digit {
            return false;
        }
    }

    let box_row = 3 * (row / 3);
    let box_col = 3 * (col / 3);
    for r in box_row..box_row + 3 {
        for c in box_col..box_col + 3 {
            if board[r][c] == digit {
                return false;
            }
        }
    }

    true
}

/// Backtracking: find the next empty cell (0), try each digit 1-9 that doesn't violate the row/column/box
/// constraint, recurse, and undo on failure. Mutates `board` in place and returns true if a full
/// solution was found, false if the puzzle is unsolvable (the board is then back to its original contents).
///
/// Time Complexity: O(9^m) worst case, where m is the number of empty cells (pruned heavily in practice
/// by the constraint check)
/// Space Complexity: O(m) recursion depth
pub fn solve_sudoku(board: &mut Vec<Vec<i32>>) -> bool {
    for row in 0..9 {
        for col in 0..9 {
            if board[row][col] == 0 {
                for digit in 1..=9 {
                    if is_valid_placement(board, row, col, digit) {
                        board[row][col] = digit;
                        if solve_sudoku(board) {
                            return true;
                        }
                        board[row][col] = 0;
                    }
                }
                return false;
            }
        }
    }
    true
}

// --- Test Suite ---

struct Tester {
    failures: u32,
}

impl Tester {
    fn check(&mut self, number: u32, ok: bool, description: &str) {
        println!("Test {}: {} | {}", number, if ok { "PASS" } else { "FAIL" }, description);
        if !ok {
            self.failures += 1;
        }
    }
}

fn is_one_to_nine(values: &[i32]) -> bool {
    let mut sorted: Vec<i32> = values.to_vec();
    sorted.sort();
    let expected: Vec<i32> = vec![1, 2, 3, 4, 5, 6, 7, 8, 9];
    sorted == expected
}

fn rows_valid(board: &Vec<Vec<i32>>) -> bool {
    for row in board.iter() {
        if !is_one_to_nine(row) {
            return false;
        }
    }
    true
}

fn cols_valid(board: &Vec<Vec<i32>>) -> bool {
    for col in 0..9 {
        let mut column: Vec<i32> = Vec::new();
        for row in 0..9 {
            column.push(board[row][col]);
        }
        if !is_one_to_nine(&column) {
            return false;
        }
    }
    true
}

fn boxes_valid(board: &Vec<Vec<i32>>) -> bool {
    let mut box_row = 0;
    while box_row < 9 {
        let mut box_col = 0;
        while box_col < 9 {
            let mut cells: Vec<i32> = Vec::new();
            for r in box_row..box_row + 3 {
                for c in box_col..box_col + 3 {
                    cells.push(board[r][c]);
                }
            }
            if !is_one_to_nine(&cells) {
                return false;
            }
            box_col += 3;
        }
        box_row += 3;
    }
    true
}

fn main() {
    let mut t = Tester { failures: 0 };

    let puzzle: Vec<Vec<i32>> = vec![
        vec![5, 3, 0, 0, 7, 0, 0, 0, 0],
        vec![6, 0, 0, 1, 9, 5, 0, 0, 0],
        vec![0, 9, 8, 0, 0, 0, 0, 6, 0],
        vec![8, 0, 0, 0, 6, 0, 0, 0, 3],
        vec![4, 0, 0, 8, 0, 3, 0, 0, 1],
        vec![7, 0, 0, 0, 2, 0, 0, 0, 6],
        vec![0, 6, 0, 0, 0, 0, 2, 8, 0],
        vec![0, 0, 0, 4, 1, 9, 0, 0, 5],
        vec![0, 0, 0, 0, 8, 0, 0, 7, 9],
    ];
    let mut board: Vec<Vec<i32>> = puzzle.clone();
    let solved = solve_sudoku(&mut board);
    let valid = solved && rows_valid(&board) && cols_valid(&board) && boxes_valid(&board);
    t.check(
        1,
        valid,
        "Solvable puzzle | solveSudoku returned true and all rows/cols/boxes contain 1-9",
    );

    let mut givens_preserved = true;
    for r in 0..9 {
        for c in 0..9 {
            givens_preserved &= puzzle[r][c] == 0 || puzzle[r][c] == board[r][c];
        }
    }
    t.check(2, givens_preserved, "Original givens preserved in solved board");

    let complete: Vec<Vec<i32>> = vec![
        vec![5, 3, 4, 6, 7, 8, 9, 1, 2],
        vec![6, 7, 2, 1, 9, 5, 3, 4, 8],
        vec![1, 9, 8, 3, 4, 2, 5, 6, 7],
        vec![8, 5, 9, 7, 6, 1, 4, 2, 3],
        vec![4, 2, 6, 8, 5, 3, 7, 9, 1],
        vec![7, 1, 3, 9, 2, 4, 8, 5, 6],
        vec![9, 6, 1, 5, 3, 7, 2, 8, 4],
        vec![2, 8, 7, 4, 1, 9, 6, 3, 5],
        vec![3, 4, 5, 2, 8, 6, 1, 7, 9],
    ];
    let mut complete_copy: Vec<Vec<i32>> = complete.clone();
    let result3 = solve_sudoku(&mut complete_copy);
    t.check(
        3,
        result3 && complete_copy == complete,
        &format!("Already-complete valid board | Expected: true unchanged, Got: {}", result3),
    );

    let mut unsolvable: Vec<Vec<i32>> = puzzle.clone();
    unsolvable[0][1] = 5; // row 0 already has a 5 at column 0 -> contradiction
    let result4 = solve_sudoku(&mut unsolvable);
    t.check(4, !result4, &format!("Unsolvable puzzle | Expected: false, Got: {}", result4));

    if t.failures > 0 {
        std::process::exit(1);
    }
}
