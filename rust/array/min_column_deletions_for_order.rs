// This problem was asked by Google.
//
// You are given an N by M 2D matrix of lowercase letters. Determine the
// minimum number of columns that can be removed to ensure that each row is
// ordered from top to bottom lexicographically. That is, the letter at
// each column is lexicographically later as you go down each row. It does
// not matter whether each row itself is ordered lexicographically.
//
// For example, given the following table:
//
// cba
// daf
// ghi
//
// This is not ordered because of the a in the center. We can remove the
// second column to make it ordered:
//
// ca
// df
// gi
//
// So your function should return 1, since we only needed to remove 1
// column.
//
// As another example, given the following table:
//
// abcdef
//
// Your function should return 0, since the rows are already ordered
// (there's only one row).
//
// As another example, given the following table:
//
// zyx
// wvu
// tsr
//
// Your function should return 3, since we would need to remove all the
// columns to order it.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Each column is independent: a column survives only if, reading it top to bottom, every consecutive pair of
/// rows is non-decreasing (`rows[r][col] <= rows[r + 1][col]`). Any column that violates this at even one row
/// boundary must be removed. (This is a per-column check, not a whole-row lexicographic comparison -- the given
/// examples' first two rows can already compare as sorted strings while an individual column still goes
/// backwards.)
///
/// The matrix is given as a slice of equal-length strings (one per row; ASCII lowercase letters, so bytes are
/// compared). Zero or one row needs no deletions. Rows shorter than the first row return `Err` (the Java
/// version throws StringIndexOutOfBoundsException, the Python version raises an IndexError).
///
/// Time Complexity: O(rows * cols)
/// Space Complexity: O(1)
pub fn min_column_deletions(rows: &[&str]) -> Result<i32, String> {
    if rows.len() <= 1 {
        return Ok(0);
    }

    let num_cols: usize = rows[0].len();
    let mut removals: i32 = 0;

    for col in 0..num_cols {
        for r in 0..(rows.len() - 1) {
            let upper: &[u8] = rows[r].as_bytes();
            let lower: &[u8] = rows[r + 1].as_bytes();
            if col >= upper.len() || col >= lower.len() {
                return Err(format!("row too short for column {}", col));
            }
            if upper[col] > lower[col] {
                removals += 1;
                break;
            }
        }
    }

    Ok(removals)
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

    let inputs: Vec<Vec<&str>> = vec![
        vec!["cba", "daf", "ghi"],
        vec!["abcdef"],
        vec!["zyx", "wvu", "tsr"],
        vec!["ab", "cd", "ef"], // already fully ordered
        vec![],
    ];
    let expected: Vec<i32> = vec![1, 0, 3, 0, 0];

    for i in 0..inputs.len() {
        let result: i32 = min_column_deletions(&inputs[i]).unwrap();
        t.check(
            (i + 1) as u32,
            result == expected[i],
            &format!("rows={:?} | Expected: {}, Got: {}", inputs[i], expected[i], result),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
