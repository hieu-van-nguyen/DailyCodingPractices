// This problem was asked by Stripe.
//
// Given a collection of intervals, find the minimum number of intervals you
// need to remove to make the rest of the intervals non-overlapping.
//
// Intervals can "touch", such as [0, 1] and [1, 2], but they won't be
// considered overlapping.
//
// For example, given the intervals (7, 9), (2, 4), (5, 8), return 1 as the
// last interval can be removed and the first two won't overlap.
//
// The intervals are not necessarily sorted in any order.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Classic activity selection. Keeping the maximum number of mutually compatible intervals is the same as
/// removing the minimum, so sort by END time and greedily keep every interval that starts at or after the end
/// of the last one kept. Finishing earliest leaves the most room for what follows. An interval starting
/// exactly where the last one ended just touches it and is kept. Answer = total - kept.
///
/// Each interval is a (start, end) pair. The input is not modified. Duplicates count as overlapping each
/// other.
///
/// Time Complexity: O(n log n)
/// Space Complexity: O(n) for the sorted copy
pub fn min_removals(intervals: &[(i64, i64)]) -> usize {
    let mut sorted: Vec<(i64, i64)> = intervals.to_vec();
    sorted.sort_by(|a, b| a.1.cmp(&b.1));
    let mut kept: usize = 0;
    let mut last_end: i64 = i64::MIN;
    for interval in sorted.iter() {
        if interval.0 >= last_end {
            kept += 1;
            last_end = interval.1;
        }
    }
    intervals.len() - kept
}

/// Independent oracle: find the largest subset (by bitmask) with no overlapping pair.
pub fn min_removals_brute_force(intervals: &[(i64, i64)]) -> usize {
    let n = intervals.len();
    let mut best_kept: usize = 0;
    for mask in 0u32..(1u32 << n) {
        let mut chosen: Vec<(i64, i64)> = Vec::new();
        for i in 0..n {
            if (mask >> i) & 1 != 0 {
                chosen.push(intervals[i]);
            }
        }
        let mut disjoint = true;
        let mut i = 0;
        while i < chosen.len() && disjoint {
            for j in (i + 1)..chosen.len() {
                let a = chosen[i];
                let b = chosen[j];
                if !(a.1 <= b.0 || b.1 <= a.0) {
                    disjoint = false;
                    break;
                }
            }
            i += 1;
        }
        if disjoint {
            best_kept = best_kept.max(chosen.len());
        }
    }
    n - best_kept
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u32) -> u32 {
        ((self.next_u64() >> 33) % (bound as u64)) as u32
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

    let inputs: Vec<Vec<(i64, i64)>> = vec![
        vec![(7, 9), (2, 4), (5, 8)],
        vec![],
        vec![(1, 5)],
        vec![(0, 1), (1, 2), (2, 3)],            // touching intervals are fine
        vec![(1, 3), (1, 3), (1, 3)],            // identical intervals
        vec![(1, 10), (2, 3), (4, 5), (6, 7)],   // drop the long one, keep three
        vec![(1, 4), (2, 5), (3, 6)],
        vec![(1, 2), (2, 3), (3, 4), (1, 3)],
        vec![(5, 6), (1, 2), (3, 4)],            // unsorted but already disjoint
    ];
    let expecteds: Vec<usize> = vec![1, 0, 0, 0, 2, 1, 2, 1, 0];

    let mut test_number: u32 = 0;
    for i in 0..inputs.len() {
        test_number += 1;
        let result = min_removals(&inputs[i]);
        t.check(
            test_number,
            result == expecteds[i],
            &format!("{:?} | Expected: {}, Got: {}", inputs[i], expecteds[i], result),
        );
    }

    test_number += 1;
    let original: Vec<(i64, i64)> = vec![(7, 9), (2, 4), (5, 8)];
    let snapshot: Vec<(i64, i64)> = vec![(7, 9), (2, 4), (5, 8)];
    min_removals(&original);
    t.check(test_number, original == snapshot, "input is not modified");

    test_number += 1;
    let mut rng = Rng(10);
    let mut bad: Vec<Vec<(i64, i64)>> = Vec::new();
    for _round in 0..400 {
        let count = rng.next_int(9) as usize;
        let mut intervals: Vec<(i64, i64)> = Vec::new();
        for _i in 0..count {
            let start = rng.next_int(9) as i64;
            let len = rng.next_int(4) as i64 + 1;
            intervals.push((start, start + len));
        }
        if min_removals(&intervals) != min_removals_brute_force(&intervals) {
            bad.push(intervals);
        }
    }
    let bad_text = if bad.is_empty() { "[]".to_string() } else { format!("{:?}", bad[0]) };
    t.check(
        test_number,
        bad.is_empty(),
        &format!("400 seeded random sets match the subset oracle | Bad: {}", bad_text),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
