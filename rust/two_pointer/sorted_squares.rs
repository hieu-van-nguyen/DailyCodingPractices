// This problem was asked by Google.
//
// Given a sorted list of integers, square the elements and give the output
// in sorted order.
//
// For example, given [-9, -2, 0, 2, 3], return [0, 4, 4, 9, 81].

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// The largest square is always at one of the two ends of the sorted input (the most negative or the most
/// positive value). Keep one pointer at each end, repeatedly take the end with the larger absolute value, and
/// write its square into the output from the back toward the front. The input is not modified. Squares are
/// returned as i64, so no i32 value overflows.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n) for the output
pub fn sorted_squares(nums: &[i32]) -> Vec<i64> {
    let n: usize = nums.len();
    let mut result: Vec<i64> = vec![0i64; n];
    let mut lo: usize = 0;
    let mut hi: i64 = n as i64 - 1;

    for write in (0..n).rev() {
        let lo_val: i64 = nums[lo] as i64;
        let hi_val: i64 = nums[hi as usize] as i64;
        if lo_val.abs() > hi_val.abs() {
            result[write] = lo_val * lo_val;
            lo += 1;
        } else {
            result[write] = hi_val * hi_val;
            hi -= 1;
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

    let inputs: Vec<Vec<i32>> = vec![
        vec![-9, -2, 0, 2, 3],
        vec![],
        vec![-5],
        vec![-3, -2, -1],
        vec![1, 2, 3],
        vec![-2, -2, 2, 2],
        vec![-7, -3, 2, 3, 11],
    ];
    let expecteds: Vec<Vec<i64>> = vec![
        vec![0, 4, 4, 9, 81],
        vec![],
        vec![25],
        vec![1, 4, 9],
        vec![1, 4, 9],
        vec![4, 4, 4, 4],
        vec![4, 9, 9, 49, 121],
    ];

    let mut test_number: u32 = 0;
    for i in 0..inputs.len() {
        test_number += 1;
        let result: Vec<i64> = sorted_squares(&inputs[i]);
        t.check(
            test_number,
            result == expecteds[i],
            &format!(
                "nums={:?} | Expected: {:?}, Got: {:?}",
                inputs[i], expecteds[i], result
            ),
        );
    }

    test_number += 1;
    let original: Vec<i32> = vec![-4, -1, 0, 3];
    let snapshot: Vec<i32> = original.clone();
    let _ = sorted_squares(&original);
    t.check(
        test_number,
        original == snapshot,
        &format!("input is not modified | Expected: {:?}, Got: {:?}", snapshot, original),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
