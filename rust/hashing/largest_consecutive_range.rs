// This problem was asked by Airbnb.
//
// Given an array of integers, return the largest range, inclusive, of integers that are all included in the array.
//
// For example, given the array [9, 6, 1, 3, 8, 10, 12, 11], return (8, 12) since 8, 9, 10, 11, and 12 are all in the array
//
// (The range is returned as Some((low, high)) of i64 values; an empty array has no range and returns None.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeSet;
use std::collections::HashSet;

/// Put the numbers in a set. A number n starts a range exactly when n - 1 is NOT in the set; from each such
/// start, walk upward while the next integer is present. Each number is visited a constant number of times
/// (once as a possible start check, and at most once inside a walk, because walks only begin at range
/// starts), so the whole thing is linear. Returns (low, high), both inclusive. Ties between ranges of equal
/// size go to the smaller range start. An empty array returns None; duplicates are fine. The values are
/// kept as i64 so that i32::MAX and i32::MIN cause no overflow.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn largest_range(nums: &[i32]) -> Option<(i64, i64)> {
    let mut present: HashSet<i64> = HashSet::new();
    for &num in nums {
        present.insert(num as i64);
    }
    let mut best: Option<(i64, i64)> = None;
    for &start in present.iter() {
        if present.contains(&(start - 1)) {
            continue;
        }
        let mut end: i64 = start;
        while present.contains(&(end + 1)) {
            end += 1;
        }
        let better = match best {
            None => true,
            Some((lo, hi)) => end - start > hi - lo || (end - start == hi - lo && start < lo),
        };
        if better {
            best = Some((start, end));
        }
    }
    best
}

/// Independent oracle: sort the distinct values and scan for the longest run of consecutive integers.
pub fn largest_range_by_sorting(nums: &[i32]) -> Option<(i64, i64)> {
    let mut distinct: BTreeSet<i32> = BTreeSet::new();
    for &num in nums {
        distinct.insert(num);
    }
    if distinct.is_empty() {
        return None;
    }
    let mut values: Vec<i64> = Vec::new();
    for &value in distinct.iter() {
        values.push(value as i64);
    }
    let mut best: i64 = values[0];
    let mut run_start: i64 = values[0];
    let mut best_end: i64 = values[0];
    for i in 1..values.len() {
        let previous: i64 = values[i - 1];
        let current: i64 = values[i];
        if current != previous + 1 {
            run_start = current;
        }
        if current - run_start > best_end - best {
            best = run_start;
            best_end = current;
        }
    }
    Some((best, best_end))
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
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u32) -> u32 {
        ((self.next_u64() >> 33) % (bound as u64)) as u32
    }
}

fn show(range: Option<(i64, i64)>) -> String {
    match range {
        None => String::from("null"),
        Some((lo, hi)) => format!("({}, {})", lo, hi),
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt: Vec<i32> = vec![9, 6, 1, 3, 8, 10, 12, 11];
    let mut result: Option<(i64, i64)> = largest_range(&prompt);
    t.check(
        1,
        result == Some((8, 12)),
        &format!("prompt example | Expected: (8, 12), Got: {}", show(result)),
    );

    let inputs: Vec<Vec<i32>> = vec![
        vec![],
        vec![5],
        vec![1, 2, 3],
        vec![3, 2, 1],
        vec![1, 3, 5],
        vec![10, 10, 10],
        vec![-3, -2, -1, 0, 1],
        vec![100, 4, 200, 1, 3, 2],
        vec![1, 2, 10, 11],
        vec![0, 1, 5, 6, 7, 20],
    ];
    let expecteds: Vec<Option<(i64, i64)>> = vec![
        None,
        Some((5, 5)),
        Some((1, 3)),
        Some((1, 3)),
        Some((1, 1)),
        Some((10, 10)),
        Some((-3, 1)),
        Some((1, 4)),
        Some((1, 2)),
        Some((5, 7)),
    ];
    let mut number: u32 = 1;
    for i in 0..inputs.len() {
        number += 1;
        result = largest_range(&inputs[i]);
        t.check(
            number,
            result == expecteds[i] && result == largest_range_by_sorting(&inputs[i]),
            &format!("{:?} | Expected: {}, Got: {}", inputs[i], show(expecteds[i]), show(result)),
        );
    }

    number += 1;
    let mut rng = Rng(193);
    let mut bad: u32 = 0;
    for _round in 0..2000 {
        let len: usize = rng.next_int(21) as usize;
        let mut nums: Vec<i32> = Vec::new();
        for _i in 0..len {
            nums.push(rng.next_int(31) as i32 - 15);
        }
        if largest_range(&nums) != largest_range_by_sorting(&nums) {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!(
            "2000 seeded random arrays (with duplicates and negatives) match the sorting method | Bad: {}",
            bad
        ),
    );

    number += 1;
    let n: usize = 300_000;
    let mut shuffled: Vec<i32> = Vec::new();
    let mut i: usize = 0;
    while i < n {
        shuffled.push(i as i32);
        i += 2;
    }
    i = 1;
    while i < n {
        shuffled.push(i as i32);
        i += 2;
    }
    let mut shuffle_rng = Rng(7);
    let mut k: usize = shuffled.len();
    while k > 1 {
        let j: usize = shuffle_rng.next_int(k as u32) as usize;
        shuffled.swap(k - 1, j);
        k -= 1;
    }
    t.check(
        number,
        largest_range(&shuffled) == Some((0, (n as i64) - 1)),
        &format!("{} shuffled numbers forming one range, in linear time", n),
    );

    number += 1;
    let extreme_a: Vec<i32> = vec![i32::MAX, i32::MAX - 1, i32::MIN];
    let extreme_b: Vec<i32> = vec![i32::MIN, i32::MIN + 1];
    t.check(
        number,
        largest_range(&extreme_a) == Some((i32::MAX as i64 - 1, i32::MAX as i64))
            && largest_range(&extreme_b) == Some((i32::MIN as i64, i32::MIN as i64 + 1)),
        "extreme int values do not overflow when probing n - 1 and n + 1",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
