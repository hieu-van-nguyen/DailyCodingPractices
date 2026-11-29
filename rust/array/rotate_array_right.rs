// This problem was asked by Amazon.
//
// Given an array and a number k that's smaller than the length of the
// array, rotate the array to the right k elements in-place

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// Reverses `nums[left..right]` (right is exclusive) with pairwise swaps.
fn reverse_range<T>(nums: &mut [T], left: usize, right: usize) {
    let mut l = left;
    let mut r = right;
    while l + 1 < r {
        nums.swap(l, r - 1);
        l += 1;
        r -= 1;
    }
}

/// Three reversals, entirely in place: reverse the whole array, then reverse the first k elements and the
/// remaining n - k. For [1, 2, 3, 4, 5] and k = 2: [5, 4, 3, 2, 1] -> [4, 5, 3, 2, 1] -> [4, 5, 1, 2, 3].
///
/// The slice is modified in place. Though the prompt promises k < n, k is reduced modulo n (floor modulo,
/// so a negative k rotates left); an empty array is left unchanged.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn rotate_right(nums: &mut [i32], k: i32) {
    let n = nums.len();
    if n == 0 {
        return;
    }
    let shift = (k as i64).rem_euclid(n as i64) as usize;

    reverse_range(nums, 0, n);
    reverse_range(nums, 0, shift);
    reverse_range(nums, shift, n);
}

/// Same three-reversal rotation for a generic mutable list (the Python version accepts any list, e.g. of
/// strings). The slice is modified in place.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn rotate_right_list<T>(nums: &mut [T], k: i32) {
    let n = nums.len();
    if n == 0 {
        return;
    }
    let shift = (k as i64).rem_euclid(n as i64) as usize;

    reverse_range(nums, 0, n);
    reverse_range(nums, 0, shift);
    reverse_range(nums, shift, n);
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
        vec![1, 2, 3, 4, 5],
        vec![1, 2, 3, 4, 5, 6],
        vec![1, 2, 3, 4, 5],
        vec![1, 2, 3, 4, 5],
        vec![1, 2, 3, 4, 5], // a full turn
        vec![1, 2, 3, 4, 5], // wraps past the length
        vec![1, 2, 3, 4, 5], // negative rotates left
        vec![1],
        vec![],
    ];
    let ks: Vec<i32> = vec![2, 1, 0, 4, 5, 7, -1, 3, 2];
    let expecteds: Vec<Vec<i32>> = vec![
        vec![4, 5, 1, 2, 3],
        vec![6, 1, 2, 3, 4, 5],
        vec![1, 2, 3, 4, 5],
        vec![2, 3, 4, 5, 1],
        vec![1, 2, 3, 4, 5],
        vec![4, 5, 1, 2, 3],
        vec![2, 3, 4, 5, 1],
        vec![1],
        vec![],
    ];

    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let mut nums: Vec<i32> = inputs[i].clone();
        rotate_right(&mut nums, ks[i]);
        // Rotation happens in place on the same buffer (the &mut borrow guarantees it).
        let ok = nums == expecteds[i];
        t.check(
            number,
            ok,
            &format!("k={}, expected {:?} in place | Got: {:?}", ks[i], expecteds[i], nums),
        );
    }

    // The Python test rotates a list of strings; the generic overload covers the same case.
    number += 1;
    let mut letters: Vec<String> = vec!["a".to_string(), "b".to_string(), "c".to_string()];
    rotate_right_list(&mut letters[..], 1);
    let expected_letters: Vec<String> = vec!["c".to_string(), "a".to_string(), "b".to_string()];
    t.check(
        number,
        letters == expected_letters,
        &format!("k=1, expected [c, a, b] in place (list of strings) | Got: {:?}", letters),
    );

    number += 1;
    let mut rng = Rng::new(23);
    let mut bad = 0;
    for _round in 0..300 {
        let n = 1 + rng.next_int(10);
        let mut nums: Vec<i32> = Vec::new();
        for _ in 0..n {
            nums.push(rng.next_int(10) as i32);
        }
        let k = rng.next_int(n);
        // slicing oracle: nums[n-k:] + nums[:n-k]
        let mut expected: Vec<i32> = nums[n - k..].to_vec();
        expected.extend_from_slice(&nums[..n - k]);
        let mut working: Vec<i32> = nums.clone();
        rotate_right(&mut working, k as i32);
        if working != expected {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("300 seeded random arrays match the slicing oracle | Bad: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
