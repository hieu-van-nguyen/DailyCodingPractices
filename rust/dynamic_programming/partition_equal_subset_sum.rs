// This problem was asked by Facebook.
//
// Given a multiset of integers, return whether it can be partitioned into
// two subsets whose sums are the same.
//
// For example, given the multiset {15, 5, 20, 10, 35, 15, 10}, it would
// return true, since we can split it up into {15, 5, 10, 15, 10} and
// {20, 35}, which both add up to 55.
//
// Given the multiset {15, 5, 20, 10, 35}, it would return false, since we
// can't split it up into two subsets that add up to the same sum.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// An odd total can never be split into two equal halves, so bail out
/// immediately. Otherwise this reduces to subset-sum: can some subset
/// of nums add up to exactly total / 2? (The complement subset then
/// automatically sums to the other half.) `reachable` tracks every sum
/// achievable using the elements processed so far; each number is applied to a
/// snapshot of the set, which keeps it from being counted more than once per
/// pass (0/1 knapsack style). Sums are held in i64.
///
/// Time Complexity: O(n * total_sum)
/// Space Complexity: O(total_sum)
pub fn can_partition(nums: &[i32]) -> bool {
    let mut total: i64 = 0;
    for &num in nums.iter() {
        total += num as i64;
    }
    if total % 2 != 0 {
        return false;
    }

    let target: i64 = total / 2;
    let mut reachable: HashSet<i64> = HashSet::new();
    reachable.insert(0);
    for &num in nums.iter() {
        let snapshot: Vec<i64> = reachable.iter().cloned().collect();
        for &existing in snapshot.iter() {
            let new_sum: i64 = existing + num as i64;
            if new_sum == target {
                return true;
            }
            if new_sum < target {
                reachable.insert(new_sum);
            }
        }
    }

    reachable.contains(&target)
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
        vec![15, 5, 20, 10, 35, 15, 10],
        vec![15, 5, 20, 10, 35], // odd total (85) -- can't split evenly
        vec![1, 1],
        vec![1],
        vec![],                  // two empty subsets, both sum to 0
        vec![1, 5, 11, 5],       // {11} and {5, 5, 1}, both sum to 11
        vec![1, 2, 3, 5],        // total=11, odd -- can't split evenly
    ];
    let expected: Vec<bool> = vec![true, false, true, false, true, true, false];

    for i in 0..inputs.len() {
        let result: bool = can_partition(&inputs[i]);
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
