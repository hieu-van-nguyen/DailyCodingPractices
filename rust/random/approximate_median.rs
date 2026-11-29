// This problem was asked by Dropbox.
//
// Create an algorithm to efficiently compute the approximate median of a list
// of numbers.
//
// More precisely, given an unordered list of N numbers, find an element whose
// rank is between N / 4 and 3 * N / 4, with a high level of certainty, in
// less than O(N) time.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cell::Cell;
use std::time::{SystemTime, UNIX_EPOCH};

/// Small in-file pseudo random generator (splitmix64), standing in for java.util.Random.
pub struct Rng(u64);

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

    /// Uniform-ish integer in [0, bound); bound must be positive.
    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

/// A random-access list whose element reads can be observed (the Java test wraps a list in a
/// counting AbstractList). Reading goes through `get`.
pub trait ListSource {
    type Item;
    fn size(&self) -> usize;
    fn get(&self, index: usize) -> Self::Item;
}

impl<T: Clone> ListSource for Vec<T> {
    type Item = T;

    fn size(&self) -> usize {
        self.len()
    }

    fn get(&self, index: usize) -> T {
        self[index].clone()
    }
}

/// How many random elements to sample so that the sample's median fails to land in the middle half of the data
/// with probability at most `failure_probability`.
///
/// A sample median has rank below N/4 only if at least half the samples (s/2 of s) come from the lowest N/4
/// elements; each sample does so independently with probability 1/4. Hoeffding's inequality bounds that by
/// exp(-2 s (1/4)^2) = exp(-s/8), and the same for the top side, so the total failure chance is at most
/// 2 exp(-s/8). Solving for s gives s >= 8 ln(2 / failureProbability). The bound does not depend on N at
/// all. The result is rounded up to an odd number so the sample has a single middle element.
///
/// The probability must be strictly between 0 and 1 (NaN included), otherwise `Err`.
pub fn sample_size(failure_probability: f64) -> Result<usize, String> {
    if !(failure_probability > 0.0 && failure_probability < 1.0) {
        return Err("failureProbability must be strictly between 0 and 1".to_string());
    }
    let size: usize = (8.0 * (2.0 / failure_probability).ln()).ceil() as usize;
    Ok(if size % 2 == 0 { size + 1 } else { size })
}

fn fresh_rng() -> Rng {
    let seed: u64 = match SystemTime::now().duration_since(UNIX_EPOCH) {
        Ok(d) => d.as_nanos() as u64,
        Err(_) => 12345,
    };
    Rng::new(seed)
}

/// Uses the default failure probability of one in a million and a fresh generator.
pub fn approximate_median_default<L: ListSource>(numbers: &L) -> Result<L::Item, String>
where
    L::Item: Ord + Clone,
{
    let mut rng = fresh_rng();
    approximate_median(numbers, 1e-6, &mut rng)
}

/// Default failure probability of one in a million, with a caller-supplied (e.g. seeded) generator.
pub fn approximate_median_rng<L: ListSource>(numbers: &L, rng: &mut Rng) -> Result<L::Item, String>
where
    L::Item: Ord + Clone,
{
    approximate_median(numbers, 1e-6, rng)
}

/// Pick a fixed number of elements uniformly at random, with replacement, and return the median of that small
/// sample. With the sample size from `sample_size` the returned element's rank is between N/4 and 3N/4
/// with probability at least 1 - failureProbability. For the default of one in a million that is 117 samples:
/// reading 117 elements and sorting them is O(1) in N, i.e. less than O(N), which an exact median (needing a
/// pass over everything) cannot be.
///
/// If the list is no longer than the sample would be, the exact (lower) median is returned instead
/// (sampling would not save anything). The list is never modified. `rng` supplies the random positions
/// (a seeded generator gives reproducible runs). The list must not be empty (`Err`).
///
/// Time Complexity: O(s log s) with s the sample size: independent of N
/// Space Complexity: O(s)
pub fn approximate_median<L: ListSource>(
    numbers: &L,
    failure_probability: f64,
    rng: &mut Rng,
) -> Result<L::Item, String>
where
    L::Item: Ord + Clone,
{
    let n: usize = numbers.size();
    if n == 0 {
        return Err("cannot take the median of an empty list".to_string());
    }
    let size: usize = sample_size(failure_probability)?;
    if n <= size {
        let mut copy: Vec<L::Item> = Vec::new();
        for i in 0..n {
            copy.push(numbers.get(i));
        }
        copy.sort();
        return Ok(copy[(n - 1) / 2].clone());
    }
    let mut sample: Vec<L::Item> = Vec::new();
    for _ in 0..size {
        let idx: usize = rng.next_int(n);
        sample.push(numbers.get(idx));
    }
    sample.sort();
    Ok(sample[size / 2].clone())
}

/// The positions (1-based, in sorted order) that `value` can occupy: from (count of smaller elements + 1)
/// to (count of elements <= value), returned as (low, high). With ties an element covers several ranks; it
/// counts as "in the middle half" if any of them is.
pub fn rank_range<T: Ord>(numbers: &[T], value: &T) -> (usize, usize) {
    let mut smaller: usize = 0;
    let mut at_most: usize = 0;
    for x in numbers.iter() {
        if x < value {
            smaller += 1;
        }
        if x <= value {
            at_most += 1;
        }
    }
    (smaller + 1, at_most)
}

/// True if some rank of `value` lies in [N/4, 3N/4].
pub fn is_approximate_median<T: Ord>(numbers: &[T], value: &T) -> bool {
    let (low, high) = rank_range(numbers, value);
    let n: usize = numbers.len();
    (low as f64) <= ((3 * n) as f64) / 4.0 && (high as f64) >= (n as f64) / 4.0
}

// --- Test Suite ---

/// Wraps a list and counts how many elements are read through `get`.
struct CountingList {
    data: Vec<i32>,
    reads: Cell<usize>,
}

impl CountingList {
    fn new(data: Vec<i32>) -> CountingList {
        CountingList {
            data: data,
            reads: Cell::new(0),
        }
    }
}

impl ListSource for CountingList {
    type Item = i32;

    fn size(&self) -> usize {
        self.data.len()
    }

    fn get(&self, index: usize) -> i32 {
        self.reads.set(self.reads.get() + 1);
        self.data[index]
    }
}

fn range(n: usize) -> Vec<i32> {
    let mut list: Vec<i32> = Vec::with_capacity(n);
    for i in 0..n {
        list.push(i as i32);
    }
    list
}

fn shuffle(list: &mut Vec<i32>, rng: &mut Rng) {
    let n: usize = list.len();
    let mut i: usize = n;
    while i > 1 {
        i -= 1;
        let j: usize = rng.next_int(i + 1);
        list.swap(i, j);
    }
}

struct Tester {
    failures: u32,
}

impl Tester {
    fn check(&mut self, number: u32, ok: bool, description: &str) {
        println!(
            "Test {}: {} | {}",
            number,
            if ok { "PASS" } else { "FAIL" },
            description
        );
        if !ok {
            self.failures += 1;
        }
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let ps: Vec<f64> = vec![0.5, 0.1, 1e-3, 1e-6, 1e-12];
    let mut sizes: Vec<usize> = Vec::new();
    let mut sorted_odd = true;
    for &p in ps.iter() {
        sizes.push(sample_size(p).unwrap_or(0));
    }
    for i in 0..sizes.len() {
        sorted_odd = sorted_odd && sizes[i] % 2 == 1 && (i == 0 || sizes[i - 1] <= sizes[i]);
    }
    t.check(
        1,
        sizes[3] == 117 && sorted_odd,
        &format!(
            "the sample size grows slowly as the allowed failure shrinks (odd, 117 for one in a million) | Got: {:?}",
            sizes
        ),
    );

    let l5: Vec<i32> = vec![5];
    let l312: Vec<i32> = vec![3, 1, 2];
    let l4132: Vec<i32> = vec![4, 1, 3, 2];
    t.check(
        2,
        approximate_median_default(&l5) == Ok(5)
            && approximate_median_default(&l312) == Ok(2)
            && approximate_median_default(&l4132) == Ok(2),
        "short lists get the exact (lower) median",
    );

    let empty: Vec<i32> = Vec::new();
    let raised = approximate_median_default(&empty).is_err();
    t.check(3, raised, "an empty list returns Err (IllegalArgumentException in Java)");

    let mut errors: Vec<f64> = Vec::new();
    let bad_ps: Vec<f64> = vec![0.0, 1.0, -0.5, 2.0, f64::NAN];
    for &p in bad_ps.iter() {
        if sample_size(p).is_ok() {
            errors.push(p);
        }
    }
    t.check(
        4,
        errors.is_empty(),
        &format!(
            "a failure probability outside (0, 1) returns Err | Accepted: {:?}",
            errors
        ),
    );

    let mut rng = Rng::new(134);
    let mut numbers: Vec<i32> = range(10_000);
    shuffle(&mut numbers, &mut rng);
    let original: Vec<i32> = numbers.clone();
    let mut misses5: u32 = 0;
    for _ in 0..2000 {
        let m: i32 = approximate_median_rng(&numbers, &mut rng).unwrap_or(-1);
        if !is_approximate_median(&numbers, &m) {
            misses5 += 1;
        }
    }
    t.check(
        5,
        misses5 == 0 && numbers == original,
        &format!(
            "2000 seeded runs on 10000 numbers at the default 1e-6 failure rate: every answer has a rank in [N/4, 3N/4] ({} misses), and the list is untouched",
            misses5
        ),
    );

    // A loose guarantee (failure up to 20%) really does fail sometimes, but never more often than promised.
    let loose: f64 = 0.2;
    let trials: u32 = 4000;
    let mut misses: u32 = 0;
    for _ in 0..trials {
        let m: i32 = approximate_median(&numbers, loose, &mut rng).unwrap_or(-1);
        if !is_approximate_median(&numbers, &m) {
            misses += 1;
        }
    }
    let miss_rate: f64 = (misses as f64) / (trials as f64);
    t.check(
        6,
        miss_rate <= loose,
        &format!(
            "with the failure bound loosened to {} ({} samples) the measured miss rate {:.4} stays within the promised bound",
            loose,
            sample_size(loose).unwrap_or(0),
            miss_rate
        ),
    );

    let small = CountingList::new(range(10_000));
    let large = CountingList::new(range(2_000_000));
    let _ = approximate_median_rng(&small, &mut rng);
    let _ = approximate_median_rng(&large, &mut rng);
    t.check(
        7,
        small.reads.get() == large.reads.get() && large.reads.get() == sample_size(1e-6).unwrap_or(0),
        &format!(
            "the number of elements read does not depend on N: {} reads for 10000 elements and {} for 2 million",
            small.reads.get(),
            large.reads.get()
        ),
    );

    let mut skewed: Vec<i32> = vec![0; 9_000];
    for v in 1..1_001 {
        skewed.push(v as i32);
    }
    shuffle(&mut skewed, &mut rng);
    let mut ok = true;
    for _ in 0..300 {
        let m: i32 = approximate_median_rng(&skewed, &mut rng).unwrap_or(-1);
        ok = ok && is_approximate_median(&skewed, &m);
    }
    t.check(
        8,
        ok,
        "heavily duplicated data (90% zeros): the value returned still occupies a rank in the middle half",
    );

    let sorted_input: Vec<i32> = range(100_000);
    ok = true;
    for _ in 0..300 {
        let m: i32 = approximate_median_rng(&sorted_input, &mut rng).unwrap_or(-1);
        ok = ok && is_approximate_median(&sorted_input, &m);
    }
    t.check(
        9,
        ok,
        "already-sorted input works as well (the sampling is random, not positional)",
    );

    let ties: Vec<i32> = vec![1, 2, 2, 2, 5];
    let eight: Vec<i32> = range(8);
    ok = rank_range(&ties, &2) == (2, 4)
        && !is_approximate_median(&eight, &0)
        && is_approximate_median(&eight, &3);
    t.check(
        10,
        ok,
        "the rank helpers: a tied value spans ranks 2-4, and the minimum of 8 numbers (rank 1 < N/4 = 2) is not an approximate median",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
