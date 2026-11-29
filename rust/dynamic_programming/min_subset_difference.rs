// This problem was asked by Microsoft.
//
// Given an array of positive integers, divide the array into two subsets
// such that the difference between the sum of the subsets is as small as
// possible.
//
// For example, given [5, 10, 15, 20, 25], return the sets {10, 25} and
// {5, 15, 20}, which has a difference of 5, which is the smallest possible
// difference.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// The two subsets (each in the original order) and the difference of their sums.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Split {
    pub smaller: Vec<i32>,
    pub larger: Vec<i32>,
    pub difference: i64,
}

/// Subset-sum DP. If one subset has sum s, the other has total - s, and
/// the difference is total - 2s; so find the reachable s <= total / 2
/// that is largest. `how.get(s)` stores the index of the item whose
/// processing first made sum s reachable; the previous sum s - nums[i]
/// was reachable *before* item i, so walking back through `how`
/// uses each item at most once and recovers an actual subset.
///
/// Returns (smaller subset, larger subset, difference), each subset
/// listed in the original order. The split is one optimal answer; when
/// several exist, which one is returned is not specified. Elements must
/// be positive integers, otherwise Err is returned. Sums are held in i64.
///
/// Time Complexity: O(n * total)
/// Space Complexity: O(total)
pub fn min_subset_difference(nums: &[i32]) -> Result<Split, String> {
    for &x in nums.iter() {
        if x <= 0 {
            return Err("all elements must be positive integers".to_string());
        }
    }

    let mut total: i64 = 0;
    for &x in nums.iter() {
        total += x as i64;
    }
    let half: i64 = total / 2;
    let mut how: HashMap<i64, i64> = HashMap::new();
    how.insert(0, -1);
    for i in 0..nums.len() {
        // sums reachable before item i
        let snapshot: Vec<i64> = how.keys().cloned().collect();
        for &s in snapshot.iter() {
            let new_sum: i64 = s + nums[i] as i64;
            if new_sum <= half && !how.contains_key(&new_sum) {
                how.insert(new_sum, i as i64);
            }
        }
    }

    let mut best: i64 = 0;
    for &s in how.keys() {
        best = std::cmp::max(best, s);
    }
    let mut chosen: Vec<bool> = vec![false; nums.len()];
    let mut s: i64 = best;
    while s > 0 {
        let i: usize = *how.get(&s).unwrap() as usize;
        chosen[i] = true;
        s -= nums[i] as i64;
    }

    let mut smaller: Vec<i32> = Vec::new();
    let mut larger: Vec<i32> = Vec::new();
    for i in 0..nums.len() {
        if chosen[i] {
            smaller.push(nums[i]);
        } else {
            larger.push(nums[i]);
        }
    }
    Ok(Split {
        smaller: smaller,
        larger: larger,
        difference: total - 2 * best,
    })
}

/// Independent oracle: try every subset.
pub fn min_subset_difference_brute_force(nums: &[i32]) -> i64 {
    let mut total: i64 = 0;
    for &x in nums.iter() {
        total += x as i64;
    }
    let mut best: i64 = i64::MAX;
    let count: u32 = 1u32 << nums.len();
    for mask in 0..count {
        let mut sum: i64 = 0;
        for k in 0..nums.len() {
            if (mask >> k) & 1 == 1 {
                sum += nums[k] as i64;
            }
        }
        best = std::cmp::min(best, (total - 2 * sum).abs());
    }
    best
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

fn sum(list: &[i32]) -> i64 {
    let mut total: i64 = 0;
    for &x in list.iter() {
        total += x as i64;
    }
    total
}

fn is_partition(nums: &[i32], a: &[i32], b: &[i32]) -> bool {
    let mut merged: Vec<i32> = Vec::new();
    merged.extend_from_slice(a);
    merged.extend_from_slice(b);
    merged.sort();
    let mut expected: Vec<i32> = nums.to_vec();
    expected.sort();
    merged == expected
}

fn show(r: &Split) -> String {
    format!("{:?}, {:?}, {}", r.smaller, r.larger, r.difference)
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut nums: Vec<i32> = vec![5, 10, 15, 20, 25];
    let mut r: Split = min_subset_difference(&nums).unwrap();
    let sa: i64 = sum(&r.smaller);
    let sb: i64 = sum(&r.larger);
    let mut ok: bool = r.difference == 5
        && is_partition(&nums, &r.smaller, &r.larger)
        && std::cmp::min(sa, sb) == 35
        && std::cmp::max(sa, sb) == 40
        && sb - sa == r.difference;
    t.check(1, ok, &format!("prompt example: sums 35 and 40, difference 5 | Got: {}", show(&r)));

    r = min_subset_difference(&[]).unwrap();
    t.check(
        2,
        r.smaller.is_empty() && r.larger.is_empty() && r.difference == 0,
        &format!("empty array | Got: {}", show(&r)),
    );

    r = min_subset_difference(&[7]).unwrap();
    t.check(
        3,
        r.smaller.is_empty() && r.larger == vec![7] && r.difference == 7,
        &format!("single element | Got: {}", show(&r)),
    );

    r = min_subset_difference(&[4, 4]).unwrap();
    t.check(
        4,
        r.difference == 0 && r.smaller == vec![4] && r.larger == vec![4],
        &format!("perfect split | Got: {}", show(&r)),
    );

    nums = vec![1, 2, 3, 9];
    r = min_subset_difference(&nums).unwrap();
    ok = r.difference == 3 && is_partition(&nums, &r.smaller, &r.larger) && r.larger == vec![9];
    t.check(5, ok, &format!("one huge element dominates | Got: {}", show(&r)));

    nums = vec![3, 1, 4, 2, 2];
    r = min_subset_difference(&nums).unwrap();
    ok = r.difference == 0
        && is_partition(&nums, &r.smaller, &r.larger)
        && sum(&r.smaller) == 6
        && sum(&r.larger) == 6;
    t.check(6, ok, &format!("duplicates, perfect split to 6 and 6 | Got: {}", show(&r)));

    let invalid: Vec<Vec<i32>> = vec![vec![1, -2], vec![0, 3]];
    for i in 0..invalid.len() {
        let raised: bool = min_subset_difference(&invalid[i]).is_err();
        t.check(
            7 + i as u32,
            raised,
            &format!("non-positive element {:?} raises an error", invalid[i]),
        );
    }

    let mut rng = Rng(6);
    let mut bad: Vec<String> = Vec::new();
    for _round in 0..300 {
        let len: usize = rng.next_int(10) as usize;
        let mut arr: Vec<i32> = Vec::new();
        for _i in 0..len {
            arr.push(1 + rng.next_int(12) as i32);
        }
        let s: Split = min_subset_difference(&arr).unwrap();
        if s.difference != min_subset_difference_brute_force(&arr)
            || !is_partition(&arr, &s.smaller, &s.larger)
            || sum(&s.larger) - sum(&s.smaller) != s.difference
            || s.difference < 0
        {
            bad.push(format!("{:?}", arr));
        }
    }
    t.check(
        9,
        bad.is_empty(),
        &format!(
            "300 seeded random arrays: optimal difference, valid partition | Bad: {:?}",
            &bad[..std::cmp::min(2, bad.len())]
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
