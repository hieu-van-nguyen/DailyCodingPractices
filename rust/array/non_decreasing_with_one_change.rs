// This problem was asked by Facebook.
//
// Given an array of integers, write a function to determine whether the
// array could become non-decreasing by modifying at most 1 element.
//
// For example, given the array [10, 5, 7], you should return true, since
// we can modify the 10 into a 1 to make the array non-decreasing.
//
// Given the array [10, 5, 1], you should return false, since we can't
// modify any one element to get a non-decreasing array.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;

/// Scan for violations (nums[i] > nums[i + 1]). More than one violation means a single edit can't fix it. On the
/// one violation found, check whether it can be repaired by effectively lowering nums[i] (always possible, since
/// we can set it to anything, e.g. down to nums[i - 1]) or by effectively raising nums[i + 1] -- that only works if
/// nums[i - 1] <= nums[i + 1] (otherwise nums[i - 1] would still exceed the raised nums[i + 1]). If neither
/// repair direction is blocked by the array's edges, one change suffices.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn can_be_non_decreasing(nums: &[i32]) -> bool {
    let mut violation_index: Option<usize> = None;

    let n = nums.len();
    let mut i: usize = 0;
    while i + 1 < n {
        if nums[i] > nums[i + 1] {
            if violation_index.is_some() {
                return false;
            }
            violation_index = Some(i);
        }
        i += 1;
    }

    let v = match violation_index {
        None => return true,
        Some(v) => v,
    };

    let can_lower_left = v == 0 || nums[v - 1] <= nums[v + 1];
    let can_raise_right = v + 2 >= n || nums[v] <= nums[v + 2];

    can_lower_left || can_raise_right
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
        vec![10, 5, 7],
        vec![10, 5, 1],
        vec![1, 2, 3], // already non-decreasing
        vec![],
        vec![1],
        vec![4, 2, 3],    // lower the 4 down to <=2
        vec![3, 4, 2, 3], // neither lowering the 4 nor raising the 2 repairs both neighbors
        vec![5, 7, 1, 8], // raise the 1 up to between 7 and 8
    ];
    let expected: Vec<bool> = vec![true, false, true, true, true, true, false, true];

    for i in 0..inputs.len() {
        let result = can_be_non_decreasing(&inputs[i]);
        t.check(
            (i + 1) as u32,
            result == expected[i],
            &format!("nums={:?} | Expected: {}, Got: {}", inputs[i], expected[i], result),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
