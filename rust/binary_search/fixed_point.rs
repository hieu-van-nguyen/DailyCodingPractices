// This problem was asked by Apple.
//
// A fixed point in an array is an element whose value is equal to its index.
//
// Given a sorted array of distinct elements, return a fixed point, if one
// exists. Otherwise, return False.
//
// For example, given [-6, 0, 2, 40], you should return 2. Given [1, 5, 7, 8],
// you should return False
//
// This problem was asked by Amazon.
//
// Given a sorted array arr of distinct integers, return the lowest index i for which arr[i] == i. Return null if there is no such index.
//
// For example, given the array [-5, -3, 2, 3], return 2 since arr[2] == 2. Even though arr[3] == 3, we return 2 since it's the lowest index.
//
// (In Rust, "False" in the first prompt is returned as None by find_fixed_point, the same as the second prompt.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// Binary search on a[i] - i. For a sorted array of DISTINCT INTEGERS the neighbours differ by at least 1, so
/// a[i+1] - (i+1) >= a[i] - i: the difference never decreases. A fixed point is where it equals 0, so:
/// - a[mid] - mid < 0 (a[mid] < mid): every fixed point is to the right;
/// - a[mid] - mid > 0: every fixed point is to the left;
/// - equal: found.
///
/// Since the difference is non-decreasing the zeros, if any, form one contiguous run (e.g. [0, 1, 2] is all
/// fixed points); any one of them is a valid answer, and this returns whichever the search hits first.
///
/// Returns the fixed point's value (which equals its index), or `None` where the prompt says False.
/// A fixed point at index 0 is returned as `Some(0)`, so callers must compare with `None`, not by
/// truthiness.
///
/// Time Complexity: O(log n)
/// Space Complexity: O(1)
pub fn find_fixed_point(sorted_distinct: &[i32]) -> Option<i32> {
    let mut low: i64 = 0;
    let mut high: i64 = sorted_distinct.len() as i64 - 1;
    while low <= high {
        let mid: i64 = low + (high - low) / 2;
        let value: i64 = sorted_distinct[mid as usize] as i64;
        if value == mid {
            return Some(mid as i32);
        }
        if value < mid {
            low = mid + 1;
        } else {
            high = mid - 1;
        }
    }
    None
}

/// Independent oracle: every index whose value equals it.
pub fn find_fixed_points_linear(values: &[i32]) -> Vec<i32> {
    let mut result: Vec<i32> = Vec::new();
    for i in 0..values.len() {
        if values[i] as i64 == i as i64 {
            result.push(i as i32);
        }
    }
    result
}

/// The same monotone difference a[i] - i, but now searching for the LOWEST index where it is 0. Because the
/// difference never decreases, the first index with a[i] - i >= 0 is the only candidate: if its difference
/// is 0 it is the lowest fixed point, and if it is above 0 then every later index is above 0 too, so there is
/// none. A leftmost binary search finds that index.
///
/// Returns the index (which equals the value there) or `None`. Index 0 is a valid answer, so compare
/// with `None`.
///
/// Time Complexity: O(log n)
/// Space Complexity: O(1)
pub fn find_lowest_fixed_point(sorted_distinct: &[i32]) -> Option<i32> {
    let mut low: usize = 0;
    let mut high: usize = sorted_distinct.len();
    while low < high {
        let mid: usize = low + (high - low) / 2;
        if (sorted_distinct[mid] as i64) - (mid as i64) >= 0 {
            high = mid;
        } else {
            low = mid + 1;
        }
    }
    if low < sorted_distinct.len() && sorted_distinct[low] as i64 == low as i64 {
        return Some(low as i32);
    }
    None
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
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

/// Sorted distinct random sample of the given size from [from, to), like Python's sorted(rng.sample(range)).
fn sorted_sample(rng: &mut Rng, from: i32, to: i32, size: usize) -> Vec<i32> {
    let mut pool: Vec<i32> = Vec::new();
    for v in from..to {
        pool.push(v);
    }
    // Fisher-Yates shuffle
    let mut i: usize = pool.len();
    while i > 1 {
        let j: usize = rng.next_int(i);
        pool.swap(i - 1, j);
        i -= 1;
    }
    let mut sample: Vec<i32> = Vec::new();
    for k in 0..size {
        sample.push(pool[k]);
    }
    sample.sort();
    sample
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result: Option<i32> = find_fixed_point(&[-6, 0, 2, 40]);
    t.check(1, result == Some(2), &format!("prompt example | Expected: 2, Got: {:?}", result));

    result = find_fixed_point(&[1, 5, 7, 8]);
    t.check(
        2,
        result == None,
        &format!("prompt example with no fixed point (None stands for False) | Expected: None, Got: {:?}", result),
    );

    result = find_fixed_point(&[0, 5]);
    t.check(3, result == Some(0), &format!("a fixed point at index 0 is the integer 0, not None | Got: {:?}", result));

    result = find_fixed_point(&[]);
    t.check(4, result == None, &format!("empty array | Got: {:?}", result));

    result = find_fixed_point(&[-3, -1, 2, 7]);
    t.check(5, result == Some(2), &format!("negatives before the fixed point | Got: {:?}", result));

    result = find_fixed_point(&[-5, -4, -3, 3]);
    t.check(6, result == Some(3), &format!("fixed point at the last index | Got: {:?}", result));

    result = find_fixed_point(&[0, 1, 2, 3]);
    let in_range: bool = match result {
        Some(r) => r >= 0 && r <= 3,
        None => false,
    };
    t.check(7, in_range, &format!("every element is a fixed point; any one will do | Got: {:?}", result));

    let single0: Option<i32> = find_fixed_point(&[0]);
    t.check(8, find_fixed_point(&[5]) == None && single0 == Some(0), "single elements");
    t.check(
        9,
        find_fixed_point(&[2, 3, 4]) == None && find_fixed_point(&[-3, -2, -1]) == None,
        "all values above or all below their index",
    );

    let mut rng = Rng(99);
    let mut bad: u32 = 0;
    let mut found: u32 = 0;
    let mut missing: u32 = 0;
    for _round in 0..3000 {
        let size: usize = rng.next_int(10);
        let values: Vec<i32> = sorted_sample(&mut rng, -8, 14, size);
        let r: Option<i32> = find_fixed_point(&values);
        let expected: Vec<i32> = find_fixed_points_linear(&values);
        let wrong: bool;
        if !expected.is_empty() {
            found += 1;
            wrong = match r {
                Some(x) => !expected.contains(&x),
                None => true,
            };
        } else {
            missing += 1;
            wrong = r.is_some();
        }
        if wrong {
            bad += 1;
        }
    }
    t.check(
        10,
        bad == 0 && found > 300 && missing > 300,
        &format!(
            "3000 seeded random sorted distinct arrays: finds a true fixed point exactly when one exists ({} with, {} without) | Bad: {}",
            found, missing, bad
        ),
    );

    let million: usize = 1_000_000;
    let mut below: Vec<i32> = Vec::with_capacity(million);
    let mut identity: Vec<i32> = Vec::with_capacity(million);
    for i in 0..million {
        below.push(i as i32 - million as i32);
        identity.push(i as i32);
    }
    let from_identity: Option<i32> = find_fixed_point(&identity);
    let identity_ok: bool = match from_identity {
        Some(x) => x >= 0 && (x as usize) < million,
        None => false,
    };
    t.check(11, find_fixed_point(&below) == None && identity_ok, "a million elements");

    // --- second prompt: the LOWEST fixed point, None when absent ---
    result = find_lowest_fixed_point(&[-5, -3, 2, 3]);
    t.check(
        12,
        result == Some(2),
        &format!("second prompt: [-5, -3, 2, 3] has fixed points 2 and 3; the lowest is 2 | Got: {:?}", result),
    );

    let zero_first: Option<i32> = find_lowest_fixed_point(&[0, 5]);
    let run: Option<i32> = find_lowest_fixed_point(&[0, 1, 2, 3]);
    let last: Option<i32> = find_lowest_fixed_point(&[-2, -1, 0, 3]);
    let ok: bool = find_lowest_fixed_point(&[]) == None
        && find_lowest_fixed_point(&[1, 5, 7]) == None
        && zero_first == Some(0)
        && run == Some(0)
        && last == Some(3)
        && find_lowest_fixed_point(&[-3, -2, -1]) == None;
    t.check(
        13,
        ok,
        "empty, none, index 0 (returned as 0, not None), a run of fixed points (the first one) and the last index",
    );

    bad = 0;
    for _round in 0..3000 {
        let size: usize = rng.next_int(10);
        let values: Vec<i32> = sorted_sample(&mut rng, -8, 14, size);
        let expected: Vec<i32> = find_fixed_points_linear(&values);
        let lowest: Option<i32> = find_lowest_fixed_point(&values);
        let want: Option<i32> = if expected.is_empty() { None } else { Some(expected[0]) };
        if lowest != want {
            bad += 1;
        }
    }
    t.check(
        14,
        bad == 0,
        &format!(
            "3000 seeded random sorted distinct arrays: the lowest fixed point equals the first hit of a linear scan | Bad: {}",
            bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
