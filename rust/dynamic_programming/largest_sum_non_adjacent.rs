// This problem was asked by Airbnb.
//
// Given a list of integers, write a function that returns the largest sum of
// non-adjacent numbers. Numbers can be 0 or negative.
//
// For example, [2, 4, 6, 2, 5] should return 13, since we pick 2, 6, and 5.
// [5, 1, 1, 5] should return 10, since we pick 5 and 5.
//
// Follow-up: Can you do this in O(N) time and constant space?
//
// Design note: picking zero numbers is a valid (empty) selection, so an
// all-negative input returns 0 rather than the least-negative element.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp;

/// Classic "house robber" recurrence, kept to two rolling variables instead of a dp array to satisfy the O(N)
/// time / O(1) space follow-up:
/// - incl = best sum of a selection that ends by taking the current number
/// - excl = best sum of a selection that skips the current number
///
/// Both start at 0, which is what allows the empty selection (and thus a result of 0 for all-negative
/// inputs). The sums are held in an i64, which cannot overflow for i32 inputs unless the array has more than
/// about 4 billion elements.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn largest_sum_non_adjacent(nums: &[i32]) -> i64 {
    let mut incl: i64 = 0;
    let mut excl: i64 = 0;

    for &num in nums.iter() {
        let new_incl: i64 = excl + num as i64;
        excl = cmp::max(incl, excl);
        incl = new_incl;
    }

    cmp::max(incl, excl)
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

    let inputs: Vec<Vec<i32>> = vec![
        vec![2, 4, 6, 2, 5],
        vec![5, 1, 1, 5],
        vec![],
        vec![-1, -2, -3],      // all negative -> empty selection wins
        vec![0, 0, 0],
        vec![5],
        vec![3, -5, 3, -5, 3], // negatives force skipping alternates anyway
    ];
    let expected: Vec<i64> = vec![13, 10, 0, 0, 0, 5, 9];

    for i in 0..inputs.len() {
        let result: i64 = largest_sum_non_adjacent(&inputs[i]);
        t.check(
            (i + 1) as u32,
            result == expected[i],
            &format!("Input: {:?} | Expected: {}, Got: {}", inputs[i], expected[i], result),
        );
    }

    let big: i64 = largest_sum_non_adjacent(&[i32::MAX, 0, i32::MAX]);
    t.check(
        inputs.len() as u32 + 1,
        big == 2i64 * (i32::MAX as i64),
        &format!(
            "sums beyond the int range are exact | Expected: {}, Got: {}",
            2i64 * (i32::MAX as i64),
            big
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
