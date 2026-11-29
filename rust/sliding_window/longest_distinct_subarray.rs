// This problem was asked by Google.
//
// Given an array of elements, return the length of the longest subarray
// where all its elements are distinct.
//
// For example, given the array [5, 1, 3, 5, 2, 3, 4, 1], return 5 as the
// longest subarray of distinct elements is [5, 2, 3, 4, 1]

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::collections::HashSet;
use std::hash::Hash;

/// Sliding window [left, right] that always holds distinct elements. `last_seen` maps each value to the
/// index where it most recently appeared. When nums[right] was seen at an index inside the current window,
/// jump `left` just past that earlier occurrence; the window is distinct again without ever moving
/// `left` backwards. Works for any element type with Eq + Hash.
///
/// Time Complexity: O(n)
/// Space Complexity: O(k), k = distinct values
pub fn longest_distinct_subarray<T: Clone + Eq + Hash>(nums: &[T]) -> usize {
    let mut last_seen: HashMap<T, usize> = HashMap::new();
    let mut left: usize = 0;
    let mut best: usize = 0;
    for right in 0..nums.len() {
        let value: T = nums[right].clone();
        let previous: Option<usize> = last_seen.get(&value).cloned();
        if let Some(p) = previous {
            if p >= left {
                left = p + 1;
            }
        }
        last_seen.insert(value, right);
        let width = right - left + 1;
        if width > best {
            best = width;
        }
    }
    best
}

/// Convenience overload for i32 arrays.
pub fn longest_distinct_subarray_ints(nums: &[i32]) -> usize {
    longest_distinct_subarray(nums)
}

/// Independent oracle: try every start and extend while elements stay distinct.
pub fn longest_distinct_subarray_brute_force<T: Clone + Eq + Hash>(nums: &[T]) -> usize {
    let mut best: usize = 0;
    for start in 0..nums.len() {
        let mut seen: HashSet<T> = HashSet::new();
        for i in start..nums.len() {
            if !seen.insert(nums[i].clone()) {
                break;
            }
        }
        if seen.len() > best {
            best = seen.len();
        }
    }
    best
}

// --- Test Suite ---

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

    fn next_int(&mut self, bound: u64) -> u64 {
        self.next_u64() % bound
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
        vec![5, 1, 3, 5, 2, 3, 4, 1],
        vec![],
        vec![7],
        vec![1, 1, 1, 1],
        vec![1, 2, 3, 4],          // already all distinct
        vec![1, 2, 1, 3, 4, 2, 3], // [1, 3, 4, 2]
        vec![2, 1, 2, 1, 2],
        vec![1, 2, 3, 1, 2, 3],
    ];
    let string_input: Vec<String> = vec![
        "a".to_string(),
        "b".to_string(),
        "a".to_string(),
        "c".to_string(),
    ]; // not limited to numbers
    let expecteds: Vec<usize> = vec![5, 0, 1, 1, 4, 4, 2, 3, 3];

    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let result = longest_distinct_subarray(&inputs[i]);
        t.check(
            number,
            result == expecteds[i],
            &format!("nums={:?} | Expected: {}, Got: {}", inputs[i], expecteds[i], result),
        );
    }
    number += 1;
    let string_result = longest_distinct_subarray(&string_input);
    t.check(
        number,
        string_result == expecteds[8],
        &format!(
            "nums={:?} | Expected: {}, Got: {}",
            string_input, expecteds[8], string_result
        ),
    );

    number += 1;
    let mut rng = Rng::new(9);
    let mut bad: Vec<Vec<i32>> = Vec::new();
    for _round in 0..500 {
        let mut nums: Vec<i32> = Vec::new();
        let length = rng.next_int(15);
        for _i in 0..length {
            nums.push(rng.next_int(6) as i32);
        }
        if longest_distinct_subarray(&nums) != longest_distinct_subarray_brute_force(&nums) {
            bad.push(nums);
        }
    }
    let shown = if bad.len() < 2 { bad.len() } else { 2 };
    t.check(
        number,
        bad.is_empty(),
        &format!("500 seeded random arrays match the oracle | Bad: {:?}", &bad[0..shown]),
    );

    number += 1;
    let empty: Vec<i32> = Vec::new();
    t.check(
        number,
        longest_distinct_subarray_ints(&[5, 1, 3, 5, 2, 3, 4, 1]) == 5 && longest_distinct_subarray_ints(&empty) == 0,
        "the i32 slice overload agrees with the list version",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
