// This problem was asked by Facebook.
//
// Given a list of integers, return the largest product that can be made
// by multiplying any three integers.
//
// For example, if the list is [-10, -10, 5, 2], we should return 500,
// since that's -10 * -10 * 5.
//
// You can assume the list has at least three integers.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp;

/// The maximum product of three numbers is either the product of the three largest values, or the product of
/// the two smallest (most negative, so their product is a large positive) values times the single largest
/// value. Sorting makes both candidates O(1) to read off the ends of the array.
///
/// The input is not modified (a sorted copy is used). The result is an `i128` because the product of three
/// i32 values can exceed an i64. Fewer than three numbers violates the precondition and returns `Err`
/// (the Java version throws IndexOutOfBoundsException).
///
/// Time Complexity: O(n log n), dominated by the sort
/// Space Complexity: O(n) for the sorted copy (O(log n) if sorting in place)
pub fn max_product_of_three(nums: &[i32]) -> Result<i128, String> {
    if nums.len() < 3 {
        return Err(format!("need at least three numbers, got {}", nums.len()));
    }
    let mut sorted: Vec<i32> = nums.to_vec();
    sorted.sort();
    let n = sorted.len();
    let three_largest = product(sorted[n - 1], sorted[n - 2], sorted[n - 3]);
    let two_smallest_and_largest = product(sorted[0], sorted[1], sorted[n - 1]);
    Ok(cmp::max(three_largest, two_smallest_and_largest))
}

fn product(a: i32, b: i32, c: i32) -> i128 {
    (a as i128) * (b as i128) * (c as i128)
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
        vec![-10, -10, 5, 2],
        vec![1, 2, 3],
        vec![1, 2, 3, 4],
        vec![-1, -2, -3],      // all negative -- forced to take the least-negative product
        vec![-5, -6, 1, 2, 3], // -5 * -6 * 3
        vec![0, 0, 2, 3],
    ];
    let expected: Vec<i128> = vec![500, 6, 24, -6, 90, 0];

    let mut test_number: u32 = 0;
    for i in 0..inputs.len() {
        test_number += 1;
        let result: i128 = max_product_of_three(&inputs[i]).unwrap();
        t.check(
            test_number,
            result == expected[i],
            &format!("nums={:?} | Expected: {}, Got: {}", inputs[i], expected[i], result),
        );
    }

    // Extra checks (not in the Python suite): product larger than a long, and the precondition.
    test_number += 1;
    let huge: i128 = max_product_of_three(&[i32::MAX, i32::MAX, i32::MAX]).unwrap();
    let huge_expected: i128 = (i32::MAX as i128) * (i32::MAX as i128) * (i32::MAX as i128);
    t.check(
        test_number,
        huge == huge_expected && huge > (i64::MAX as i128),
        &format!("products beyond the range of a long are computed exactly | Got: {}", huge),
    );

    test_number += 1;
    let original: Vec<i32> = vec![3, -1, 2, -4];
    let _ = max_product_of_three(&original);
    t.check(test_number, original == vec![3, -1, 2, -4], "the input is not reordered");

    test_number += 1;
    match max_product_of_three(&[1, 2]) {
        Ok(_) => t.check(test_number, false, "fewer than three numbers | Expected: Err (index out of bounds)"),
        Err(_) => t.check(test_number, true, "fewer than three numbers raise an error (IndexOutOfBounds)"),
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
