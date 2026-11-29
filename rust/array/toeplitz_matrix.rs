// This problem was asked by Google.
//
// In linear algebra, a Toeplitz matrix is one in which the elements on any
// given diagonal from top left to bottom right are identical.
//
// Here is an example:
//
// 1 2 3 4 8
// 5 1 2 3 4
// 4 5 1 2 3
// 7 4 5 1 2
//
// Write a program to determine whether a given input is a Toeplitz matrix

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{HashMap, HashSet};
use std::hash::Hash;

/// A diagonal from top-left to bottom-right is a chain of cells (r, c), (r + 1, c + 1), (r + 2, c + 2), ...,
/// and all of its elements are equal exactly when every cell equals the one diagonally above and to its
/// left. So it is enough to compare each cell (except those in the first row and first column, which have no
/// such neighbour) with matrix[r - 1][c - 1]; equality is transitive along the chain.
///
/// The function is generic (the Python version accepts any comparable values, e.g. strings); elements are
/// compared with `PartialEq`.
///
/// `matrix` is a slice of equally long rows. Empty matrices (no rows or empty rows) have no
/// diagonals to disagree and count as Toeplitz. Rows of different lengths return `Err`,
/// since it would not be a matrix.
///
/// Time Complexity: O(rows * cols)
/// Space Complexity: O(1)
pub fn is_toeplitz<T: PartialEq>(matrix: &[Vec<T>]) -> Result<bool, String> {
    if !matrix.is_empty() {
        let width = matrix[0].len();
        for row in matrix.iter() {
            if row.len() != width {
                return Err("all rows must have the same length".to_string());
            }
        }
    }
    for r in 1..matrix.len() {
        for c in 1..matrix[r].len() {
            if matrix[r][c] != matrix[r - 1][c - 1] {
                return Ok(false);
            }
        }
    }
    Ok(true)
}

/// Independent oracle: gather the values on each diagonal (r - c is constant along it) and check that each
/// diagonal holds one value.
pub fn is_toeplitz_by_diagonals<T: Clone + Eq + Hash>(matrix: &[Vec<T>]) -> bool {
    let mut diagonals: HashMap<i64, HashSet<T>> = HashMap::new();
    for r in 0..matrix.len() {
        for c in 0..matrix[r].len() {
            let key: i64 = r as i64 - c as i64;
            diagonals
                .entry(key)
                .or_insert_with(HashSet::new)
                .insert(matrix[r][c].clone());
        }
    }
    for (_key, values) in diagonals.iter() {
        if values.len() != 1 {
            return false;
        }
    }
    true
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / 9007199254740992.0
    }
}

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

fn check_case<T: Clone + Eq + Hash>(
    t: &mut Tester,
    number: u32,
    name: &str,
    matrix: &Vec<Vec<T>>,
    expected: bool,
) {
    let outcome: Result<bool, String> = is_toeplitz(&matrix[..]);
    let result: bool = outcome.clone().unwrap_or(false);
    let ok = outcome.is_ok() && result == expected && result == is_toeplitz_by_diagonals(&matrix[..]);
    t.check(
        number,
        ok,
        &format!("{} | Expected: {}, Got: {}", name, expected, result),
    );
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt: Vec<Vec<i32>> = vec![
        vec![1, 2, 3, 4, 8],
        vec![5, 1, 2, 3, 4],
        vec![4, 5, 1, 2, 3],
        vec![7, 4, 5, 1, 2],
    ];
    t.check(1, is_toeplitz(&prompt) == Ok(true), "prompt example | Expected: true");

    let mut broken: Vec<Vec<i32>> = prompt.clone();
    broken[3][4] = 9;
    t.check(
        2,
        is_toeplitz(&broken) == Ok(false),
        "one wrong element on the main diagonal run | Expected: false",
    );

    let no_rows: Vec<Vec<i32>> = Vec::new();
    check_case(&mut t, 3, "no rows", &no_rows, true);
    let empty_rows: Vec<Vec<i32>> = vec![Vec::new(), Vec::new()];
    check_case(&mut t, 4, "empty rows", &empty_rows, true);
    check_case(&mut t, 5, "single cell", &vec![vec![7]], true);
    check_case(&mut t, 6, "single row", &vec![vec![1, 2, 3]], true);
    check_case(&mut t, 7, "single column", &vec![vec![1], vec![2], vec![3]], true);
    check_case(&mut t, 8, "constant matrix", &vec![vec![4, 4], vec![4, 4], vec![4, 4]], true);
    check_case(
        &mut t,
        9,
        "identity-like",
        &vec![vec![1, 0, 0], vec![0, 1, 0], vec![0, 0, 1]],
        true,
    );
    check_case(
        &mut t,
        10,
        "constant along anti-diagonals only",
        &vec![vec![1, 2, 3], vec![2, 3, 4]],
        false,
    );
    check_case(&mut t, 11, "corner mismatch", &vec![vec![1, 2], vec![3, 4]], false);
    check_case(
        &mut t,
        12,
        "different value only far down",
        &vec![vec![1, 2, 3], vec![4, 1, 2], vec![5, 4, 1], vec![6, 5, 9]],
        false,
    );
    let strings: Vec<Vec<String>> = vec![
        vec!["a".to_string(), "b".to_string()],
        vec!["c".to_string(), "a".to_string()],
    ];
    check_case(&mut t, 13, "strings", &strings, true);

    let ragged: Vec<Vec<i32>> = vec![vec![1, 2], vec![3]];
    t.check(
        14,
        is_toeplitz(&ragged).is_err(),
        "rows of different lengths raise an error (IllegalArgumentException in Java)",
    );

    let mut rng = Rng(128);
    let mut bad: u32 = 0;
    let mut positives: u32 = 0;
    let mut negatives: u32 = 0;
    for _round in 0..2000 {
        let rows: usize = rng.next_int(6);
        let cols: usize = rng.next_int(6);
        let mut matrix: Vec<Vec<i32>> = vec![vec![0; cols]; rows];
        if rng.next_f64() < 0.5 {
            // build a genuine Toeplitz matrix from its diagonals
            let mut first: Vec<i32> = vec![0; rows + cols];
            for i in 0..first.len() {
                first[i] = rng.next_int(3) as i32;
            }
            for r in 0..rows {
                for c in 0..cols {
                    matrix[r][c] = first[r + cols - c];
                }
            }
            if rows > 0 && cols > 0 && rng.next_f64() < 0.5 {
                // sometimes damage one cell
                let rr: usize = rng.next_int(rows);
                let cc: usize = rng.next_int(cols);
                matrix[rr][cc] = rng.next_int(3) as i32;
            }
        } else {
            for r in 0..rows {
                for c in 0..cols {
                    matrix[r][c] = rng.next_int(3) as i32;
                }
            }
        }
        let result: bool = is_toeplitz(&matrix) == Ok(true);
        if result {
            positives += 1;
        } else {
            negatives += 1;
        }
        if result != is_toeplitz_by_diagonals(&matrix) {
            bad += 1;
        }
    }
    let ok = bad == 0 && positives > 200 && negatives > 200;
    t.check(
        15,
        ok,
        &format!(
            "2000 seeded random matrices (genuine, damaged and random) match the diagonal-grouping oracle ({} Toeplitz, {} not) | Bad: {}",
            positives, negatives, bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
