// This problem was asked by Facebook.
//
// You are given an array of non-negative integers that represents a
// two-dimensional elevation map where each element is unit-width wall and
// the integer is the height. Suppose it will rain and all spots between two
// walls get filled up.
//
// Compute how many units of water remain trapped on the map in O(N) time
// and O(1) space.
//
// For example, given the input [2, 1, 2], we can hold 1 unit of water in
// the middle.
//
// Given the input [3, 0, 1, 3, 0, 5], we can hold 3 units in the first
// index, 2 in the second, and 3 in the fourth index (we cannot hold 5 since
// it would run off to the left), so we can trap 8 units of water.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Two pointers closing in from both ends, tracking the highest wall seen so far on each side. The water level
/// above any position is bounded by the shorter of (tallest wall to its left, tallest wall to its right), so
/// whichever side currently has the shorter running max is the side we can safely resolve next: that
/// position's trapped water is exactly that running max minus its own height (or zero). This avoids the O(n)
/// extra space that precomputed left-max/right-max arrays would use. The total is accumulated in an i64.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn trap(heights: &[i32]) -> i64 {
    if heights.is_empty() {
        return 0;
    }

    let mut left: usize = 0;
    let mut right: usize = heights.len() - 1;
    let mut left_max: i32 = heights[left];
    let mut right_max: i32 = heights[right];
    let mut trapped: i64 = 0;

    while left < right {
        if left_max <= right_max {
            left += 1;
            left_max = std::cmp::max(left_max, heights[left]);
            trapped += (left_max as i64) - (heights[left] as i64);
        } else {
            right -= 1;
            right_max = std::cmp::max(right_max, heights[right]);
            trapped += (right_max as i64) - (heights[right] as i64);
        }
    }

    trapped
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
        vec![2, 1, 2],
        vec![3, 0, 1, 3, 0, 5],
        vec![],
        vec![5],
        vec![5, 4, 3, 2, 1],                      // strictly decreasing, nothing trapped
        vec![1, 2, 3, 4, 5],                      // strictly increasing, nothing trapped
        vec![0, 1, 0, 2, 1, 0, 1, 3, 2, 1, 2, 1], // classic LeetCode example
    ];
    let expecteds: Vec<i64> = vec![1, 8, 0, 0, 0, 0, 6];

    for i in 0..inputs.len() {
        let result: i64 = trap(&inputs[i]);
        t.check(
            (i + 1) as u32,
            result == expecteds[i],
            &format!(
                "Input: {:?} | Expected: {}, Got: {}",
                inputs[i], expecteds[i], result
            ),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
