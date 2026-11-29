// This problem was asked by Facebook.
//
// Given an N by N matrix, rotate it by 90 degrees clockwise.
//
// For example, given the following matrix:
//
// [[1, 2, 3],
//  [4, 5, 6],
//  [7, 8, 9]]
//
// you should return:
//
// [[7, 4, 1],
//  [8, 5, 2],
//  [9, 6, 3]]
//
// Follow-up: What if you couldn't use any extra space?

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// With extra space: reading the original column by column from the bottom row up gives each new row
/// (new[c][r] = old[rows - 1 - r][c]). The input is not modified. Works for any rectangular matrix
/// (the result is cols x rows); an empty matrix gives an empty matrix.
///
/// Returns Err if the rows have different lengths.
///
/// Time Complexity: O(n^2)
/// Space Complexity: O(n^2)
pub fn rotate_clockwise(matrix: &[Vec<i32>]) -> Result<Vec<Vec<i32>>, String> {
    let rows = matrix.len();
    if rows == 0 {
        return Ok(Vec::new());
    }
    let cols = matrix[0].len();
    for row in matrix.iter() {
        if row.len() != cols {
            return Err("all rows must have the same length".to_string());
        }
    }
    let mut result: Vec<Vec<i32>> = vec![vec![0; rows]; cols];
    for r in 0..rows {
        for c in 0..cols {
            result[c][r] = matrix[rows - 1 - r][c];
        }
    }
    Ok(result)
}

/// Follow-up, no extra space: rotate one square "ring" at a time. For each position (i, j) on the top edge
/// of a ring, move four cells around the ring in a cycle (top <- left <- bottom <- right <- top),
/// using a single temporary variable. Each ring layer is handled independently, working from the outside in.
///
/// Mutates `matrix` in place. Returns Err if the matrix is not square.
///
/// Time Complexity: O(n^2)
/// Space Complexity: O(1)
pub fn rotate_clockwise_in_place(matrix: &mut Vec<Vec<i32>>) -> Result<(), String> {
    let n = matrix.len();
    for row in matrix.iter() {
        if row.len() != n {
            return Err("matrix must be square".to_string());
        }
    }
    for layer in 0..(n / 2) {
        let first = layer;
        let last = n - 1 - layer;
        for i in first..last {
            let offset = i - first;
            let top = matrix[first][i];
            matrix[first][i] = matrix[last - offset][first]; // left   -> top
            matrix[last - offset][first] = matrix[last][last - offset]; // bottom -> left
            matrix[last][last - offset] = matrix[i][last]; // right  -> bottom
            matrix[i][last] = top; // top    -> right
        }
    }
    Ok(())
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
        vec![vec![1, 2, 3], vec![4, 5, 6], vec![7, 8, 9]],
        vec![vec![1]],
        vec![vec![1, 2], vec![3, 4]],
        vec![],
        vec![
            vec![1, 2, 3, 4],
            vec![5, 6, 7, 8],
            vec![9, 10, 11, 12],
            vec![13, 14, 15, 16],
        ],
        vec![
            vec![1, 2, 3, 4, 5],
            vec![6, 7, 8, 9, 10],
            vec![11, 12, 13, 14, 15],
            vec![16, 17, 18, 19, 20],
            vec![21, 22, 23, 24, 25],
        ],
    ];
    let expecteds: Vec<Vec<Vec<i32>>> = vec![
        vec![vec![7, 4, 1], vec![8, 5, 2], vec![9, 6, 3]],
        vec![vec![1]],
        vec![vec![3, 1], vec![4, 2]],
        vec![],
        vec![
            vec![13, 9, 5, 1],
            vec![14, 10, 6, 2],
            vec![15, 11, 7, 3],
            vec![16, 12, 8, 4],
        ],
        vec![
            vec![21, 16, 11, 6, 1],
            vec![22, 17, 12, 7, 2],
            vec![23, 18, 13, 8, 3],
            vec![24, 19, 14, 9, 4],
            vec![25, 20, 15, 10, 5],
        ],
    ];

    let mut number: u32 = 0;
    for i in 0..matrices.len() {
        number += 1;
        let matrix: Vec<Vec<i32>> = matrices[i].clone();
        let snapshot: Vec<Vec<i32>> = matrix.clone();
        let result: Vec<Vec<i32>> = rotate_clockwise(&matrix).unwrap_or_else(|_| Vec::new());
        let ok = result == expecteds[i] && matrix == snapshot;
        t.check(
            number,
            ok,
            &format!(
                "copy version, n={} | Expected: {:?}, Got: {:?}",
                matrix.len(),
                expecteds[i],
                result
            ),
        );
    }

    for i in 0..matrices.len() {
        number += 1;
        let mut target: Vec<Vec<i32>> = matrices[i].clone();
        let outcome = rotate_clockwise_in_place(&mut target);
        let ok = outcome.is_ok() && target == expecteds[i];
        t.check(
            number,
            ok,
            &format!(
                "in-place version, n={} (same object mutated) | Expected: {:?}, Got: {:?}",
                matrices[i].len(),
                expecteds[i],
                target
            ),
        );
    }

    // Four quarter-turns must give back the original.
    number += 1;
    let original: Vec<Vec<i32>> = vec![vec![1, 2, 3], vec![4, 5, 6], vec![7, 8, 9]];
    let mut turned: Vec<Vec<i32>> = original.clone();
    for _ in 0..4 {
        let _ = rotate_clockwise_in_place(&mut turned);
    }
    t.check(
        number,
        turned == original,
        &format!("four in-place rotations restore the matrix | Got: {:?}", turned),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
