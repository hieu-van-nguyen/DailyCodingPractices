// This problem was asked by Microsoft.
//
// Given an array of numbers arr and a window of size k, print out the median of each window of size k starting from the left and moving right by one position each time.
//
// For example, given the following array and k = 3:
//
// [-1, 5, 13, 8, 2, 3, 3, 1]
// Your function should print out the following:
//
// 5 <- median of [-1, 5, 13]
// 8 <- median of [5, 13, 8]
// 8 <- median of [13, 8, 2]
// 3 <- median of [8, 2, 3]
// 3 <- median of [2, 3, 3]
// 3 <- median of [3, 3, 1]
// Recall that the median of an even-sized list is the average of the two middle numbers.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;
use std::cmp::Reverse;
use std::collections::{BinaryHeap, HashMap};

/// f64 wrapper with a total order (NaN is rejected before values reach a heap).
#[derive(Clone, Copy, PartialEq)]
struct F(f64);

impl Eq for F {}

impl PartialOrd for F {
    fn partial_cmp(&self, other: &F) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

impl Ord for F {
    fn cmp(&self, other: &F) -> Ordering {
        self.0.partial_cmp(&other.0).unwrap()
    }
}

/// Mutable state of the two-heap window (heaps, lazy-delete counters and live sizes).
struct Window {
    low: BinaryHeap<F>,           // max-heap: smaller half
    high: BinaryHeap<Reverse<F>>, // min-heap: larger half
    delayed: HashMap<u64, i32>,   // keyed by f64 bit pattern (-0.0 is normalised to 0.0 beforehand)
    low_size: usize,
    high_size: usize,
}

impl Window {
    fn new() -> Window {
        Window {
            low: BinaryHeap::new(),
            high: BinaryHeap::new(),
            delayed: HashMap::new(),
            low_size: 0,
            high_size: 0,
        }
    }

    fn prune_low(&mut self) {
        loop {
            let top: f64 = match self.low.peek() {
                Some(x) => x.0,
                None => break,
            };
            let key: u64 = top.to_bits();
            let cnt: i32 = match self.delayed.get(&key) {
                Some(c) => *c,
                None => 0,
            };
            if cnt > 0 {
                self.delayed.insert(key, cnt - 1);
                self.low.pop();
            } else {
                break;
            }
        }
    }

    fn prune_high(&mut self) {
        loop {
            let top: f64 = match self.high.peek() {
                Some(x) => (x.0).0,
                None => break,
            };
            let key: u64 = top.to_bits();
            let cnt: i32 = match self.delayed.get(&key) {
                Some(c) => *c,
                None => 0,
            };
            if cnt > 0 {
                self.delayed.insert(key, cnt - 1);
                self.high.pop();
            } else {
                break;
            }
        }
    }

    fn rebalance(&mut self) {
        if self.low_size > self.high_size + 1 {
            let v: F = self.low.pop().unwrap();
            self.high.push(Reverse(v));
            self.low_size -= 1;
            self.high_size += 1;
            self.prune_low();
        } else if self.low_size < self.high_size {
            let Reverse(v) = self.high.pop().unwrap();
            self.low.push(v);
            self.high_size -= 1;
            self.low_size += 1;
            self.prune_high();
        }
    }

    fn add(&mut self, value: f64) {
        let goes_low: bool = match self.low.peek() {
            None => true,
            Some(x) => value <= x.0,
        };
        if goes_low {
            self.low.push(F(value));
            self.low_size += 1;
        } else {
            self.high.push(Reverse(F(value)));
            self.high_size += 1;
        }
        self.rebalance();
    }

    fn remove(&mut self, value: f64) {
        *self.delayed.entry(value.to_bits()).or_insert(0) += 1;
        let low_top: f64 = self.low.peek().unwrap().0;
        if value <= low_top {
            self.low_size -= 1;
            if value == low_top {
                self.prune_low();
            }
        } else {
            self.high_size -= 1;
            let mut same_as_top = false;
            if let Some(x) = self.high.peek() {
                if value == (x.0).0 {
                    same_as_top = true;
                }
            }
            if same_as_top {
                self.prune_high();
            }
        }
        self.rebalance();
    }

    fn median(&self, k: usize) -> f64 {
        let low_top: f64 = self.low.peek().unwrap().0;
        if k % 2 == 1 {
            low_top
        } else {
            let high_top: f64 = (self.high.peek().unwrap().0).0;
            (low_top + high_top) / 2.0
        }
    }
}

/// Two heaps hold the current window: `low` is a max-heap with the smaller half and `high` a
/// min-heap with the larger half, kept so that low has either as many items as high or one more. The median
/// is then low's top (odd k) or the average of both tops (even k). Sliding the window by one adds the new
/// element to the right heap, removes the old one and rebalances. Removing from the middle of a heap is
/// O(k), so removal is LAZY: the outgoing value is only recorded in a `delayed` counter and its stale
/// entry is discarded when it reaches the top of its heap; the heap sizes that matter are tracked separately
/// as counts of live (non-delayed) items. Each element is pushed and popped at most once.
///
/// Returns the vector of medians as f64 (an odd-size window gives the element itself, an even-size one
/// the average of the two middle values). k must be positive (`Err` otherwise);
/// if k is larger than the array the result is empty. NaN values are rejected with `Err`
/// (they have no order); -0.0 is treated as 0.0.
///
/// Time Complexity: O(n log k)
/// Space Complexity: O(k) live items, plus stale entries awaiting removal
pub fn sliding_window_medians(arr: &[f64], k: i32) -> Result<Vec<f64>, String> {
    if k < 1 {
        return Err("k must be a positive integer".to_string());
    }
    let n: usize = arr.len();
    let mut values: Vec<f64> = Vec::with_capacity(n);
    for i in 0..n {
        if arr[i].is_nan() {
            return Err("values must not be NaN".to_string());
        }
        values.push(arr[i] + 0.0); // turns -0.0 into 0.0 so equal values hash and compare alike
    }
    let kk: usize = k as usize;
    if kk > n {
        return Ok(Vec::new());
    }

    let mut w = Window::new();
    for i in 0..kk {
        w.add(values[i]);
    }
    let mut result: Vec<f64> = vec![0.0; n - kk + 1];
    result[0] = w.median(kk);
    for i in kk..n {
        w.add(values[i]);
        w.remove(values[i - kk]);
        result[i - kk + 1] = w.median(kk);
    }
    Ok(result)
}

/// Convenience variant for i32 slices.
pub fn sliding_window_medians_int(arr: &[i32], k: i32) -> Result<Vec<f64>, String> {
    let mut values: Vec<f64> = Vec::with_capacity(arr.len());
    for i in 0..arr.len() {
        values.push(arr[i] as f64);
    }
    sliding_window_medians(&values, k)
}

fn show(value: f64) -> String {
    if value.fract() == 0.0 && value.abs() < 1e15 {
        format!("{}", value as i64)
    } else {
        format!("{:?}", value)
    }
}

fn show_window(arr: &[f64], start: usize, k: usize) -> String {
    let mut sb = String::from("[");
    for i in start..(start + k) {
        if i > start {
            sb.push_str(", ");
        }
        sb.push_str(&show(arr[i]));
    }
    sb.push(']');
    sb
}

/// Build the text printed for each median with the window it belongs to, as in the prompt (one line per
/// window, each ending in a newline).
pub fn format_window_medians(arr: &[f64], k: i32) -> Result<String, String> {
    let medians: Vec<f64> = sliding_window_medians(arr, k)?;
    let kk: usize = k as usize;
    let mut out = String::new();
    for start in 0..medians.len() {
        out.push_str(&format!("{} <- median of {}\n", show(medians[start]), show_window(arr, start, kk)));
    }
    Ok(out)
}

/// Print each median with the window it belongs to, as in the prompt.
pub fn print_window_medians(arr: &[f64], k: i32) -> Result<(), String> {
    let text: String = format_window_medians(arr, k)?;
    print!("{}", text);
    Ok(())
}

pub fn print_window_medians_int(arr: &[i32], k: i32) -> Result<(), String> {
    let mut values: Vec<f64> = Vec::with_capacity(arr.len());
    for i in 0..arr.len() {
        values.push(arr[i] as f64);
    }
    print_window_medians(&values, k)
}

/// Independent oracle: sort every window.
pub fn sliding_window_medians_by_sorting(arr: &[f64], k: usize) -> Vec<f64> {
    let count: usize = if arr.len() >= k { arr.len() - k + 1 } else { 0 };
    let mut result: Vec<f64> = Vec::with_capacity(count);
    for start in 0..count {
        let mut window: Vec<f64> = arr[start..start + k].to_vec();
        window.sort_by(|a, b| a.partial_cmp(b).unwrap());
        if k % 2 == 1 {
            result.push(window[k / 2]);
        } else {
            result.push((window[k / 2 - 1] + window[k / 2]) / 2.0);
        }
    }
    result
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

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / ((1u64 << 53) as f64)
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

/// Numeric (not bitwise) equality, so 0.0 and -0.0 compare equal as they do in Python.
fn same_values(a: &[f64], b: &[f64]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    for i in 0..a.len() {
        if a[i] != b[i] {
            return false;
        }
    }
    true
}

fn rejects(values: &[f64], k: i32) -> bool {
    sliding_window_medians(values, k).is_err()
}

fn main() {
    let mut t = Tester { failures: 0 };

    let arr: Vec<i32> = vec![-1, 5, 13, 8, 2, 3, 3, 1];
    let result: Vec<f64> = sliding_window_medians_int(&arr, 3).unwrap();
    t.check(
        1,
        same_values(&result, &[5.0, 8.0, 8.0, 3.0, 3.0, 3.0]),
        &format!("prompt example, k=3 | Expected: [5, 8, 8, 3, 3, 3], Got: {:?}", result),
    );

    // The Java test captures System.out; here the same text is built by format_window_medians, which
    // print_window_medians prints verbatim.
    let arr_f: Vec<f64> = arr.iter().map(|x| *x as f64).collect();
    let printed: String = format_window_medians(&arr_f, 3).unwrap();
    let expected_output: String = String::from(
        "5 <- median of [-1, 5, 13]\n8 <- median of [5, 13, 8]\n8 <- median of [13, 8, 2]\n3 <- median of [8, 2, 3]\n3 <- median of [2, 3, 3]\n3 <- median of [3, 3, 1]\n",
    );
    t.check(2, printed == expected_output, "the printed output matches the prompt line by line");

    let max_i: f64 = i32::MAX as f64;
    let values: Vec<Vec<f64>> = vec![
        vec![1.0, 2.0, 3.0, 4.0],
        vec![1.0, 2.0, 3.0, 4.0],
        vec![5.0],
        vec![4.0, 4.0, 4.0, 4.0],
        vec![1.0, 2.0],
        Vec::new(),
        vec![max_i, max_i],
        vec![1.0, 3.0, -1.0, -3.0, 5.0, 3.0, 6.0, 7.0],
    ];
    let ks: Vec<i32> = vec![2, 4, 1, 2, 3, 1, 2, 3];
    let expecteds: Vec<Vec<f64>> = vec![
        vec![1.5, 2.5, 3.5],
        vec![2.5],
        vec![5.0],
        vec![4.0, 4.0, 4.0],
        Vec::new(),
        Vec::new(),
        vec![max_i],
        vec![1.0, -1.0, -1.0, 3.0, 5.0, 6.0],
    ];
    let mut number: u32 = 2;
    for i in 0..values.len() {
        number += 1;
        let got: Vec<f64> = sliding_window_medians(&values[i], ks[i]).unwrap();
        let oracle: Vec<f64> = sliding_window_medians_by_sorting(&values[i], ks[i] as usize);
        t.check(
            number,
            same_values(&got, &expecteds[i]) && same_values(&expecteds[i], &oracle),
            &format!(
                "{:?}, k={} | Expected: {:?}, Got: {:?}",
                values[i], ks[i], expecteds[i], got
            ),
        );
    }

    // The Python test also feeds non-integer / non-numeric k; Rust's type system rules those out, so the
    // nearest meaningful cases are k below 1 (including i32::MIN) and NaN values.
    number += 1;
    let all_rejected: bool = rejects(&[1.0, 2.0, 3.0], 0)
        && rejects(&[1.0, 2.0, 3.0], -2)
        && rejects(&[1.0, 2.0, 3.0], i32::MIN)
        && rejects(&[1.0, f64::NAN, 3.0], 2);
    t.check(number, all_rejected, "k below 1 (and NaN values) are rejected with Err");

    number += 1;
    let mut rng = Rng::new(183);
    let mut bad: u32 = 0;
    for _round in 0..2000 {
        let len: usize = rng.next_int(26) as usize;
        let mut v: Vec<f64> = Vec::with_capacity(len);
        for _i in 0..len {
            v.push(rng.next_int(13) as f64 - 6.0);
        }
        let k: i32 = 1 + rng.next_int(8) as i32;
        let got: Vec<f64> = sliding_window_medians(&v, k).unwrap();
        let want: Vec<f64> = sliding_window_medians_by_sorting(&v, k as usize);
        if !same_values(&got, &want) {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("2000 seeded random arrays (many duplicate values) match sorting each window | Bad: {}", bad),
    );

    number += 1;
    let mut floats: Vec<f64> = Vec::with_capacity(300);
    for _i in 0..300 {
        floats.push(rng.next_f64() * 200.0 - 100.0);
    }
    let mut ok: bool = true;
    let window_sizes: Vec<i32> = vec![1, 2, 5, 50, 299, 300];
    for k in window_sizes.iter() {
        let got: Vec<f64> = sliding_window_medians(&floats, *k).unwrap();
        let want: Vec<f64> = sliding_window_medians_by_sorting(&floats, *k as usize);
        ok = ok && same_values(&got, &want);
    }
    t.check(number, ok, "floats, window sizes from 1 to the whole array");

    number += 1;
    let n: usize = 100_000;
    let mut big: Vec<i32> = vec![0; n];
    let mut big_as_double: Vec<f64> = vec![0.0; n];
    for i in 0..n {
        big[i] = (((i as i64) * 7919) % 10007) as i32;
        big_as_double[i] = big[i] as f64;
    }
    let big_result: Vec<f64> = sliding_window_medians_int(&big, 1001).unwrap();
    let first_window: Vec<f64> = sliding_window_medians_by_sorting(&big_as_double[0..1001], 1001);
    let last_window: Vec<f64> = sliding_window_medians_by_sorting(&big_as_double[(n - 1001)..n], 1001);
    t.check(
        number,
        big_result.len() == n - 1000
            && big_result[0] == first_window[0]
            && big_result[big_result.len() - 1] == last_window[0],
        &format!(
            "{} elements with a window of 1001 in O(n log k) (first and last windows checked)",
            n
        ),
    );

    // Extra (Java): -0.0 and 0.0 are the same value, and a huge k simply gives no windows.
    number += 1;
    let zeros: Vec<f64> = sliding_window_medians(&[-0.0, 0.0, -0.0, 1.0], 2).unwrap();
    let huge_k: Vec<f64> = sliding_window_medians(&[1.0, 2.0, 3.0], i32::MAX).unwrap();
    t.check(
        number,
        same_values(&zeros, &[0.0, 0.0, 0.5]) && huge_k.is_empty(),
        "-0.0 equals 0.0 in the lazy-deletion bookkeeping; k larger than the array gives no medians",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
