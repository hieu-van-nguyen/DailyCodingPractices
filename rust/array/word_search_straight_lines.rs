// This problem was asked by Microsoft.
//
// Given a 2D matrix of characters and a target word, write a function that
// returns whether the word can be found in the matrix by going
// left-to-right, or up-to-down.
//
// For example, given the following matrix:
//
// [['F', 'A', 'C', 'I'],
//  ['O', 'B', 'Q', 'P'],
//  ['A', 'N', 'O', 'B'],
//  ['M', 'A', 'S', 'S']]
//
// and the target word 'FOAM', you should return true, since it's the
// leftmost column. Similarly, given the target word 'MASS', you should
// return true, since it's the last row.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Only two directions are allowed -- left-to-right along a row, or top-to-bottom along a column (no
/// reverse, no diagonal) -- so the whole matrix reduces to a set of row-strings and column-strings, and the
/// question becomes a plain substring check against each one.
///
/// Returns `false` for a matrix with no rows or empty rows. All rows are assumed to have the same
/// length as the first row (a shorter row would panic with an index out of bounds, like Java's
/// ArrayIndexOutOfBoundsException).
///
/// Time Complexity: O(rows * cols), to build the row/column strings; substring search is linear in
/// string length
/// Space Complexity: O(rows * cols), for the row/column strings
pub fn word_search(matrix: &[Vec<char>], word: &str) -> bool {
    if matrix.is_empty() || matrix[0].is_empty() {
        return false;
    }

    let rows = matrix.len();
    let cols = matrix[0].len();

    for row in matrix.iter() {
        let line: String = row.iter().collect();
        if line.contains(word) {
            return true;
        }
    }

    for c in 0..cols {
        let mut column = String::new();
        for r in 0..rows {
            column.push(matrix[r][c]);
        }
        if column.contains(word) {
            return true;
        }
    }

    false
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

    let matrix: Vec<Vec<char>> = vec![
        vec!['F', 'A', 'C', 'I'],
        vec!['O', 'B', 'Q', 'P'],
        vec!['A', 'N', 'O', 'B'],
        vec!['M', 'A', 'S', 'S'],
    ];

    let words: Vec<&str> = vec![
        "FOAM", // leftmost column, top-to-bottom
        "MASS", // last row, left-to-right
        "ACIP", // not a contiguous straight run
        "MAOF", // 'FOAM' spelled backwards -- must NOT match (no reverse)
        "BQ",   // contiguous substring within row 1
        "XYZ",  // not present at all
    ];
    let expecteds: Vec<bool> = vec![true, true, false, false, true, false];

    for i in 0..words.len() {
        let result = word_search(&matrix, words[i]);
        t.check(
            (i + 1) as u32,
            result == expecteds[i],
            &format!("word='{}' | Expected: {}, Got: {}", words[i], expecteds[i], result),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
