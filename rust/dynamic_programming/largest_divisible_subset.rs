// This problem was asked by Google.
//
// Given a set of distinct positive integers, find the largest subset such
// that every pair of elements in the subset (i, j) satisfies either
// i % j = 0 or j % i = 0.
//
// For example, given the set [3, 5, 10, 20, 21], you should return
// [5, 10, 20]. Given [1, 3, 6, 24], return [1, 3, 6, 24]

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// Sort ascending. If a < b < c with a | b and b | c then a | c, so divisibility is transitive along a
/// sorted chain, and it is enough to check each new element only against the last one chosen. That makes
/// this a longest-chain DP: size[i] = longest valid subset ending with sorted[i] = 1 + max(size[j]) over
/// j < i with sorted[i] % sorted[j] == 0, with `parent` links to rebuild the subset.
///
/// Returns the subset in ascending order; if several subsets are tied for largest, one of them is
/// returned. An empty input gives an empty list. Elements must be distinct positive integers
/// (Err if any element is not positive). The input slice is not modified.
///
/// Time Complexity: O(n^2)
/// Space Complexity: O(n)
pub fn largest_divisible_subset(nums: &[i32]) -> Result<Vec<i32>, String> {
    for &x in nums.iter() {
        if x <= 0 {
            return Err(String::from("all elements must be positive integers"));
        }
    }

    let mut ordered: Vec<i32> = nums.to_vec();
    ordered.sort();
    let n: usize = ordered.len();
    if n == 0 {
        return Ok(Vec::new());
    }

    let mut size: Vec<usize> = vec![1; n];
    let mut parent: Vec<i64> = vec![-1; n];
    for i in 0..n {
        for j in 0..i {
            if ordered[i] % ordered[j] == 0 && size[j] + 1 > size[i] {
                size[i] = size[j] + 1;
                parent[i] = j as i64;
            }
        }
    }

    let mut end: usize = 0;
    for i in 1..n {
        if size[i] > size[end] {
            end = i;
        }
    }
    let mut subset: Vec<i32> = Vec::new();
    let mut cur: i64 = end as i64;
    while cur != -1 {
        subset.push(ordered[cur as usize]);
        cur = parent[cur as usize];
    }
    subset.reverse();
    Ok(subset)
}

/// Independent oracle: size of the largest subset (by bitmask) whose pairs all divide one another.
pub fn largest_divisible_subset_size_brute_force(nums: &[i32]) -> usize {
    let n: usize = nums.len();
    let mut best: usize = 0;
    for mask in 0..(1u64 << n) {
        let mut chosen: Vec<i32> = Vec::new();
        for i in 0..n {
            if (mask >> i) & 1 == 1 {
                chosen.push(nums[i]);
            }
        }
        if pairwise_divisible(&chosen) {
            if chosen.len() > best {
                best = chosen.len();
            }
        }
    }
    best
}

fn pairwise_divisible(values: &[i32]) -> bool {
    for i in 0..values.len() {
        for j in (i + 1)..values.len() {
            let a: i32 = values[i];
            let b: i32 = values[j];
            if a % b != 0 && b % a != 0 {
                return false;
            }
        }
    }
    true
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

/// Small deterministic generator (splitmix64) standing in for java.util.Random.
struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }

    fn shuffle(&mut self, v: &mut Vec<i32>) {
        let mut i: usize = v.len();
        while i > 1 {
            let j: usize = self.next_int(i);
            v.swap(i - 1, j);
            i -= 1;
        }
    }
}

fn valid(subset: &[i32], nums: &[i32]) -> bool {
    let mut source: HashSet<i32> = HashSet::new();
    for &x in nums.iter() {
        source.insert(x);
    }
    let mut unique: HashSet<i32> = HashSet::new();
    let mut all_in: bool = true;
    for &x in subset.iter() {
        unique.insert(x);
        if !source.contains(&x) {
            all_in = false;
        }
    }
    all_in && unique.len() == subset.len() && pairwise_divisible(subset)
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result: Vec<i32> = largest_divisible_subset(&[3, 5, 10, 20, 21]).unwrap();
    t.check(
        1,
        result == vec![5, 10, 20],
        &format!("prompt example | Expected: [5, 10, 20], Got: {:?}", result),
    );

    result = largest_divisible_subset(&[1, 3, 6, 24]).unwrap();
    t.check(
        2,
        result == vec![1, 3, 6, 24],
        &format!("prompt example, every element | Expected: [1, 3, 6, 24], Got: {:?}", result),
    );

    let empty: Vec<i32> = Vec::new();
    t.check(3, largest_divisible_subset(&empty).unwrap().is_empty(), "empty input");
    t.check(4, largest_divisible_subset(&[7]).unwrap() == vec![7], "single element");

    result = largest_divisible_subset(&[24, 6, 1, 3]).unwrap();
    t.check(5, result == vec![1, 3, 6, 24], &format!("unsorted input | Got: {:?}", result));

    result = largest_divisible_subset(&[4, 6, 9, 14]).unwrap();
    t.check(
        6,
        result.len() == 1 && [4, 6, 9, 14].contains(&result[0]),
        &format!("no pair divides: any single element | Got: {:?}", result),
    );

    result = largest_divisible_subset(&[2, 3, 4, 8, 9, 27]).unwrap();
    t.check(
        7,
        (result == vec![2, 4, 8] || result == vec![3, 9, 27]) && result.len() == 3,
        &format!("two tied chains: one of them | Got: {:?}", result),
    );

    match largest_divisible_subset(&[0, 2]) {
        Ok(_) => {
            t.check(8, false, "zero | Expected: error, Got: no error");
        }
        Err(_) => {
            t.check(8, true, "non-positive element returns an error");
        }
    }

    let mut rng = Rng(24);
    let mut bad: Vec<String> = Vec::new();
    for _round in 0..300 {
        let mut pool: Vec<i32> = Vec::new();
        for v in 1..=30 {
            pool.push(v);
        }
        rng.shuffle(&mut pool);
        let len: usize = rng.next_int(10);
        let mut nums: Vec<i32> = Vec::new();
        for i in 0..len {
            nums.push(pool[i]);
        }
        let subset: Vec<i32> = largest_divisible_subset(&nums).unwrap();
        if !valid(&subset, &nums) || subset.len() != largest_divisible_subset_size_brute_force(&nums) {
            bad.push(format!("{:?} -> {:?}", nums, subset));
        }
    }
    let shown: Vec<String> = bad.iter().take(2).cloned().collect();
    t.check(
        9,
        bad.is_empty(),
        &format!("300 seeded random sets: valid subset of the maximum size | Bad: {:?}", shown),
    );

    let unchanged: Vec<i32> = vec![24, 6, 1, 3];
    let _ = largest_divisible_subset(&unchanged);
    t.check(10, unchanged == vec![24, 6, 1, 3], "the input array is not modified");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
