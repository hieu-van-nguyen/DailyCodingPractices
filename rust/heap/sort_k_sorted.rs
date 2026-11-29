// This problem was asked by Palantir.
//
// You are given a list of N numbers, in which each number is located at most
// k places away from its sorted position. For example, if k = 1, a given
// element at index 4 might end up at indices 3, 4, or 5.
//
// Come up with an algorithm that sorts this list in O(N log k) time.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;
use std::cmp::Reverse;
use std::collections::BTreeSet;
use std::collections::BinaryHeap;
use std::sync::atomic::{AtomicU64, Ordering as AtomicOrdering};

/// The element that belongs at sorted position i started at most k places away, so it is somewhere in the first
/// i + k + 1 elements. Keep a min-heap holding a sliding window of k + 1 elements. The smallest of the window
/// is guaranteed to be the next element of the sorted output: anything smaller would have to come from later
/// than k places ahead, which the guarantee rules out. Repeatedly: push the next input element and pop the
/// minimum (a combined push-pop that returns the new element at once when it is not larger than the window's
/// minimum), then drain the heap at the end.
///
/// A heap of at most k + 1 elements makes each operation O(log k), so the whole sort is O(N log k), against
/// O(N log N) for an ordinary sort (and O(N) when k = 0).
///
/// Returns a new sorted list. If the input is NOT k-sorted the output is not guaranteed to be sorted.
/// Returns Err for k < 0.
///
/// Time Complexity: O(N log k)
/// Space Complexity: O(k)
pub fn sort_k_sorted<T: Ord + Clone>(values: &[T], k: i32) -> Result<Vec<T>, String> {
    if k < 0 {
        return Err("k must not be negative".to_string());
    }
    let window_size: usize = std::cmp::min(values.len() as i64, k as i64 + 1) as usize;
    let mut initial: Vec<Reverse<T>> = Vec::new();
    for i in 0..window_size {
        initial.push(Reverse(values[i].clone()));
    }
    let mut window: BinaryHeap<Reverse<T>> = BinaryHeap::from(initial);
    let mut result: Vec<T> = Vec::with_capacity(values.len());
    for i in window_size..values.len() {
        let value: T = values[i].clone();
        let new_is_smallest: bool = match window.peek() {
            None => true,
            Some(top) => top.0.cmp(&value) != Ordering::Less,
        };
        if new_is_smallest {
            result.push(value); // the new value is no larger than the window's minimum
        } else {
            let popped: T = window.pop().unwrap().0;
            result.push(popped);
            window.push(Reverse(value));
        }
    }
    while let Some(Reverse(item)) = window.pop() {
        result.push(item);
    }
    Ok(result)
}

/// Convenience wrapper for i32 slices; returns a new sorted vector.
pub fn sort_k_sorted_ints(values: &[i32], k: i32) -> Result<Vec<i32>, String> {
    sort_k_sorted(values, k)
}

/// The smallest k for which `values` is k-sorted: how far an element must travel to reach its place,
/// taking equal elements in their original order (a stable sort decides each element's sorted position).
pub fn max_displacement(values: &[i32]) -> i64 {
    let mut order: Vec<usize> = Vec::new();
    for i in 0..values.len() {
        order.push(i);
    }
    order.sort_by(|a, b| values[*a].cmp(&values[*b])); // stable: ties keep original order
    let mut max: i64 = 0;
    for target in 0..order.len() {
        let d: i64 = (target as i64 - order[target] as i64).abs();
        if d > max {
            max = d;
        }
    }
    max
}

// --- Test Suite ---

static COMPARISONS: AtomicU64 = AtomicU64::new(0);

/// A number that counts every comparison made on it.
#[derive(Clone, Debug)]
struct Counted {
    value: i32,
}

impl PartialEq for Counted {
    fn eq(&self, other: &Counted) -> bool {
        self.value == other.value
    }
}

impl Eq for Counted {}

impl PartialOrd for Counted {
    fn partial_cmp(&self, other: &Counted) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

impl Ord for Counted {
    fn cmp(&self, other: &Counted) -> Ordering {
        COMPARISONS.fetch_add(1, AtomicOrdering::Relaxed);
        self.value.cmp(&other.value)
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

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / ((1u64 << 53) as f64)
    }

    fn shuffle<T>(&mut self, v: &mut [T]) {
        let n: usize = v.len();
        if n < 2 {
            return;
        }
        let mut i: usize = n - 1;
        while i > 0 {
            let j: usize = self.next_int(i + 1);
            v.swap(i, j);
            i -= 1;
        }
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

fn k_sorted_list(rng: &mut Rng, n: usize, k: usize, distinct: bool) -> Vec<i32> {
    let mut pool: Vec<i32> = Vec::new();
    if distinct {
        let mut chosen: BTreeSet<i32> = BTreeSet::new();
        while chosen.len() < n {
            chosen.insert(rng.next_int(10 * n + 10) as i32);
        }
        for v in chosen.iter() {
            pool.push(*v);
        }
    } else {
        for _ in 0..n {
            pool.push(rng.next_int(n / 3 + 2) as i32);
        }
        pool.sort();
    }
    let mut shuffled: Vec<i32> = Vec::new();
    let mut start: usize = 0;
    while start < n {
        let end: usize = std::cmp::min(n, start + k + 1);
        let mut block: Vec<i32> = pool[start..end].to_vec();
        rng.shuffle(&mut block); // within a block of k + 1, nobody moves more than k places
        for v in block {
            shuffled.push(v);
        }
        start += k + 1;
    }
    shuffled
}

fn main() {
    let mut t = Tester { failures: 0 };
    let mut rng = Rng(121);

    let result: Vec<i32> = sort_k_sorted_ints(&[2, 1, 4, 3, 6, 5], 1).unwrap();
    t.check(
        1,
        result == vec![1, 2, 3, 4, 5, 6],
        &format!("the prompt's k = 1 case (each element one place off) | Got: {:?}", result),
    );

    let test_cases: Vec<(Vec<i32>, i32, Vec<i32>)> = vec![
        (vec![], 3, vec![]),
        (vec![5], 0, vec![5]),
        (vec![1, 2, 3], 0, vec![1, 2, 3]),
        (vec![3, 1, 2], 2, vec![1, 2, 3]),
        (vec![3, 2, 1], 5, vec![1, 2, 3]), // k larger than the list: still a full sort
        (vec![2, 1, 2, 1, 3, 3], 1, vec![1, 1, 2, 2, 3, 3]),
        (vec![-1, -3, -2, 0, 5, 4], 1, vec![-3, -2, -1, 0, 4, 5]),
    ];
    let mut number: u32 = 1;
    for test_case in test_cases.iter() {
        number += 1;
        let values: &Vec<i32> = &test_case.0;
        let k: i32 = test_case.1;
        let expected: &Vec<i32> = &test_case.2;
        let got: Vec<i32> = sort_k_sorted_ints(values, k).unwrap();
        t.check(
            number,
            got == *expected,
            &format!("values={:?}, k={} | Expected: {:?}, Got: {:?}", values, k, expected, got),
        );
    }

    number += 1;
    let original: Vec<i32> = vec![2, 1, 4, 3];
    let _ = sort_k_sorted_ints(&original, 1);
    t.check(number, original == vec![2, 1, 4, 3], "the input array is not modified");

    number += 1;
    let negative = sort_k_sorted_ints(&[1, 2], -1);
    t.check(number, negative.is_err(), "negative k is rejected with an error (Java: IllegalArgumentException)");

    number += 1;
    let mut bad: u32 = 0;
    for _round in 0..1000 {
        let n: usize = rng.next_int(41);
        let k: usize = rng.next_int(7);
        let distinct: bool = rng.next_f64() < 0.5;
        let values: Vec<i32> = k_sorted_list(&mut rng, n, k, distinct);
        let mut expected: Vec<i32> = values.clone();
        expected.sort();
        let sorted_result: Result<Vec<i32>, String> = sort_k_sorted_ints(&values, k as i32);
        let sorted_ok: bool = match sorted_result {
            Ok(v) => v == expected,
            Err(_) => false,
        };
        if max_displacement(&values) > k as i64 || !sorted_ok {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!(
            "1000 seeded random k-sorted lists (with and without duplicates) come out exactly sorted | Bad: {}",
            bad
        ),
    );

    number += 1;
    let n: usize = 20_000;
    let k: i32 = 3;
    let raw: Vec<i32> = k_sorted_list(&mut rng, n, k as usize, true);
    let mut counted_values: Vec<Counted> = Vec::new();
    for v in raw.iter() {
        counted_values.push(Counted { value: *v });
    }
    COMPARISONS.store(0, AtomicOrdering::Relaxed);
    let sorted_counted: Vec<Counted> = sort_k_sorted(&counted_values, k).unwrap();
    let used: u64 = COMPARISONS.load(AtomicOrdering::Relaxed);
    let nf: f64 = n as f64;
    let full_sort_bound: f64 = nf * nf.log2();
    let mut expected_raw: Vec<i32> = raw.clone();
    expected_raw.sort();
    let mut sorted_ok: bool = sorted_counted.len() == n;
    let mut i: usize = 0;
    while sorted_ok && i < n {
        sorted_ok = sorted_counted[i].value == expected_raw[i];
        i += 1;
    }
    let used_f: f64 = used as f64;
    let ok: bool = sorted_ok
        && used_f < 5.0 * nf * ((k + 1) as f64).log2() + 10.0 * nf
        && used_f < full_sort_bound / 2.0;
    t.check(
        number,
        ok,
        &format!(
            "N = {}, k = {}: {} comparisons, well under the ~{} an N log N sort needs",
            n, k, used, full_sort_bound as i64
        ),
    );

    number += 1;
    let word_input: Vec<String> = vec![
        "b".to_string(),
        "a".to_string(),
        "d".to_string(),
        "c".to_string(),
    ];
    let words: Vec<String> = sort_k_sorted(&word_input, 1).unwrap();
    let expected_words: Vec<String> = vec![
        "a".to_string(),
        "b".to_string(),
        "c".to_string(),
        "d".to_string(),
    ];
    let huge_k: Vec<i32> = sort_k_sorted_ints(&[2, 1], i32::MAX).unwrap();
    t.check(
        number,
        words == expected_words && huge_k[0] == 1,
        &format!("generic version sorts strings, and a huge k does not overflow | Got: {:?}", words),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
