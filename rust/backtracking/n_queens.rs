// This problem was asked by Microsoft.
//
// You have an N by N board. Write a function that, given N, returns the
// number of possible arrangements of the board where N queens can be placed
// on the board without threatening each other, i.e. no two queens share the
// same row, column, or diagonal.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Backtracking, placing one queen per row. Since no two queens can share a row by construction, only columns
/// and the two diagonal directions need to be tracked; a queen at (row, col) lies on the diagonal (row - col)
/// and anti-diagonal (row + col), so a boolean flag array for each gives O(1) conflict checks.
/// Returns 0 when `n <= 0`.
///
/// Time Complexity: O(n!) worst case (bounded further by pruning)
/// Space Complexity: O(n) for the tracking arrays and recursion stack
pub fn count_n_queens(n: i32) -> i64 {
    if n <= 0 {
        return 0;
    }
    let size: usize = n as usize;
    let mut columns: Vec<bool> = vec![false; size];
    let mut diagonals: Vec<bool> = vec![false; 2 * size - 1];
    let mut anti_diagonals: Vec<bool> = vec![false; 2 * size - 1];
    backtrack(0, size, &mut columns, &mut diagonals, &mut anti_diagonals)
}

fn backtrack(
    row: usize,
    n: usize,
    columns: &mut Vec<bool>,
    diagonals: &mut Vec<bool>,
    anti_diagonals: &mut Vec<bool>,
) -> i64 {
    if row == n {
        return 1;
    }
    let mut count: i64 = 0;
    for col in 0..n {
        let diag: usize = row + n - 1 - col; // shifted so the index is non-negative
        let anti_diag: usize = row + col;
        if columns[col] || diagonals[diag] || anti_diagonals[anti_diag] {
            continue;
        }
        columns[col] = true;
        diagonals[diag] = true;
        anti_diagonals[anti_diag] = true;

        count += backtrack(row + 1, n, columns, diagonals, anti_diagonals);

        columns[col] = false;
        diagonals[diag] = false;
        anti_diagonals[anti_diag] = false;
    }
    count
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

fn main() {
    let mut t = Tester { failures: 0 };
    let cases: [(i32, i64); 6] = [(1, 1), (2, 0), (3, 0), (4, 2), (5, 10), (8, 92)];
    for i in 0..cases.len() {
        let n: i32 = cases[i].0;
        let expected: i64 = cases[i].1;
        let result: i64 = count_n_queens(n);
        t.check(
            (i + 1) as u32,
            result == expected,
            &format!("n={} | Expected: {}, Got: {}", n, expected, result),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
