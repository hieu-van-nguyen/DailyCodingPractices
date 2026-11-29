// This problem was asked by Lyft.
//
// Given a list of integers and a number K, return which contiguous elements of
// the list sum to K.
//
// For example, if the list is [1, 2, 3, 4, 5] and K is 9, then it should return
// [2, 3, 4], since 2 + 3 + 4 = 9

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// Prefix sums with a hash map. Let prefix[i] be the sum of the first i elements. The slice arr[a..b) sums to
/// k exactly when prefix[b] - prefix[a] = k, i.e. when the prefix sum k smaller than the current one was seen
/// earlier. Scan once, remembering the FIRST position where each prefix sum occurred, and at each element look
/// up (current prefix - k). Unlike a shrinking sliding window, this stays correct when the list contains
/// negative numbers or zeros, where "the sum is too big, so move the left edge" is not a valid argument.
///
/// Returns the slice (a new vector) that ends earliest, and among slices ending at the same place the
/// longest one; `None` if no non-empty contiguous run sums to k. Prefix sums are kept in an i64, so they
/// cannot overflow for arrays of up to about 2^31 ints.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn find_contiguous_sum(arr: &[i32], k: i64) -> Option<Vec<i32>> {
    let mut first_seen: HashMap<i64, usize> = HashMap::new();
    first_seen.insert(0, 0);
    let mut total: i64 = 0;
    for end in 1..=arr.len() {
        total += arr[end - 1] as i64;
        let wanted: i64 = total - k;
        let found: Option<usize> = first_seen.get(&wanted).cloned();
        if let Some(start) = found {
            return Some(arr[start..end].to_vec());
        }
        first_seen.entry(total).or_insert(end);
    }
    None
}

/// Independent oracle: whether any non-empty slice sums to k.
pub fn find_contiguous_sum_by_brute_force(arr: &[i32], k: i64) -> bool {
    for a in 0..arr.len() {
        let mut sum: i64 = 0;
        for b in a..arr.len() {
            sum += arr[b] as i64;
            if sum == k {
                return true;
            }
        }
    }
    false
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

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

fn sum(values: &[i32]) -> i64 {
    let mut total: i64 = 0;
    for v in values.iter() {
        total += *v as i64;
    }
    total
}

fn main() {
    let mut t = Tester { failures: 0 };

    let lists: Vec<Vec<i32>> = vec![
        vec![1, 2, 3, 4, 5],      // prompt example
        vec![10, 2, -2, -20, 10], // negatives: this slice ends before [-20, 10] does
        vec![1, 4, 20, 3, 10, 5],
        vec![1, 2, 3],
        vec![5],
        Vec::new(),
        vec![0, 0],  // zeros: earliest-ending slice
        vec![3, -3, 4], // the longest slice ending at the same place
        vec![-1, -2, -3],
        vec![1, -1, 1, -1],
    ];
    let ks: Vec<i64> = vec![9, -10, 33, 10, 5, 0, 0, 4, -5, 0];
    let expecteds: Vec<Option<Vec<i32>>> = vec![
        Some(vec![2, 3, 4]),
        Some(vec![10, 2, -2, -20]),
        Some(vec![20, 3, 10]),
        None,
        Some(vec![5]),
        None,
        Some(vec![0]),
        Some(vec![3, -3, 4]),
        Some(vec![-2, -3]),
        Some(vec![1, -1]),
    ];
    let mut number: u32 = 0;
    for i in 0..lists.len() {
        number += 1;
        let result: Option<Vec<i32>> = find_contiguous_sum(&lists[i], ks[i]);
        let valid: bool = match &result {
            None => true,
            Some(r) => sum(r) == ks[i] && !r.is_empty(),
        };
        t.check(
            number,
            result == expecteds[i] && valid,
            &format!(
                "list={:?}, K={} | Expected: {:?}, Got: {:?}",
                lists[i], ks[i], expecteds[i], result
            ),
        );
    }

    number += 1;
    let mut rng = Rng::new(513);
    let mut bad: Vec<String> = Vec::new();
    let mut found: u32 = 0;
    for _round in 0..3000 {
        let len: usize = rng.next_int(13) as usize;
        let mut arr: Vec<i32> = vec![0; len];
        for i in 0..len {
            arr[i] = rng.next_int(13) as i32 - 6;
        }
        let k: i64 = rng.next_int(25) as i64 - 12;
        let result: Option<Vec<i32>> = find_contiguous_sum(&arr, k);
        let exists: bool = find_contiguous_sum_by_brute_force(&arr, k);
        if result.is_some() {
            found += 1;
        }
        let mut contiguous: bool = result.is_none();
        if let Some(r) = &result {
            let mut a: usize = 0;
            while a + r.len() <= arr.len() && !contiguous {
                contiguous = arr[a..a + r.len()] == r[..];
                a += 1;
            }
        }
        let mut broken: bool = result.is_some() != exists;
        if let Some(r) = &result {
            if sum(r) != k || r.is_empty() || !contiguous {
                broken = true;
            }
        }
        if broken {
            bad.push(format!("{:?} K={}", arr, k));
        }
    }
    let shown: Vec<String> = bad.iter().take(2).cloned().collect();
    t.check(
        number,
        bad.is_empty() && found > 300,
        &format!(
            "3000 seeded random lists with negatives ({} with an answer): found exactly when a slice sums to K, and the slice is real, contiguous and sums to K | Bad: {:?}",
            found, shown
        ),
    );

    number += 1;
    let n: usize = 200_000;
    let mut ascending: Vec<i32> = vec![0; n];
    for i in 0..n {
        ascending[i] = (i + 1) as i32;
    }
    let big_k: i64 = (n as i64) * ((n as i64) + 1) / 2;
    let result: Option<Vec<i32>> = find_contiguous_sum(&ascending, big_k);
    let big_ok: bool = match &result {
        Some(r) => r.len() == n,
        None => false,
    };
    t.check(number, big_ok, &format!("{} elements in one pass", n));

    if t.failures > 0 {
        std::process::exit(1);
    }
}
