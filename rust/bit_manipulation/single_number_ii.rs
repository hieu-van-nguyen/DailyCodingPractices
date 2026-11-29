// This problem was asked by Google.
//
// Given an array of integers where every integer occurs three times except
// for one integer, which only occurs once, find and return the
// non-duplicated integer.
//
// For example, given [6, 1, 3, 3, 3, 6, 6], return 1. Given
// [13, 19, 13, 13], return 19.
//
// Do this in O(N) time and O(1) space.
//
// Note: the Python implementation assumes non-negative integers, because Python integers are
// arbitrary-precision and the bitwise trick below relies on a fixed-width two's-complement representation. The
// Rust port uses 32-bit i32, which is exactly that fixed-width representation, so it also handles negative
// numbers.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// Finds the integer that occurs once when every other integer occurs three times.
///
/// Tracks, per bit position, how many numbers seen so far have that bit set -- but only modulo 3, using two
/// accumulators instead of 32 separate counters. `ones` holds bits that have appeared exactly once
/// (mod 3) since being last cleared; `twos` holds bits that have appeared exactly twice (mod 3). A bit
/// cycles ones -> twos -> cleared as it's seen a 1st, 2nd, and 3rd time, so any bit still set in
/// `ones` after processing every number belongs to the singleton.
///
/// Supported range: any `i32`, negative values included. An empty slice returns 0 (as in the Python
/// version); input that does not follow the three-times rule gives an unspecified result.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn single_number(nums: &[i32]) -> i32 {
    let mut ones: i32 = 0;
    let mut twos: i32 = 0;

    for &num in nums.iter() {
        ones = (ones ^ num) & !twos;
        twos = (twos ^ num) & !ones;
    }

    ones
}

// --- Test Suite ---

struct Tester {
    failures: u32,
}

impl Tester {
    fn check(&mut self, number: u32, ok: bool, description: &str) {
        println!(
            "Test {}: {} | {}",
            number,
            if ok { "PASS" } else { "FAIL" },
            description
        );
        if !ok {
            self.failures += 1;
        }
    }
}

/// Small seeded generator (splitmix64) used in place of java.util.Random.
struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_i32(&mut self) -> i32 {
        (self.next_u64() >> 32) as u32 as i32
    }

    /// Uniform-ish value in [0, bound).
    fn next_int(&mut self, bound: u32) -> u32 {
        (self.next_u64() % (bound as u64)) as u32
    }

    /// Fisher-Yates shuffle.
    fn shuffle(&mut self, v: &mut Vec<i32>) {
        let mut i: usize = v.len();
        while i > 1 {
            let j: usize = self.next_int(i as u32) as usize;
            v.swap(i - 1, j);
            i -= 1;
        }
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let inputs: Vec<Vec<i32>> = vec![
        vec![6, 1, 3, 3, 3, 6, 6],
        vec![13, 19, 13, 13],
        vec![0, 0, 0, 5],
        vec![42],
        vec![2, 2, 2, 7, 7, 7, 9],
    ];
    let expected: Vec<i32> = vec![1, 19, 5, 42, 9];

    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let result: i32 = single_number(&inputs[i]);
        t.check(
            number,
            result == expected[i],
            &format!(
                "Input: {:?} | Expected: {}, Got: {}",
                inputs[i], expected[i], result
            ),
        );
    }

    number += 1;
    let empty: Vec<i32> = Vec::new();
    t.check(
        number,
        single_number(&[-7, -7, 4, -7]) == 4
            && single_number(&[-3, 5, 5, 5, -3, -3, -2]) == -2
            && single_number(&[i32::MIN, 9, 9, 9]) == i32::MIN
            && single_number(&[i32::MAX, i32::MAX, -1, i32::MAX]) == -1
            && single_number(&empty) == 0,
        "negative numbers, i32::MIN and the empty array (an extension of the non-negative Python version)",
    );

    number += 1;
    let mut rng: Rng = Rng::new(33);
    let mut bad: u32 = 0;
    for round in 0..2000 {
        let mut list: Vec<i32> = Vec::new();
        let mut counts: HashMap<i32, i32> = HashMap::new();
        let single: i32 = rng.next_i32();
        list.push(single);
        counts.insert(single, 1);
        let groups: u32 = rng.next_int(8);
        for g in 0..groups {
            let v: i32 = if rng.next_int(4) == 0 {
                (rng.next_int(7) as i32) - 3
            } else {
                rng.next_i32()
            };
            if counts.contains_key(&v) {
                continue;
            }
            counts.insert(v, 3);
            list.push(v);
            list.push(v);
            list.push(v);
        }
        rng.shuffle(&mut list);
        let mut oracle: i32 = 0;
        for (&k, &c) in counts.iter() {
            if c == 1 {
                oracle = k;
            }
        }
        if single_number(&list) != oracle {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!(
            "2000 seeded random shuffled arrays match a frequency-map oracle | Mismatches: {}",
            bad
        ),
    );

    number += 1;
    let mut big: Vec<i32> = vec![0i32; 3 * 50000 + 1];
    for i in 0..50000usize {
        big[3 * i] = i as i32;
        big[3 * i + 1] = i as i32;
        big[3 * i + 2] = i as i32;
    }
    let last: usize = big.len() - 1;
    big[last] = 123456789;
    t.check(
        number,
        single_number(&big) == 123456789,
        "150001 elements in one linear pass finds the single number",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
