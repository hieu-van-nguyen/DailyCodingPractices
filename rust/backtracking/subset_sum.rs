// This problem was asked by Google.
//
// Given a list of integers S and a target number k, write a function that
// returns a subset of S that adds up to k. If such a subset cannot be
// made, then return None (null in the original prompt).
//
// Integers can appear more than once in the list. You may assume all
// numbers in the list are positive.
//
// For example, given S = [12, 1, 61, 5, 9, 2] and k = 24, return
// [12, 9, 2, 1] since it sums up to 24.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Backtracking over "include this element or don't" for each index in turn, pruning as soon as the running
/// remainder goes negative (valid since every number is positive, so remaining choices can only add more).
/// Returns the first valid subset found (in input order); any correct subset is acceptable per the problem
/// statement. Returns `None` when no subset adds up to k. The empty list is returned when k is 0.
///
/// Time Complexity: O(2^n) worst case, pruned in practice by the remaining-sum check
/// Space Complexity: O(n) recursion stack / current subset
pub fn subset_sum(nums: &[i32], k: i32) -> Option<Vec<i32>> {
    let mut result: Vec<i32> = Vec::new();
    if backtrack(nums, 0, k as i64, &mut result) {
        return Some(result);
    }
    None
}

fn backtrack(nums: &[i32], index: usize, remaining: i64, result: &mut Vec<i32>) -> bool {
    if remaining == 0 {
        return true;
    }
    if remaining < 0 || index == nums.len() {
        return false;
    }

    result.push(nums[index]);
    if backtrack(nums, index + 1, remaining - nums[index] as i64, result) {
        return true;
    }
    result.pop();

    backtrack(nums, index + 1, remaining, result)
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

fn is_valid_subset(nums: &[i32], k: i32, result: &Option<Vec<i32>>) -> bool {
    let result: &Vec<i32> = match result {
        Some(r) => r,
        None => return false,
    };
    let mut sum: i64 = 0;
    for &val in result.iter() {
        sum += val as i64;
    }
    if sum != k as i64 {
        return false;
    }
    let mut remaining: Vec<i32> = nums.to_vec();
    for &val in result.iter() {
        let pos = remaining.iter().position(|&x| x == val);
        match pos {
            Some(p) => {
                remaining.remove(p);
            }
            None => return false,
        }
    }
    true
}

fn main() {
    let mut t = Tester { failures: 0 };

    let inputs: Vec<Vec<i32>> = vec![
        vec![12, 1, 61, 5, 9, 2],
        vec![1, 2, 3],
        vec![5, 5, 5],
        vec![],
        vec![],
        vec![7],
    ];
    let targets: Vec<i32> = vec![24, 100, 10, 0, 5, 7];
    let should_exist: Vec<bool> = vec![true, false, true, true, false, true];
    for i in 0..inputs.len() {
        let result: Option<Vec<i32>> = subset_sum(&inputs[i], targets[i]);
        let ok = if should_exist[i] {
            is_valid_subset(&inputs[i], targets[i], &result)
        } else {
            result.is_none()
        };
        t.check(
            (i + 1) as u32,
            ok,
            &format!("nums={:?}, k={} | Got: {:?}", inputs[i], targets[i], result),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
