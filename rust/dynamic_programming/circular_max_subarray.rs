// This problem was asked by Facebook.
//
// Given a circular array, compute its maximum subarray sum in O(n) time. A
// subarray can be empty, and in this case the sum is 0.
//
// For example, given [8, -1, 3, 4], return 15 as we choose the numbers 3,
// 4, and 8 where the 8 is obtained from wrapping around.
//
// Given [-4, 5, 1, 0], return 6 as we choose the numbers 5 and 1

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::{max, min};

/// A best circular subarray is either an ordinary one, or one that wraps around the ends; the elements it
/// leaves out form an ordinary contiguous block in the middle. Maximising the wrapped sum is therefore
/// total - (minimum ordinary subarray sum). So run Kadane twice, once for the maximum and once for the
/// minimum, with empty subarrays allowed (each starts from 0), and take max(max_sum, total - min_sum).
///
/// Empty is allowed, so the answer is never negative: with all-negative input the minimum block is the
/// whole array and the wrapped candidate is 0, matching the empty subarray. A subarray never uses an element
/// twice, since it excludes the (possibly empty) middle block.
///
/// Sums are computed in i64, so i32 inputs of any realistic length cannot overflow.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn max_circular_subarray_sum(nums: &[i32]) -> i64 {
    let mut total: i64 = 0;
    let mut max_ending: i64 = 0;
    let mut min_ending: i64 = 0;
    let mut max_sum: i64 = 0;
    let mut min_sum: i64 = 0;
    for &x in nums.iter() {
        let x: i64 = x as i64;
        total += x;
        max_ending = max(0, max_ending + x);
        min_ending = min(0, min_ending + x);
        max_sum = max(max_sum, max_ending);
        min_sum = min(min_sum, min_ending);
    }
    max(max_sum, total - min_sum)
}

/// Independent oracle: every start and every length 0..n, wrapping with modulo.
pub fn max_circular_subarray_sum_brute_force(nums: &[i32]) -> i64 {
    let n: usize = nums.len();
    let mut best: i64 = 0;
    for start in 0..n {
        let mut running: i64 = 0;
        for length in 0..n {
            running += nums[(start + length) % n] as i64;
            best = max(best, running);
        }
    }
    best
}

// --- Test Suite ---

struct Rng {
    state: u64,
}

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng { state: seed }
    }

    fn next_u64(&mut self) -> u64 {
        self.state = self.state.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.state;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        ((self.next_u64() >> 11) % (bound as u64)) as usize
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
        vec![8, -1, 3, 4],
        vec![-4, 5, 1, 0],
        vec![-3, -1, -2], // empty subarray beats any negative one
        vec![],
        vec![5],
        vec![-5],
        vec![1, 2, 3],    // the whole circle
        vec![5, -3, 5],   // wraps: 5 + 5
        vec![3, -2, 2, -3],
        vec![-2, 4, -5, 4, -5, 9, 4], // 9 + 4 + (wrap) 4 + ... hand-checked below
    ];
    let expecteds: Vec<i64> = vec![15, 6, 0, 0, 5, 0, 6, 10, 3, 15];

    let mut test_number: u32 = 0;
    for i in 0..inputs.len() {
        test_number += 1;
        let result: i64 = max_circular_subarray_sum(&inputs[i]);
        t.check(
            test_number,
            result == expecteds[i],
            &format!("nums={:?} | Expected: {}, Got: {}", inputs[i], expecteds[i], result),
        );
    }

    test_number += 1;
    let mut rng = Rng::new(15);
    let mut bad: u32 = 0;
    for _round in 0..600 {
        let len: usize = rng.next_int(11);
        let mut nums: Vec<i32> = Vec::new();
        for _i in 0..len {
            nums.push(rng.next_int(13) as i32 - 6);
        }
        if max_circular_subarray_sum(&nums) != max_circular_subarray_sum_brute_force(&nums) {
            bad += 1;
        }
    }
    t.check(
        test_number,
        bad == 0,
        &format!("600 seeded random arrays match the circular brute force | Bad: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
