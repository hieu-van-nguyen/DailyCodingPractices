// This problem was asked by Amazon.
//
// Given a sorted array, find the smallest positive integer that is not the
// sum of a subset of the array.
//
// For example, for the input [1, 2, 3, 10], you should return 7.
//
// Do this in O(N) time

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// Keep `reach` = the smallest positive integer not yet buildable, i.e. every sum 1..reach-1 can be
/// formed from the elements seen so far. The next element x (sorted, so no later one is smaller) either
/// extends that range or doesn't:
/// - x <= reach: x together with the sums 1..reach-1 reaches every value up to reach - 1 + x, so
///   reach grows by x;
/// - x > reach: nothing at all can form `reach` (every remaining element is larger), so the
///   answer is reach.
///
/// Starting from reach = 1, the final value is the answer. The result is an `i64` (the sum of the
/// elements can exceed the i32 range).
///
/// The array must be sorted ascending and contain no negative numbers (zeros are harmless and ignored);
/// otherwise Err is returned.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn smallest_unreachable_sum(sorted_nums: &[i32]) -> Result<i64, String> {
    let mut previous: i32 = 0;
    for &x in sorted_nums.iter() {
        if x < 0 || x < previous {
            return Err("array must be sorted ascending and non-negative".to_string());
        }
        previous = x;
    }

    let mut reach: i64 = 1;
    for &x in sorted_nums.iter() {
        if (x as i64) > reach {
            break;
        }
        reach += x as i64;
    }
    Ok(reach)
}

/// Independent oracle: build every subset sum, then find the first missing positive integer.
pub fn smallest_unreachable_sum_brute_force(nums: &[i32]) -> i64 {
    let mut sums: HashSet<i64> = HashSet::new();
    sums.insert(0);
    for &x in nums.iter() {
        let mut shifted: Vec<i64> = Vec::new();
        for &s in sums.iter() {
            shifted.push(s + x as i64);
        }
        for s in shifted {
            sums.insert(s);
        }
    }
    let mut candidate: i64 = 1;
    while sums.contains(&candidate) {
        candidate += 1;
    }
    candidate
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z = self.0;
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

    let inputs: Vec<Vec<i32>> = vec![
        vec![1, 2, 3, 10],
        vec![],
        vec![1],
        vec![2], // 1 can't be formed
        vec![1, 1, 1, 1],
        vec![1, 2, 4, 8],
        vec![1, 2, 5, 10, 20, 40],
        vec![1, 3, 6, 10, 11, 15],
        vec![0, 0, 1, 2],
        vec![1, 1, 3, 4],
    ];
    let expecteds: Vec<i64> = vec![7, 1, 2, 1, 5, 16, 4, 2, 4, 10];

    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let result: Result<i64, String> = smallest_unreachable_sum(&inputs[i]);
        let ok = result == Ok(expecteds[i]);
        t.check(
            number,
            ok,
            &format!("nums={:?} | Expected: {}, Got: {:?}", inputs[i], expecteds[i], result),
        );
    }

    number += 1;
    let mut rng = Rng::new(44);
    let mut bad = 0;
    for _round in 0..500 {
        let len = rng.next_int(10);
        let mut nums: Vec<i32> = Vec::new();
        for _ in 0..len {
            nums.push(rng.next_int(13) as i32);
        }
        nums.sort();
        let fast = smallest_unreachable_sum(&nums);
        if fast != Ok(smallest_unreachable_sum_brute_force(&nums)) {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("500 seeded random sorted arrays match the subset-sum oracle | Bad: {}", bad),
    );

    let bad_inputs: Vec<Vec<i32>> = vec![vec![3, 1, 2], vec![-1, 2]];
    for bad_input in bad_inputs.iter() {
        number += 1;
        match smallest_unreachable_sum(bad_input) {
            Ok(_) => {
                t.check(
                    number,
                    false,
                    &format!("{:?} | Expected: error (IllegalArgumentException)", bad_input),
                );
            }
            Err(_) => {
                t.check(
                    number,
                    true,
                    &format!("invalid input {:?} returns an error (IllegalArgumentException)", bad_input),
                );
            }
        }
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
