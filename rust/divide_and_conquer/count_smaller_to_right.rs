// This problem was asked by Google.
//
// Given an array of integers, return a new array where each element in the
// new array is the number of smaller elements to the right of that element
// in the original input array.
//
// For example, given the array [3, 4, 9, 6, 1], return [1, 1, 2, 1, 0],
// since:
//
// - There is 1 smaller element to the right of 3
// - There is 1 smaller element to the right of 4
// - There are 2 smaller elements to the right of 9
// - There is 1 smaller element to the right of 6
// - There are no smaller elements to the right of 1
//
// (Same merge-sort counting idea as count_inversions.rs, but attributing
// the count to each element instead of summing it.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Merge sort over indices, ordered by value. While merging a sorted left half with a sorted right half, every
/// right element taken before a given left element is strictly smaller than it (ties take the left element
/// first, so equal values are not counted) and sits to its right in the original array, so that left element's
/// count grows by the number of right elements already taken. The input array is not modified.
///
/// Time Complexity: O(n log n)
/// Space Complexity: O(n)
pub fn count_smaller(nums: &[i32]) -> Vec<i32> {
    let n: usize = nums.len();
    let mut counts: Vec<i32> = vec![0; n];
    let mut order: Vec<usize> = Vec::new();
    for i in 0..n {
        order.push(i);
    }
    sort(nums, &mut counts, &mut order, 0, n);
    counts
}

fn sort(nums: &[i32], counts: &mut Vec<i32>, order: &mut Vec<usize>, lo: usize, hi: usize) {
    if hi - lo <= 1 {
        return;
    }
    let mid: usize = (lo + hi) / 2;
    sort(nums, counts, order, lo, mid);
    sort(nums, counts, order, mid, hi);

    let left: Vec<usize> = order[lo..mid].to_vec();
    let right: Vec<usize> = order[mid..hi].to_vec();
    let mut i: usize = 0;
    let mut j: usize = 0;
    for k in lo..hi {
        if j == right.len() || (i < left.len() && nums[left[i]] <= nums[right[j]]) {
            counts[left[i]] += j as i32;
            order[k] = left[i];
            i += 1;
        } else {
            order[k] = right[j];
            j += 1;
        }
    }
}

/// Independent O(n^2) oracle used only to cross-check small inputs.
pub fn count_smaller_by_brute_force(nums: &[i32]) -> Vec<i32> {
    let mut result: Vec<i32> = vec![0; nums.len()];
    for i in 0..nums.len() {
        for j in (i + 1)..nums.len() {
            if nums[j] < nums[i] {
                result[i] += 1;
            }
        }
    }
    result
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^ (z >> 31)
    }

    /// Uniform-ish integer in [0, bound).
    fn next_int(&mut self, bound: i32) -> i32 {
        (self.next_u64() % (bound as u64)) as i32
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
        vec![3, 4, 9, 6, 1],
        vec![],
        vec![5],
        vec![5, 4, 3, 2, 1], // strictly decreasing
        vec![1, 2, 3, 4],    // strictly increasing
        vec![2, 2, 2],       // equal values are not "smaller"
        vec![2, 0, 1],
        vec![-1, -1],
    ];
    let expecteds: Vec<Vec<i32>> = vec![
        vec![1, 1, 2, 1, 0],
        vec![],
        vec![0],
        vec![4, 3, 2, 1, 0],
        vec![0, 0, 0, 0],
        vec![0, 0, 0],
        vec![2, 0, 0],
        vec![0, 0],
    ];

    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let snapshot: Vec<i32> = inputs[i].clone();
        let result: Vec<i32> = count_smaller(&inputs[i]);
        let ok: bool = result == expecteds[i] && inputs[i] == snapshot;
        t.check(
            number,
            ok,
            &format!("nums={:?} | Expected: {:?}, Got: {:?}", inputs[i], expecteds[i], result),
        );
    }

    number += 1;
    let mut rng = Rng(2026);
    let mut mismatches: i32 = 0;
    for _round in 0..300 {
        let len: usize = rng.next_int(13) as usize;
        let mut nums: Vec<i32> = vec![0; len];
        for i in 0..len {
            nums[i] = rng.next_int(11) - 5;
        }
        if count_smaller(&nums) != count_smaller_by_brute_force(&nums) {
            mismatches += 1;
        }
    }
    t.check(
        number,
        mismatches == 0,
        &format!(
            "300 seeded random arrays (with duplicates) match the O(n^2) oracle | Mismatches: {}",
            mismatches
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
