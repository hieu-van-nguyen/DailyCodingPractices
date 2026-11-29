// This problem was asked by Facebook.
//
// Given an array of integers in which two elements appear exactly once and
// all other elements appear exactly twice, find the two elements that
// appear only once.
//
// For example, given the array [2, 4, 6, 8, 10, 2, 6, 10], return 4 and 8.
// The order does not matter.
//
// Follow-up: Can you do this in linear time and constant space?

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// Finds the two elements that appear only once (every other element appears exactly twice).
///
/// Linear time, constant space (this is the follow-up solution). XOR of the whole array cancels every pair
/// and leaves a ^ b, where a and b are the two singles; a != b so that value is non-zero. Any set bit of
/// a ^ b is a bit where a and b differ, so use the lowest set bit to split the numbers into two groups: those
/// with the bit set and those without. a and b land in different groups, and every duplicate pair stays
/// together in one group, so XOR-ing each group separately cancels the pairs and leaves exactly one single per
/// group.
///
/// Returns the two numbers as a 2-element Vec sorted ascending (the order is arbitrary in the prompt;
/// sorting makes the result deterministic). Works for any `i32` values, negatives included. If the input
/// does not follow the rule the result is unspecified.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn find_two_singles(nums: &[i32]) -> Vec<i32> {
    let mut xor_all: i32 = 0;
    for &num in nums.iter() {
        xor_all ^= num;
    }

    // wrapping_neg: -i32::MIN overflows in debug builds, and Java's -x wraps.
    let lowest_bit: i32 = xor_all & xor_all.wrapping_neg();

    let mut a: i32 = 0;
    let mut b: i32 = 0;
    for &num in nums.iter() {
        if (num & lowest_bit) != 0 {
            a ^= num;
        } else {
            b ^= num;
        }
    }
    vec![std::cmp::min(a, b), std::cmp::max(a, b)]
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

    fn next_i32(&mut self) -> i32 {
        ((self.next_u64() >> 32) as u32) as i32
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let inputs: Vec<Vec<i32>> = vec![
        vec![2, 4, 6, 8, 10, 2, 6, 10],
        vec![1, 2],
        vec![0, 1],                // one single is 0
        vec![5, 5, 3, 9, 3, 7],
        vec![-1, 2, -1, 3],        // negative duplicates
        vec![-4, 6, 6, 8],         // negative single
        vec![1, 1, 2, 2, 3, 4, 3, 5],
    ];
    let expected: Vec<Vec<i32>> = vec![
        vec![4, 8],
        vec![1, 2],
        vec![0, 1],
        vec![7, 9],
        vec![2, 3],
        vec![-4, 8],
        vec![4, 5],
    ];

    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let result: Vec<i32> = find_two_singles(&inputs[i]);
        t.check(
            number,
            result == expected[i],
            &format!(
                "nums={:?} | Expected: {:?}, Got: {:?}",
                inputs[i], expected[i], result
            ),
        );
    }

    number += 1;
    let r1: Vec<i32> = find_two_singles(&[i32::MIN, 7, 7, i32::MAX]);
    let r2: Vec<i32> = find_two_singles(&[-5, i32::MIN, -5, 3]);
    t.check(
        number,
        r1 == vec![i32::MIN, i32::MAX] && r2 == vec![i32::MIN, 3],
        "i32::MIN and MAX as singles (lowest set bit may be the sign bit)",
    );

    number += 1;
    let mut rng = Rng(34);
    let mut bad: u32 = 0;
    for _round in 0..2000 {
        let mut used: HashSet<i32> = HashSet::new();
        let mut list: Vec<i32> = Vec::new();
        let mut singles: Vec<i32> = Vec::new();
        while singles.len() < 2 {
            let v: i32 = if rng.next_int(3) == 0 {
                (rng.next_int(21) as i32) - 10
            } else {
                rng.next_i32()
            };
            if used.insert(v) {
                singles.push(v);
                list.push(v);
            }
        }
        let pairs: usize = rng.next_int(10);
        for _p in 0..pairs {
            let v: i32 = if rng.next_int(3) == 0 {
                (rng.next_int(21) as i32) - 10
            } else {
                rng.next_i32()
            };
            if used.insert(v) {
                list.push(v);
                list.push(v);
            }
        }
        // Fisher-Yates shuffle.
        let mut i: usize = list.len();
        while i > 1 {
            let j: usize = rng.next_int(i);
            list.swap(i - 1, j);
            i -= 1;
        }
        singles.sort();
        if find_two_singles(&list) != singles {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!(
            "2000 seeded random shuffled arrays match the planted singles | Mismatches: {}",
            bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
