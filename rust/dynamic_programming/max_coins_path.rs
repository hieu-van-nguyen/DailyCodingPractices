// This question was asked by Zillow.
//
// You are given a 2-d matrix where each cell represents number of coins in
// that cell. Assuming we start at matrix[0][0], and can only move right or
// down, find the maximum number of coins you can collect by the bottom
// right corner.
//
// For example, in this matrix
//
// 0 3 1 1
// 2 0 0 4
// 1 5 3 1
//
// The most we can collect is 0 + 2 + 1 + 5 + 3 + 1 = 12 coins.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::max;

/// The best total for reaching a cell is that cell's coins plus the better of the totals for the cell above and
/// the cell to the left (the only two cells you can arrive from). A single rolling row is enough because each
/// row depends only on the previous one. The input matrix is not modified. An empty matrix (or one whose first
/// row is empty) gives 0. Totals are accumulated in an i64.
///
/// Time Complexity: O(rows * cols)
/// Space Complexity: O(cols)
pub fn max_coins(matrix: &[Vec<i32>]) -> i64 {
    if matrix.is_empty() || matrix[0].is_empty() {
        return 0;
    }
    let cols = matrix[0].len();
    let mut best: Vec<i64> = vec![0; cols];
    for r in 0..matrix.len() {
        let row = &matrix[r];
        for c in 0..cols {
            let v = row[c] as i64;
            if r == 0 && c == 0 {
                best[c] = v;
            } else if r == 0 {
                best[c] = best[c - 1] + v;
            } else if c == 0 {
                best[c] = best[c] + v;
            } else {
                best[c] = max(best[c], best[c - 1]) + v;
            }
        }
    }
    best[cols - 1]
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

    let matrices: Vec<Vec<Vec<i32>>> = vec![
        vec![vec![0, 3, 1, 1], vec![2, 0, 0, 4], vec![1, 5, 3, 1]],
        vec![vec![5]],
        vec![vec![1, 2, 3]],              // single row
        vec![vec![1], vec![2], vec![3]],  // single column
        vec![],
        vec![vec![0, 0], vec![0, 0]],
        vec![vec![1, 2], vec![5, 1]],     // down-then-right beats right-then-down
    ];
    let expecteds: Vec<i64> = vec![12, 5, 6, 6, 0, 0, 7];

    let mut test_number: u32 = 0;
    for i in 0..matrices.len() {
        test_number += 1;
        let result = max_coins(&matrices[i]);
        t.check(
            test_number,
            result == expecteds[i],
            &format!("matrix={:?} | Expected: {}, Got: {}", matrices[i], expecteds[i], result),
        );
    }

    test_number += 1;
    let matrix: Vec<Vec<i32>> = vec![vec![0, 3, 1, 1], vec![2, 0, 0, 4], vec![1, 5, 3, 1]];
    let snapshot: Vec<Vec<i32>> = matrix.clone();
    max_coins(&matrix);
    t.check(test_number, matrix == snapshot, "input matrix is not modified");

    test_number += 1;
    let m = i32::MAX;
    let huge: Vec<Vec<i32>> = vec![vec![m, m], vec![m, m]];
    t.check(
        test_number,
        max_coins(&huge) == 3i64 * (i32::MAX as i64),
        &format!("totals beyond the int range are accumulated in an i64 | Got: {}", max_coins(&huge)),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
