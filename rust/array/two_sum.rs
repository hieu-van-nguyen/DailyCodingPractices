// This problem was recently asked by Google.
//
// Given a list of numbers and a number k, return whether any two numbers from the list add up to k.
//
// For example, given [10, 15, 3, 7] and k of 17, return true since 10 + 7 is 17.
//
// Bonus: Can you do this in one pass?
//
// (has_two_sum below is the one-pass version: it checks each number against the set of numbers seen before it.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// Checks whether any two numbers (at different positions) in the slice sum to k.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn has_two_sum(nums: &[i32], k: i32) -> bool {
    let mut seen: HashSet<i64> = HashSet::new();
    for &num in nums.iter() {
        if seen.contains(&(k as i64 - num as i64)) {
            return true;
        }
        seen.insert(num as i64);
    }
    false
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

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

    let lists: Vec<Vec<i32>> = vec![
        vec![10, 15, 3, 7],
        vec![10, 15, 3, 7],
        vec![1, 2, 3, 9],
        vec![4, 4],
        vec![-1, 5, 10],
        vec![],
        vec![5],
    ];
    let targets: Vec<i32> = vec![17, 19, 8, 8, 4, 10, 5];
    let expected: Vec<bool> = vec![true, false, false, true, true, false, false];
    let notes: Vec<&str> = vec![
        "standard case (10 + 7)",
        "no pair exists",
        "no pair exists",
        "duplicate numbers forming the sum",
        "negative numbers",
        "empty list",
        "a single element cannot pair with itself",
    ];
    let mut number: u32 = 0;
    for i in 0..lists.len() {
        number += 1;
        let result = has_two_sum(&lists[i], targets[i]);
        t.check(
            number,
            result == expected[i],
            &format!("{} | Expected: {}, Got: {}", notes[i], expected[i], result),
        );
    }

    number += 1;
    t.check(
        number,
        !has_two_sum(&[i32::MAX, i32::MAX], -2)
            && !has_two_sum(&[i32::MAX, 1], i32::MIN)
            && !has_two_sum(&[i32::MAX, i32::MAX], i32::MAX),
        "sums that would overflow an int are compared as longs, so no false positives",
    );

    number += 1;
    let mut rng = Rng(560);
    let mut bad: u32 = 0;
    for _round in 0..3000 {
        let len: usize = rng.next_int(10);
        let mut nums: Vec<i32> = vec![0; len];
        for i in 0..len {
            nums[i] = rng.next_int(21) as i32 - 10;
        }
        let k: i32 = rng.next_int(31) as i32 - 15;
        let mut oracle = false;
        let mut i = 0;
        while i < nums.len() && !oracle {
            for j in (i + 1)..nums.len() {
                if nums[i] + nums[j] == k {
                    oracle = true;
                    break;
                }
            }
            i += 1;
        }
        if has_two_sum(&nums, k) != oracle {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("3000 seeded random arrays match the O(n^2) pair check | Mismatches: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
