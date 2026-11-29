// This problem was asked by Goldman Sachs.
//
// Given a list of numbers L, implement a method sum(i, j) which returns
// the sum from the sublist L[i:j] (including i, excluding j).
//
// For example, given L = [1, 2, 3, 4, 5], sum(1, 3) should return
// sum([2, 3]), which is 5.
//
// You can assume that you can do some pre-processing. sum() should be
// optimized over the pre-processing step.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;

/// Pre-processing builds prefix sums: prefix[k] is the sum of the first k elements (prefix[0] = 0). Then
/// sum(i, j) = prefix[j] - prefix[i], a constant-time lookup no matter how long the range is.
///
/// Bounds follow Python slice semantics (not panics): indices are clamped to [0, L.len()] and an
/// empty or reversed range sums to 0. The original array is not kept (the prefix sums are a copy of the
/// information), so later changes to it don't affect results. Sums are i64.
///
/// Time Complexity: O(n) pre-processing, O(1) per sum()
/// Space Complexity: O(n)
pub struct RangeSum {
    prefix: Vec<i64>,
}

impl RangeSum {
    pub fn new(values: &[i32]) -> RangeSum {
        let mut prefix: Vec<i64> = vec![0; values.len() + 1];
        for k in 0..values.len() {
            prefix[k + 1] = prefix[k] + values[k] as i64;
        }
        RangeSum { prefix }
    }

    /// Sum of L[i:j] (including i, excluding j), with i and j clamped to [0, L.len()]; empty/reversed gives 0.
    pub fn sum(&self, i: i64, j: i64) -> i64 {
        let n: i64 = (self.prefix.len() as i64) - 1;
        let ci: i64 = i.min(n).max(0);
        let cj: i64 = j.min(n).max(0);
        if ci >= cj {
            return 0;
        }
        self.prefix[cj as usize] - self.prefix[ci as usize]
    }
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

    let values: Vec<i32> = vec![1, 2, 3, 4, 5];
    let rs = RangeSum::new(&values);

    let cases: Vec<(i64, i64, i64, &str)> = vec![
        (1, 3, 5, "prompt example sum([2, 3])"),
        (0, 5, 15, "full range"),
        (0, 0, 0, "empty range"),
        (2, 2, 0, "empty range in the middle"),
        (4, 5, 5, "last element"),
        (0, 1, 1, "first element"),
        (3, 1, 0, "reversed range"),
        (-2, 2, 3, "negative start clamps to 0, like a slice"),
        (3, 99, 9, "end beyond the list clamps to len(L)"),
    ];
    let mut number: u32 = 0;
    for c in cases.iter() {
        number += 1;
        let i = c.0;
        let j = c.1;
        let want = c.2;
        let result = rs.sum(i, j);
        t.check(
            number,
            result == want,
            &format!("sum({}, {}) {} | Expected: {}, Got: {}", i, j, c.3, want, result),
        );
    }

    number += 1;
    let empty = RangeSum::new(&[]);
    t.check(number, empty.sum(0, 0) == 0 && empty.sum(0, 5) == 0, "empty list");

    number += 1;
    let neg = RangeSum::new(&[5, -3, 2, -8, 4]);
    let ok = neg.sum(0, 5) == 0 && neg.sum(1, 4) == -9 && neg.sum(3, 4) == -8;
    t.check(number, ok, "negative values");

    number += 1;
    let mut source: Vec<i32> = vec![1, 2, 3];
    let snapshot_rs = RangeSum::new(&source);
    source[0] = 100;
    t.check(
        number,
        snapshot_rs.sum(0, 3) == 6,
        "later edits to the source list don't change results",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
