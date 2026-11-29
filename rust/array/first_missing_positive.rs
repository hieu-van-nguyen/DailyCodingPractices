// This problem was asked by Stripe.
//
// Given an array of integers, find the first missing positive integer in
// linear time and constant space. In other words, find the lowest positive
// integer that does not exist in the array. The array can contain duplicates
// and negative numbers as well.
//
// For example, the input [3, 4, -1, 1] should give 2. The input [1, 2, 0]
// should give 3.
//
// You can modify the input array in-place.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Returns the lowest positive integer that does not occur in the array. The array is rearranged in place.
///
/// Cyclic-sort / index-placement approach: place each value v (1 <= v <= n) at index v - 1 by
/// swapping in place, then scan for the first index whose value doesn't match index + 1. Uses no auxiliary
/// set/map, so it holds to true O(1) extra space.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1) (in-place, no extra set/map)
pub fn first_missing_positive(nums: &mut [i32]) -> i32 {
    let n: usize = nums.len();

    let mut i: usize = 0;
    while i < n {
        let v: i32 = nums[i];
        if v >= 1 && (v as usize) <= n && nums[(v - 1) as usize] != v {
            let target: usize = (v - 1) as usize;
            nums[i] = nums[target];
            nums[target] = v;
        } else {
            i += 1;
        }
    }

    for i in 0..n {
        if nums[i] != (i + 1) as i32 {
            return (i + 1) as i32;
        }
    }

    (n + 1) as i32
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
        vec![3, 4, -1, 1],
        vec![1, 2, 0],
        vec![1, 2, 3],
        vec![],
        vec![-1, -2, -3],
        vec![1, 1, 2, 2], // duplicates
        vec![2, 2, 2, 2], // duplicates, missing 1
        vec![7, 8, 9, 11, 12],
    ];
    let expected: Vec<i32> = vec![2, 3, 4, 1, 1, 3, 1, 1];

    for i in 0..inputs.len() {
        let mut input_copy: Vec<i32> = inputs[i].clone();
        let result: i32 = first_missing_positive(&mut input_copy);
        t.check(
            (i + 1) as u32,
            result == expected[i],
            &format!("Input: {:?} | Expected: {}, Got: {}", inputs[i], expected[i], result),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
