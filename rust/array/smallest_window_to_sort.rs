// This problem was asked by WhatsApp.
//
// Given an array of integers out of order, determine the bounds of the
// smallest window that must be sorted in order for the entire array to be
// sorted.
//
// For example, given [3, 7, 5, 6, 9], you should return (1, 3)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// Two scans decide the window's edges.
/// - Scanning left to right with a running maximum, any element smaller than the maximum before it is out
///   of place; the LAST such index is the window's right edge (everything after it is already at least as
///   large as everything before it).
/// - Scanning right to left with a running minimum, any element larger than the minimum after it is out of
///   place; the LAST such index found (the leftmost) is the window's left edge.
///
/// Sorting exactly that window, and nothing smaller, sorts the whole array.
///
/// Returns `Some((start, end))` as inclusive indices, or `None` if the array is already sorted (no
/// window needed). The input array is not modified.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn smallest_window_to_sort(nums: &[i32]) -> Option<(usize, usize)> {
    let n = nums.len() as i64;
    let mut start: i64 = -1;
    let mut end: i64 = -1;

    let mut running_max: i64 = i64::MIN;
    let mut i: i64 = 0;
    while i < n {
        let v = nums[i as usize] as i64;
        if v < running_max {
            end = i;
        } else {
            running_max = v;
        }
        i += 1;
    }

    let mut running_min: i64 = i64::MAX;
    let mut j: i64 = n - 1;
    while j >= 0 {
        let v = nums[j as usize] as i64;
        if v > running_min {
            start = j;
        } else {
            running_min = v;
        }
        j -= 1;
    }

    if end == -1 || start == -1 {
        return None;
    }
    Some((start as usize, end as usize))
}

/// Independent oracle: the shortest slice that, once sorted, makes the whole array sorted. Returns
/// `Some((start, end))` (inclusive) or `None` if the array is already sorted.
pub fn smallest_window_brute_force(nums: &[i32]) -> Option<(usize, usize)> {
    let mut target: Vec<i32> = nums.to_vec();
    target.sort();
    if nums == &target[..] {
        return None;
    }
    let n = nums.len();
    for length in 1..=n {
        let mut start: usize = 0;
        while start + length <= n {
            let mut candidate: Vec<i32> = nums.to_vec();
            candidate[start..start + length].sort();
            if candidate == target {
                return Some((start, start + length - 1));
            }
            start += 1;
        }
    }
    None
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
        vec![3, 7, 5, 6, 9],
        vec![1, 2, 3, 4],
        vec![],
        vec![5],
        vec![4, 3, 2, 1],
        vec![2, 1],
        vec![1, 3, 2, 4],
        vec![1, 2, 2, 1], // duplicates: the equal 2s still have to move
        vec![1, 2, 5, 3, 4, 6],
        vec![10, 1, 2, 3],
        vec![1, 2, 3, 0],
        vec![2, 2, 2, 2],
    ];
    let expecteds: Vec<Option<(usize, usize)>> = vec![
        Some((1, 3)),
        None,
        None,
        None,
        Some((0, 3)),
        Some((0, 1)),
        Some((1, 2)),
        Some((1, 3)),
        Some((2, 4)),
        Some((0, 3)),
        Some((0, 3)),
        None,
    ];

    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let snapshot: Vec<i32> = inputs[i].clone();
        let result = smallest_window_to_sort(&inputs[i]);
        let ok = result == expecteds[i] && inputs[i] == snapshot;
        t.check(
            number,
            ok,
            &format!("nums={:?} | Expected: {:?}, Got: {:?}", inputs[i], expecteds[i], result),
        );
    }

    number += 1;
    let mut rng = Rng::new(76);
    let mut bad = 0;
    for _round in 0..600 {
        let len = rng.next_int(10);
        let mut nums: Vec<i32> = Vec::new();
        for _ in 0..len {
            nums.push(rng.next_int(7) as i32);
        }
        if smallest_window_to_sort(&nums) != smallest_window_brute_force(&nums) {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!(
            "600 seeded random arrays (with duplicates) match the shortest-window brute force | Bad: {}",
            bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
