// This problem was asked by Amazon.
//
// Given an array of numbers, find the maximum sum of any contiguous
// subarray of the array.
//
// For example, given the array [34, -50, 42, 14, -5, 86], the maximum sum
// would be 137, since we would take elements 42, 14, -5, and 86.
//
// Given the array [-5, -1, -8, -9], the maximum sum would be 0, since we
// would not take any elements.
//
// Do this in O(N) time.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::max;

/// Kadane's algorithm, with the empty subarray (sum 0) always available as a fallback per this problem's
/// variant: at each position, either extend the best running subarray ending at the previous position, or --
/// if that running sum has gone negative -- abandon it and start fresh from 0 rather than from the current
/// element, since even a single-element subarray isn't required to be taken. Sums are accumulated in an i64
/// (exact for fewer than about 2^32 elements).
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn max_subarray_sum(nums: &[i32]) -> i64 {
    let mut best: i64 = 0;
    let mut current: i64 = 0;
    for &num in nums.iter() {
        current = max(0i64, current + (num as i64));
        best = max(best, current);
    }
    best
}

/// Independent oracle: try every contiguous subarray (including the empty one).
pub fn brute_force(nums: &[i32]) -> i64 {
    let mut best: i64 = 0;
    for i in 0..nums.len() {
        let mut sum: i64 = 0;
        for j in i..nums.len() {
            sum += nums[j] as i64;
            best = max(best, sum);
        }
    }
    best
}

// --- Test Suite ---

/// java.util.Random (48-bit LCG) so the seeded tests see the same stream as the Java.
struct JavaRandom {
    seed: u64,
}

impl JavaRandom {
    fn new(seed: i64) -> JavaRandom {
        JavaRandom { seed: ((seed as u64) ^ 0x5DEECE66D) & ((1u64 << 48) - 1) }
    }

    fn next(&mut self, bits: u32) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66D).wrapping_add(0xB) & ((1u64 << 48) - 1);
        (self.seed >> (48 - bits)) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        if bound & (-bound) == bound {
            return (((bound as i64) * (self.next(31) as i64)) >> 31) as i32;
        }
        loop {
            let bits = self.next(31);
            let val = bits % bound;
            if bits.wrapping_sub(val).wrapping_add(bound - 1) >= 0 {
                return val;
            }
        }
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

    let inputs: Vec<Vec<i32>> = vec![
        vec![34, -50, 42, 14, -5, 86],
        vec![-5, -1, -8, -9],
        vec![],
        vec![5],
        vec![-5],
        vec![1, 2, 3, 4],
    ];
    let expecteds: Vec<i64> = vec![137, 0, 0, 5, 0, 10];

    for i in 0..inputs.len() {
        let result = max_subarray_sum(&inputs[i]);
        t.check(
            (i + 1) as u32,
            result == expecteds[i],
            &format!("Input: {:?} | Expected: {}, Got: {}", inputs[i], expecteds[i], result),
        );
    }

    let mut rng = JavaRandom::new(7);
    let mut bad: u32 = 0;
    for _round in 0..2000 {
        let len = rng.next_int(12) as usize;
        let mut nums: Vec<i32> = Vec::new();
        for _i in 0..len {
            nums.push(rng.next_int(41) - 20);
        }
        if max_subarray_sum(&nums) != brute_force(&nums) {
            bad += 1;
        }
    }
    t.check(
        7,
        bad == 0,
        &format!("2000 seeded random arrays match the O(n^2) subarray enumeration | Mismatches: {}", bad),
    );

    let huge: Vec<i32> = vec![i32::MAX; 100_000];
    t.check(
        8,
        max_subarray_sum(&huge) == 100_000i64 * (i32::MAX as i64),
        &format!("sums far beyond the int range are accumulated in an i64 | Got: {}", max_subarray_sum(&huge)),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
