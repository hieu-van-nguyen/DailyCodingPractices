// This problem was asked by Etsy.
//
// Given an array of numbers N and an integer k, your task is to split N into
// k partitions such that the maximum sum of any partition is minimized.
// Return this sum.
//
// For example, given N = [5, 1, 2, 7, 3, 4] and k = 3, you should return 8,
// since the optimal partition is [5, 1, 2], [7], [3, 4]

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Binary search on the answer. The partitions are contiguous pieces of the array in order (as in the prompt's
/// example) and every piece is non-empty. For a candidate limit L, a greedy scan can tell whether the array
/// fits into at most k pieces each summing to at most L: start a new piece only when the next number would
/// push the current one past L. Feasibility only improves as L grows, so binary search the smallest feasible L
/// between max(nums) (a piece must hold the biggest number) and sum(nums) (one piece holds everything). Using
/// exactly k pieces is always possible whenever at most k are needed and k <= nums.len(), because a piece can
/// be split without raising the maximum.
///
/// Numbers must be non-negative integers; k must satisfy 1 <= k <= nums.len(). Otherwise `Err` is returned
/// (the Java threw IllegalArgumentException). Sums are computed as i64.
///
/// Time Complexity: O(n log(sum))
/// Space Complexity: O(1)
pub fn min_largest_partition_sum(nums: &[i32], k: i32) -> Result<i64, String> {
    if k < 1 || (k as i64) > nums.len() as i64 {
        return Err("k must be between 1 and the length of the array".to_string());
    }
    for &x in nums.iter() {
        if x < 0 {
            return Err("numbers must be non-negative".to_string());
        }
    }

    let mut low: i64 = 0;
    let mut high: i64 = 0;
    for &x in nums.iter() {
        low = low.max(x as i64);
        high += x as i64;
    }
    while low < high {
        let mid: i64 = low + (high - low) / 2;
        if pieces_needed(nums, mid) <= k {
            high = mid;
        } else {
            low = mid + 1;
        }
    }
    Ok(low)
}

fn pieces_needed(nums: &[i32], limit: i64) -> i32 {
    let mut pieces: i32 = 1;
    let mut current: i64 = 0;
    for &x in nums.iter() {
        if current + x as i64 > limit {
            pieces += 1;
            current = x as i64;
        } else {
            current += x as i64;
        }
    }
    pieces
}

/// Independent oracle: best[j][i] = smallest possible maximum when the first i numbers form j pieces.
pub fn min_largest_partition_sum_dp(nums: &[i32], k: usize) -> i64 {
    let n: usize = nums.len();
    let mut prefix: Vec<i64> = vec![0; n + 1];
    for i in 0..n {
        prefix[i + 1] = prefix[i] + nums[i] as i64;
    }

    let infinity: i64 = i64::MAX;
    let mut best: Vec<Vec<i64>> = vec![vec![infinity; n + 1]; k + 1];
    best[0][0] = 0;
    for j in 1..=k {
        for i in j..=n {
            for cut in (j - 1)..i {
                if best[j - 1][cut] == infinity {
                    continue;
                }
                let candidate: i64 = best[j - 1][cut].max(prefix[i] - prefix[cut]);
                if candidate < best[j][i] {
                    best[j][i] = candidate;
                }
            }
        }
    }
    best[k][n]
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

fn main() {
    let mut t = Tester { failures: 0 };

    let inputs: Vec<Vec<i32>> = vec![
        vec![5, 1, 2, 7, 3, 4],
        vec![7, 2, 5, 10, 8],
        vec![1, 2, 3, 4, 5], // k = 1: one piece, the total
        vec![1, 2, 3, 4, 5], // k = 5: one number per piece, the maximum
        vec![1],
        vec![0, 0, 0],
        vec![10, 10, 10, 10],
        vec![1, 4, 4],
        vec![2, 3, 1, 2, 4, 3],
    ];
    let ks: Vec<i32> = vec![3, 2, 1, 5, 1, 2, 2, 3, 3];
    let expecteds: Vec<i64> = vec![8, 18, 15, 5, 1, 0, 20, 4, 6];

    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let result: i64 = min_largest_partition_sum(&inputs[i], ks[i]).unwrap();
        t.check(
            number,
            result == expecteds[i],
            &format!("N={:?}, k={} | Expected: {}, Got: {}", inputs[i], ks[i], expecteds[i], result),
        );
    }

    number += 1;
    let mut rng = Rng(63);
    let mut bad: Vec<String> = Vec::new();
    for _round in 0..400 {
        let len: usize = 1 + rng.next_int(9);
        let mut nums: Vec<i32> = Vec::new();
        for _i in 0..len {
            nums.push(rng.next_int(16) as i32);
        }
        let k: usize = 1 + rng.next_int(nums.len());
        if min_largest_partition_sum(&nums, k as i32).unwrap() != min_largest_partition_sum_dp(&nums, k) {
            bad.push(format!("{:?}, k={}", nums, k));
        }
    }
    t.check(
        number,
        bad.is_empty(),
        &format!("400 seeded random cases match the O(n^2 k) DP | Bad: {:?}", bad),
    );

    let bad_nums: Vec<Vec<i32>> = vec![vec![1, 2], vec![1, 2], vec![1, -2, 3]];
    let bad_ks: Vec<i32> = vec![0, 3, 2];
    for i in 0..bad_nums.len() {
        number += 1;
        let threw: bool = min_largest_partition_sum(&bad_nums[i], bad_ks[i]).is_err();
        t.check(
            number,
            threw,
            &format!(
                "N={:?}, k={} returns an error (Java: IllegalArgumentException)",
                bad_nums[i], bad_ks[i]
            ),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
