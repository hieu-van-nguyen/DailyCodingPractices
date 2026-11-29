// This problem was asked by Google.
//
// You are given an array of length n + 1 whose elements belong to the set
// {1, 2, ..., n}. By the pigeonhole principle, there must be a duplicate.
// Find it in linear time and space.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// Returns a duplicated value, or None if no value repeats.
///
/// The prompt allows linear space, so the direct answer is a set: the first element seen twice is a
/// duplicate. (If several values repeat, this returns the one whose second occurrence comes first.)
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn find_duplicate(nums: &[i32]) -> Option<i32> {
    let mut seen: HashSet<i32> = HashSet::new();
    for &num in nums {
        if !seen.insert(num) {
            return Some(num);
        }
    }
    None
}

/// Bonus beyond what the prompt requires: O(1) space, without modifying the array. Because every value is
/// in 1..n and the array has n + 1 slots, treating nums[i] as a "next pointer" from index i gives a
/// functional graph that must contain a cycle, and the cycle's entry point is a duplicated value (two
/// different indices point into it). Floyd's tortoise-and-hare finds that entry point.
///
/// The array must be non-empty with every value in 1..n (Err is returned for an empty array or an
/// out-of-range value, where Java threw ArrayIndexOutOfBoundsException).
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn find_duplicate_constant_space(nums: &[i32]) -> Result<i32, String> {
    let mut slow: i32 = at(nums, 0)?;
    let mut fast: i32 = slow;
    loop {
        slow = at(nums, slow)?;
        let halfway = at(nums, fast)?;
        fast = at(nums, halfway)?;
        if slow == fast {
            break;
        }
    }

    slow = at(nums, 0)?;
    while slow != fast {
        slow = at(nums, slow)?;
        fast = at(nums, fast)?;
    }
    Ok(slow)
}

/// Bounds-checked nums[index].
fn at(nums: &[i32], index: i32) -> Result<i32, String> {
    if index < 0 || (index as usize) >= nums.len() {
        return Err(String::from("index out of bounds"));
    }
    Ok(nums[index as usize])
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

fn count(nums: &[i32], value: i32) -> i32 {
    let mut c: i32 = 0;
    for &num in nums {
        if num == value {
            c += 1;
        }
    }
    c
}

fn main() {
    let mut t = Tester { failures: 0 };

    let test_cases: Vec<Vec<i32>> = vec![
        vec![1, 3, 4, 2, 2],
        vec![3, 1, 3, 4, 2],
        vec![1, 1],
        vec![2, 2, 2, 2, 2],
        vec![1, 2, 3, 4, 5, 6, 6],
        vec![4, 3, 1, 4, 2],
        vec![1, 4, 4, 2, 4], // a value repeated more than twice
        vec![2, 1, 2],
    ];

    let mut test_number: u32 = 0;
    for nums in test_cases.iter() {
        test_number += 1;
        let snapshot: Vec<i32> = nums.clone();
        let found: Option<i32> = find_duplicate(nums);
        let found_constant: i32 = find_duplicate_constant_space(nums).unwrap();
        let mut ok = count(nums, found_constant) > 1 && *nums == snapshot;
        match found {
            Some(value) => {
                ok = ok && count(nums, value) > 1;
            }
            None => {
                ok = false;
            }
        }
        t.check(
            test_number,
            ok,
            &format!(
                "nums={:?} | set: {:?}, Floyd: {} (each must occur at least twice)",
                nums, found, found_constant
            ),
        );
    }

    test_number += 1;
    let nums: Vec<i32> = vec![5, 3, 1, 4, 2, 3];
    let via_set: Option<i32> = find_duplicate(&nums);
    t.check(
        test_number,
        via_set == Some(3) && find_duplicate_constant_space(&nums) == Ok(3),
        "single duplicate: both methods return 3",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
