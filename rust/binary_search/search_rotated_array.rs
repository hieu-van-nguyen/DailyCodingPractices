// This problem was asked by Amazon.
//
// An sorted array of integers was rotated an unknown number of times.
//
// Given such an array, find the index of the element in the array in
// faster than linear time. If the element doesn't exist in the array,
// return null.
//
// For example, given the array [13, 18, 25, 2, 8, 10] and the element 8,
// return 4 (the index of 8 in the array).
//
// You can assume all the integers in the array are unique.
//
// (In Rust, "null" is returned as None.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Modified binary search: at each step, at least one half of [lo, mid] / [mid, hi] is guaranteed to be
/// normally sorted (since the array is just one sorted array rotated once). Check which half is sorted via the
/// endpoints, then check whether the target falls within that sorted half's range to decide which side to
/// continue into -- same halving as plain binary search, just with an extra branch to find the sorted half
/// first.
///
/// Returns the index of the target as `Some(index)`, or `None` if it is not present (including
/// for an empty array).
///
/// Time Complexity: O(log n)
/// Space Complexity: O(1)
pub fn search_rotated(nums: &[i32], target: i32) -> Option<usize> {
    let mut lo: i64 = 0;
    let mut hi: i64 = nums.len() as i64 - 1;

    while lo <= hi {
        let mid: i64 = lo + (hi - lo) / 2;
        let mid_value: i32 = nums[mid as usize];
        if mid_value == target {
            return Some(mid as usize);
        }

        let lo_value: i32 = nums[lo as usize];
        let hi_value: i32 = nums[hi as usize];
        if lo_value <= mid_value {
            // left half [lo, mid] is sorted
            if lo_value <= target && target < mid_value {
                hi = mid - 1;
            } else {
                lo = mid + 1;
            }
        } else {
            // right half [mid, hi] is sorted
            if mid_value < target && target <= hi_value {
                lo = mid + 1;
            } else {
                hi = mid - 1;
            }
        }
    }

    None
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
        vec![13, 18, 25, 2, 8, 10],
        vec![13, 18, 25, 2, 8, 10],
        vec![13, 18, 25, 2, 8, 10],
        vec![13, 18, 25, 2, 8, 10], // 99: not present
        vec![1, 2, 3, 4, 5],        // not rotated at all
        vec![1],                    // single element
        vec![],                     // empty array
    ];
    let targets: Vec<i32> = vec![8, 13, 10, 99, 4, 1, 5];
    let expecteds: Vec<Option<usize>> = vec![Some(4), Some(0), Some(5), None, Some(3), Some(0), None];

    for i in 0..inputs.len() {
        let result: Option<usize> = search_rotated(&inputs[i], targets[i]);
        let ok: bool = result == expecteds[i];
        t.check(
            (i + 1) as u32,
            ok,
            &format!(
                "nums={:?}, target={} | Expected: {:?}, Got: {:?}",
                inputs[i], targets[i], expecteds[i], result
            ),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
