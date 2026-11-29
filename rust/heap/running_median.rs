// This problem was asked by Microsoft.
//
// Compute the running median of a sequence of numbers. That is, given a
// stream of numbers, print out the median of the list so far on each new
// element.
//
// Recall that the median of an even-numbered list is the average of the
// two middle numbers.
//
// For example, given the sequence [2, 1, 5, 7, 2, 0, 5], your algorithm
// should print out:
//
// 2
// 1.5
// 2
// 3.5
// 2
// 2
// 2

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Reverse;
use std::collections::BinaryHeap;

/// Small splitmix64 generator (no `rand` crate available).
struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

/// Max-heap of the smaller half (never smaller than the larger half) and min-heap of the larger half.
/// `Reverse` is used instead of negating values, so i32::MIN is safe.
pub struct RunningMedian {
    low: BinaryHeap<i32>,
    high: BinaryHeap<Reverse<i32>>,
}

impl RunningMedian {
    pub fn new() -> RunningMedian {
        RunningMedian {
            low: BinaryHeap::new(),
            high: BinaryHeap::new(),
        }
    }

    /// Pushes the number through the lower half into the upper half, then moves one element back if the upper half
    /// became larger, so the lower half always holds the same number of elements as the upper half or one more.
    ///
    /// Time Complexity: O(log n) per insertion
    /// Space Complexity: O(n) total across all insertions
    pub fn insert(&mut self, num: i32) {
        self.low.push(num);
        let moved = self.low.pop().unwrap();
        self.high.push(Reverse(moved));

        if self.high.len() > self.low.len() {
            let Reverse(back) = self.high.pop().unwrap();
            self.low.push(back);
        }
    }

    /// Median of everything inserted so far: the middle element, or the average of the two middle elements for an
    /// even count (a whole-valued f64 such as 2.0 where Python returns the int 2). Returns Err when nothing was
    /// inserted (Java NoSuchElementException, Python IndexError).
    ///
    /// Time Complexity: O(1)
    pub fn median(&self) -> Result<f64, String> {
        if self.low.is_empty() {
            return Err("no numbers inserted yet".to_string());
        }
        let low_top: i32 = *self.low.peek().unwrap();
        if self.low.len() > self.high.len() {
            return Ok(low_top as f64);
        }
        let high_top: i32 = match self.high.peek() {
            Some(Reverse(v)) => *v,
            None => return Err("no numbers inserted yet".to_string()),
        };
        let total: i64 = low_top as i64 + high_top as i64;
        Ok(total as f64 / 2.0)
    }
}

pub fn running_medians(stream: &[i32]) -> Vec<f64> {
    let mut rm = RunningMedian::new();
    let mut medians: Vec<f64> = Vec::new();
    for &x in stream.iter() {
        rm.insert(x);
        medians.push(rm.median().unwrap());
    }
    medians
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

fn main() {
    let mut t = Tester { failures: 0 };

    let streams: Vec<Vec<i32>> = vec![vec![2, 1, 5, 7, 2, 0, 5], vec![5], vec![1, 2], vec![3, 1, 2]];
    let expecteds: Vec<Vec<f64>> = vec![
        vec![2.0, 1.5, 2.0, 3.5, 2.0, 2.0, 2.0],
        vec![5.0],
        vec![1.0, 1.5],
        vec![3.0, 2.0, 2.0],
    ];
    let mut number: u32 = 0;
    for i in 0..streams.len() {
        number += 1;
        let result = running_medians(&streams[i]);
        // The Python test also compares int-vs-float types; here values are compared exactly (halves are
        // exactly representable in an f64).
        t.check(
            number,
            result == expecteds[i],
            &format!("Input: {:?} | Expected: {:?}, Got: {:?}", streams[i], expecteds[i], result),
        );
    }

    number += 1;
    let empty_fails = RunningMedian::new().median().is_err();
    t.check(number, empty_fails, "median() with nothing inserted returns an error (NoSuchElementException)");

    number += 1;
    let extremes = running_medians(&[i32::MIN, i32::MAX, i32::MAX, i32::MIN]);
    let expected_extremes: Vec<f64> = vec![i32::MIN as f64, -0.5, i32::MAX as f64, -0.5];
    t.check(
        number,
        extremes == expected_extremes,
        &format!("extreme int values neither overflow nor mis-order | Got: {:?}", extremes),
    );

    number += 1;
    let mut rng = Rng(33);
    let mut bad: i32 = 0;
    for _round in 0..300 {
        let n = 1 + rng.next_int(40);
        let mut stream: Vec<i32> = Vec::new();
        for _i in 0..n {
            stream.push(rng.next_int(41) as i32 - 20);
        }
        let result = running_medians(&stream);
        for i in 0..stream.len() {
            let mut prefix: Vec<i32> = stream[..i + 1].to_vec();
            prefix.sort();
            let len = prefix.len();
            let expected: f64 = if len % 2 == 1 {
                prefix[len / 2] as f64
            } else {
                (prefix[len / 2 - 1] + prefix[len / 2]) as f64 / 2.0
            };
            if result[i] != expected {
                bad += 1;
            }
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("300 seeded random streams match sorting every prefix | Mismatches: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
