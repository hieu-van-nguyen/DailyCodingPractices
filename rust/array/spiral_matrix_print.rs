// This problem was asked by Amazon.
//
// Given a N by M matrix of numbers, print out the matrix in a clockwise
// spiral.
//
// For example, given the following matrix:
//
// [[1,  2,  3,  4,  5],
//  [6,  7,  8,  9,  10],
//  [11, 12, 13, 14, 15],
//  [16, 17, 18, 19, 20]]
//
// You should print out the following:
//
// 1
// 2
// 3
// 4
// 5
// 10
// 15
// 20
// 19
// 18
// 17
// 16
// 11
// 6
// 7
// 8
// 9
// 14
// 13
// 12

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// Maintain four shrinking boundaries (top, bottom, left, right). Traverse the current top row
/// left-to-right, the current right column top-to-bottom, the current bottom row right-to-left, and the
/// current left column bottom-to-top, then shrink each boundary inward by one and repeat until the
/// boundaries cross.
///
/// Returns the values in spiral order as a Vec (printing them one per line is then trivial). A matrix
/// with no rows or empty rows gives an empty Vec. All rows are assumed to have the same length as the
/// first row (a shorter row would panic with an index out of bounds).
///
/// Time Complexity: O(n * m)
/// Space Complexity: O(n * m) for the output list (O(1) extra otherwise)
pub fn spiral_order(matrix: &[Vec<i32>]) -> Vec<i32> {
    let mut result: Vec<i32> = Vec::new();
    if matrix.is_empty() || matrix[0].is_empty() {
        return result;
    }

    let mut top: i64 = 0;
    let mut bottom: i64 = matrix.len() as i64 - 1;
    let mut left: i64 = 0;
    let mut right: i64 = matrix[0].len() as i64 - 1;

    while top <= bottom && left <= right {
        for c in left..=right {
            result.push(matrix[top as usize][c as usize]);
        }
        top += 1;

        for r in top..=bottom {
            result.push(matrix[r as usize][right as usize]);
        }
        right -= 1;

        if top <= bottom {
            for c in (left..=right).rev() {
                result.push(matrix[bottom as usize][c as usize]);
            }
            bottom -= 1;
        }

        if left <= right {
            for r in (top..=bottom).rev() {
                result.push(matrix[r as usize][left as usize]);
            }
            left += 1;
        }
    }

    result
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

    let matrix: Vec<Vec<i32>> = vec![
        vec![1, 2, 3, 4, 5],
        vec![6, 7, 8, 9, 10],
        vec![11, 12, 13, 14, 15],
        vec![16, 17, 18, 19, 20],
    ];
    let expected: Vec<i32> = vec![1, 2, 3, 4, 5, 10, 15, 20, 19, 18, 17, 16, 11, 6, 7, 8, 9, 14, 13, 12];
    let result = spiral_order(&matrix);
    t.check(1, result == expected, &format!("4x5 matrix | Expected: {:?}, Got: {:?}", expected, result));

    let square: Vec<Vec<i32>> = vec![vec![1, 2], vec![3, 4]];
    let result2 = spiral_order(&square);
    t.check(
        2,
        result2 == vec![1, 2, 4, 3],
        &format!("2x2 matrix | Expected: [1, 2, 4, 3], Got: {:?}", result2),
    );

    let single_row: Vec<Vec<i32>> = vec![vec![1, 2, 3]];
    let result3 = spiral_order(&single_row);
    t.check(
        3,
        result3 == vec![1, 2, 3],
        &format!("Single row | Expected: [1, 2, 3], Got: {:?}", result3),
    );

    let single_col: Vec<Vec<i32>> = vec![vec![1], vec![2], vec![3]];
    let result4 = spiral_order(&single_col);
    t.check(
        4,
        result4 == vec![1, 2, 3],
        &format!("Single column | Expected: [1, 2, 3], Got: {:?}", result4),
    );

    let empty: Vec<Vec<i32>> = Vec::new();
    let result5 = spiral_order(&empty);
    t.check(5, result5.is_empty(), &format!("Empty matrix | Expected: [], Got: {:?}", result5));

    if t.failures > 0 {
        std::process::exit(1);
    }
}
