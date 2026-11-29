// This problem was asked by Facebook.
//
// Given a list of strictly positive integers, partition the list into 3 contiguous partitions which each sum up to the same value. If not possible, return None.
//
// For example, given the following list:
//
// ```python
// [3, 5, 8, 0, 8]
// ```
//
// Return the following 3 partitions:
//
// ```python
// [[3, 5],
//  [8, 0],
//  [8]]
// ```
//
// Which each add up to 8.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;

fn slice(nums: &[i32], from: usize, to: usize) -> Vec<i32> {
    let mut out: Vec<i32> = Vec::with_capacity(to - from);
    for i in from..to {
        out.push(nums[i]);
    }
    out
}

/// One third of the total, T, must be a whole number, and the first partition ends where the running (prefix) sum
/// reaches T and the second where it reaches 2T; the rest then sums to T automatically. Scan once, recording the
/// LAST index at which the prefix sum equals T and the last one at which it equals 2T. Taking the last cut points
/// keeps any zeros with the partition before them, which is how the prompt's answer is laid out ([8, 0] rather
/// than [8] and [0, 8]). With a positive total the prefix sums never decrease, so the first cut always lies before
/// the second, and because the grand total 3T exceeds 2T there is always something left for the third partition.
///
/// The prompt says "strictly positive" but its own example contains a 0, so non-negative integers are
/// accepted (negative numbers return Err). When the whole array sums to zero (all zeros) any
/// three non-empty parts work; the first two elements and the rest are returned, if there are at least three
/// elements. Otherwise returns `Ok(None)` (the prompt's "null"), including arrays shorter than
/// three, where three non-empty partitions cannot exist. The total is accumulated in an i64.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n) for the returned slices
pub fn partition_in_three(nums: &[i32]) -> Result<Option<Vec<Vec<i32>>>, String> {
    for &x in nums.iter() {
        if x < 0 {
            return Err("nums must be non-negative integers".to_string());
        }
    }
    let n = nums.len();
    let mut total: i64 = 0;
    for &x in nums.iter() {
        total += x as i64;
    }
    if n < 3 || total % 3 != 0 {
        return Ok(None);
    }
    let target: i64 = total / 3;
    if target == 0 {
        let mut parts: Vec<Vec<i32>> = Vec::new();
        parts.push(slice(nums, 0, 1));
        parts.push(slice(nums, 1, 2));
        parts.push(slice(nums, 2, n));
        return Ok(Some(parts));
    }
    let mut first_cut: Option<usize> = None;
    let mut second_cut: Option<usize> = None;
    let mut running: i64 = 0;
    for index in 0..n {
        running += nums[index] as i64;
        if running == target {
            first_cut = Some(index);
        } else if running == 2 * target {
            second_cut = Some(index);
        }
    }
    let fc = match first_cut {
        Some(v) => v,
        None => return Ok(None),
    };
    let sc = match second_cut {
        Some(v) => v,
        None => return Ok(None),
    };
    let mut parts: Vec<Vec<i32>> = Vec::new();
    parts.push(slice(nums, 0, fc + 1));
    parts.push(slice(nums, fc + 1, sc + 1));
    parts.push(slice(nums, sc + 1, n));
    Ok(Some(parts))
}

fn sum(nums: &[i32], from: usize, to: usize) -> i64 {
    let mut s: i64 = 0;
    for i in from..to {
        s += nums[i] as i64;
    }
    s
}

/// Independent oracle: try every pair of cut points.
pub fn can_partition_by_brute_force(nums: &[i32]) -> bool {
    let n = nums.len();
    for i in 1..n {
        for j in (i + 1)..n {
            let a = sum(nums, 0, i);
            if a == sum(nums, i, j) && a == sum(nums, j, n) {
                return true;
            }
        }
    }
    false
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

    fn next_int(&mut self, bound: u32) -> u32 {
        ((self.next_u64() >> 32) % (bound as u64)) as u32
    }
}

/// None, or exactly three non-empty contiguous parts of equal sum that concatenate back to nums.
fn valid(nums: &[i32], result: &Option<Vec<Vec<i32>>>) -> bool {
    let parts = match result {
        None => return true,
        Some(p) => p,
    };
    if parts.len() != 3 {
        return false;
    }
    let mut joined: Vec<i32> = Vec::new();
    let mut sums: Vec<i64> = vec![0, 0, 0];
    for p in 0..3 {
        if parts[p].is_empty() {
            return false;
        }
        for &x in parts[p].iter() {
            sums[p] += x as i64;
        }
        joined.extend(parts[p].iter().cloned());
    }
    sums[0] == sums[1] && sums[1] == sums[2] && joined == slice(nums, 0, nums.len())
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt_nums: Vec<i32> = vec![3, 5, 8, 0, 8];
    let result = partition_in_three(&prompt_nums).unwrap();
    let prompt_expected: Vec<Vec<i32>> = vec![vec![3, 5], vec![8, 0], vec![8]];
    t.check(
        1,
        result.is_some() && result.clone().unwrap() == prompt_expected,
        &format!("prompt example | Got: {:?}", result),
    );

    let inputs: Vec<Vec<i32>> = vec![
        vec![1, 1, 1],
        vec![1, 2, 3],
        vec![2, 2, 2, 2],
        vec![],
        vec![9],
        vec![3, 3],
        vec![1, 2, 1, 2, 1, 2],
        vec![6, 3, 4, 5],
        vec![6, 3, 3, 6],
        vec![4, 4, 4],
        vec![1, 1, 2, 0, 2],
        vec![0, 0, 0],
        vec![0, 0, 0, 0, 0],
        vec![0, 5, 0, 5, 0, 5, 0],
        vec![5, 5, 5, 5, 5, 5, 5, 5, 5],
    ];
    let expected: Vec<Option<Vec<Vec<i32>>>> = vec![
        Some(vec![vec![1], vec![1], vec![1]]),
        None,
        None,
        None,
        None,
        None,
        Some(vec![vec![1, 2], vec![1, 2], vec![1, 2]]),
        None,
        Some(vec![vec![6], vec![3, 3], vec![6]]),
        Some(vec![vec![4], vec![4], vec![4]]),
        Some(vec![vec![1, 1], vec![2, 0], vec![2]]),
        Some(vec![vec![0], vec![0], vec![0]]),
        Some(vec![vec![0], vec![0], vec![0, 0, 0]]),
        Some(vec![vec![0, 5, 0], vec![5, 0], vec![5, 0]]),
        Some(vec![vec![5, 5, 5], vec![5, 5, 5], vec![5, 5, 5]]),
    ];
    let mut number: u32 = 1;
    for c in 0..inputs.len() {
        number += 1;
        let nums: &Vec<i32> = &inputs[c];
        let got: Option<Vec<Vec<i32>>> = partition_in_three(nums).unwrap();
        let want: &Option<Vec<Vec<i32>>> = &expected[c];
        let same = *want == got;
        let ok = same && valid(nums, &got) && got.is_some() == can_partition_by_brute_force(nums);
        t.check(
            number,
            ok,
            &format!("{:?} | Expected: {:?}, Got: {:?}", nums, want, got),
        );
    }

    number += 1;
    let mut errors: Vec<String> = Vec::new();
    // Python also rejects floats / bools / strings; those cannot be expressed in a Vec<i32>, so only negatives remain.
    let bad_inputs: Vec<Vec<i32>> = vec![
        vec![1, -1, 2],
        vec![-5, 1, 1],
        vec![1, 1, -1],
        vec![0, 0, i32::MIN],
    ];
    for bad in bad_inputs.iter() {
        if partition_in_three(bad).is_ok() {
            errors.push(format!("{:?}", bad));
        }
    }
    t.check(
        number,
        errors.is_empty(),
        &format!("negative values return Err | Accepted: {:?}", errors),
    );

    number += 1;
    let mut rng = Rng(198);
    let mut bad_lists: Vec<String> = Vec::new();
    let mut found: u32 = 0;
    for round in 0..3000 {
        let len = rng.next_int(12) as usize;
        let mut nums: Vec<i32> = Vec::new();
        for _ in 0..len {
            nums.push(rng.next_int(5) as i32);
        }
        let got: Option<Vec<Vec<i32>>> = partition_in_three(&nums).unwrap();
        if got.is_some() {
            found += 1;
        }
        if !valid(&nums, &got) || got.is_some() != can_partition_by_brute_force(&nums) {
            bad_lists.push(format!("{:?}", nums));
        }
    }
    let shown = if bad_lists.len() < 2 { bad_lists.len() } else { 2 };
    t.check(
        number,
        bad_lists.is_empty() && found > 100,
        &format!(
            "3000 seeded random lists with zeros ({} partitionable): possible/impossible matches brute force over all cut pairs and each answer is three non-empty contiguous equal-sum parts | Bad: {:?}",
            found,
            &bad_lists[..shown]
        ),
    );

    number += 1;
    let mut big: Vec<i32> = vec![0; 300_000];
    let mut i: usize = 0;
    while i < big.len() {
        big[i] = 1;
        big[i + 1] = 2;
        i += 2;
    }
    let big_result = partition_in_three(&big).unwrap();
    let big_ok = match &big_result {
        None => false,
        Some(parts) => parts[0].len() == 100_000 && parts[1].len() == 100_000 && parts[2].len() == 100_000,
    };
    t.check(number, big_ok, "300000 numbers in one pass");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
