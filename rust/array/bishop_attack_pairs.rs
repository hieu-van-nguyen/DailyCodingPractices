// This problem was asked by Google.
//
// On our special chessboard, two bishops attack each other if they share
// the same diagonal. This includes bishops that have another bishop
// located between them, i.e. bishops can attack through pieces.
//
// You are given N bishops, represented as (row, column) tuples on a M by
// M chessboard. Write a function to count the number of pairs of bishops
// that attack each other. The ordering of the pair doesn't matter: (1, 2)
// is considered the same as (2, 1).
//
// For example, given M = 5 and the list of bishops:
//
// (0, 0)
// (1, 2)
// (2, 2)
// (4, 0)
//
// The board would look like this:
//
// [b 0 0 0 0]
// [0 0 b 0 0]
// [0 0 b 0 0]
// [0 0 0 0 0]
// [b 0 0 0 0]
//
// You should return 2, since bishops 1 and 3 attack each other, as well as
// bishops 3 and 4.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// Counts the pairs of bishops that share a diagonal. Each bishop is a (row, col) tuple.
///
/// Every square on one diagonal (top-left to bottom-right direction) shares the same value of
/// (row - col); every square on the other diagonal direction shares the same value of (row + col).
/// Group bishops by each of those two keys; any two bishops sharing a group attack each other. Within a
/// group of size k, the number of pairs is k choose 2 = k * (k - 1) / 2.
///
/// Time Complexity: O(n), where n is the number of bishops
/// Space Complexity: O(n), for the diagonal group counts
pub fn count_attacking_pairs(bishops: &[(i32, i32)]) -> i64 {
    let mut diag1_counts: HashMap<i32, i64> = HashMap::new(); // row - col
    let mut diag2_counts: HashMap<i32, i64> = HashMap::new(); // row + col

    for &(row, col) in bishops {
        *diag1_counts.entry(row - col).or_insert(0) += 1;
        *diag2_counts.entry(row + col).or_insert(0) += 1;
    }

    let mut total: i64 = 0;
    for (_key, &count) in diag1_counts.iter() {
        total += pairs(count);
    }
    for (_key, &count) in diag2_counts.iter() {
        total += pairs(count);
    }
    total
}

fn pairs(count: i64) -> i64 {
    count * (count - 1) / 2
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

    let bishops: Vec<(i32, i32)> = vec![(0, 0), (1, 2), (2, 2), (4, 0)];
    let result1 = count_attacking_pairs(&bishops);
    t.check(1, result1 == 2, &format!("Prompt example | Expected: 2, Got: {}", result1));

    let no_pairs: Vec<(i32, i32)> = vec![(0, 0), (0, 3), (3, 1)];
    let result2 = count_attacking_pairs(&no_pairs);
    t.check(2, result2 == 0, &format!("No shared diagonals | Expected: 0, Got: {}", result2));

    let same_diag: Vec<(i32, i32)> = vec![(0, 0), (1, 1), (2, 2), (3, 3)];
    let result3 = count_attacking_pairs(&same_diag);
    t.check(3, result3 == 6, &format!("4 bishops on one diagonal | Expected: 6, Got: {}", result3));

    let single: Vec<(i32, i32)> = vec![(0, 0)];
    t.check(4, count_attacking_pairs(&single) == 0, "Single bishop | Expected: 0");

    let none: Vec<(i32, i32)> = Vec::new();
    t.check(5, count_attacking_pairs(&none) == 0, "No bishops | Expected: 0");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
