// This problem was asked by Two Sigma.
//
// You're tracking stock price at a given instance of time. Implement an API with the following functions: add(), update(), remove(), which adds/updates/removes a datapoint for the stock price you are tracking. The data is given as (timestamp, price), where timestamp is specified in unix epoch time.
//
// Also, provide max(), min(), and average() functions that give the max/min/average of all values seen thus far

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::{Ordering, Reverse};
use std::collections::{BinaryHeap, HashMap};

/// A heap entry ordered by (price, timestamp).
#[derive(Debug, Clone, Copy)]
struct Entry {
    price: f64,
    timestamp: i64,
}

impl PartialEq for Entry {
    fn eq(&self, other: &Entry) -> bool {
        self.cmp(other) == Ordering::Equal
    }
}

impl Eq for Entry {}

impl PartialOrd for Entry {
    fn partial_cmp(&self, other: &Entry) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

impl Ord for Entry {
    fn cmp(&self, other: &Entry) -> Ordering {
        self.price
            .total_cmp(&other.price)
            .then(self.timestamp.cmp(&other.timestamp))
    }
}

/// Converts a finite price to an exact fixed-point integer in units of 2^-64 (the Java used a BigDecimal built
/// from the exact binary value of the double). Every double that is a multiple of 2^-64 and below 2^49 in
/// magnitude is represented exactly, which covers all realistic prices; anything else is rejected with `Err`
/// rather than silently rounded.
fn to_fixed(price: f64) -> Result<i128, String> {
    let bits: u64 = price.to_bits();
    let negative: bool = (bits >> 63) != 0;
    let exp_bits: i64 = ((bits >> 52) & 0x7ff) as i64;
    let frac: u64 = bits & 0x000f_ffff_ffff_ffff_u64;
    if exp_bits == 0 && frac == 0 {
        return Ok(0);
    }
    let (m, e): (u64, i64) = if exp_bits == 0 {
        (frac, 1)
    } else {
        (frac | (1u64 << 52), exp_bits)
    };
    // value = m * 2^(e - 1075); in units of 2^-64 that is m * 2^(e - 1011)
    let shift: i64 = e - 1011;
    let magnitude: i128 = if shift >= 0 {
        if shift > 60 {
            return Err(format!("price {} is too large for the exact running sum", price));
        }
        (m as i128) << (shift as u32)
    } else {
        let right: i64 = -shift;
        if right >= 64 || (m.trailing_zeros() as i64) < right {
            return Err(format!("price {} is not a multiple of 2^-64", price));
        }
        (m >> (right as u32)) as i128
    };
    Ok(if negative { -magnitude } else { magnitude })
}

/// Sum / count rounded once to the nearest double. `sum` is in units of 2^-64.
fn exact_average(sum: i128, count: i64) -> f64 {
    if sum == 0 {
        return 0.0;
    }
    let negative: bool = sum < 0;
    let mag: u128 = sum.unsigned_abs();
    let shift: u32 = mag.leading_zeros().saturating_sub(2);
    let shifted: u128 = mag << shift;
    let n: u128 = count as u128;
    let mut q: u128 = shifted / n;
    let r: u128 = shifted % n;
    if r != 0 {
        q |= 1; // sticky bit: q has far more than 55 significant bits
    }
    let f: f64 = q as f64; // integer -> float conversion rounds to nearest, ties to even
    let e: u64 = 64 + shift as u64; // at most 64 + 125, a normal power of two
    let scale: f64 = f64::from_bits((1023u64 - e) << 52); // 2^-e
    let v: f64 = f * scale;
    if negative {
        -v
    } else {
        v
    }
}

/// Datapoints live in a map timestamp -> price, together with a running exact sum (a fixed-point integer built
/// from the exact binary value of each double, so repeated add/remove never drifts the way a double total would)
/// and a count. average() is therefore O(1). max() and min() use a max-heap and a min-heap of (price, timestamp)
/// entries with lazy deletion: update and remove do not search the heaps; an entry is simply ignored, and
/// popped, when it surfaces on top while the map no longer holds that exact (timestamp, price). Each entry is
/// popped at most once, so every operation is O(log n) amortised.
///
/// "All values seen thus far" is read as the datapoints currently held: an updated point counts with its new
/// price, and a removed point no longer counts. max, min and average return `None` when there are none. add on
/// an existing timestamp returns `Err` (use update); update or remove on an unknown timestamp returns `Err`.
/// Prices must be finite numbers (NaN and infinities return `Err`).
///
/// Time Complexity: add, update, remove O(log n); max, min O(log n) amortised; average O(1)
/// Space Complexity: O(n + number of updates) until stale heap entries are purged
pub struct StockPriceTracker {
    prices: HashMap<i64, (f64, i128)>,
    max_heap: BinaryHeap<Entry>,
    min_heap: BinaryHeap<Reverse<Entry>>,
    total: i128,
}

impl StockPriceTracker {
    pub fn new() -> StockPriceTracker {
        StockPriceTracker {
            prices: HashMap::new(),
            max_heap: BinaryHeap::new(),
            min_heap: BinaryHeap::new(),
            total: 0,
        }
    }

    fn check_price(price: f64) -> Result<(), String> {
        if price.is_nan() || price.is_infinite() {
            return Err(format!("price must be a finite number, got {}", price));
        }
        Ok(())
    }

    fn push(&mut self, timestamp: i64, price: f64) {
        let entry = Entry { price, timestamp };
        self.max_heap.push(entry);
        self.min_heap.push(Reverse(entry));
    }

    pub fn add(&mut self, timestamp: i64, price: f64) -> Result<(), String> {
        StockPriceTracker::check_price(price)?;
        if self.prices.contains_key(&timestamp) {
            return Err(format!("timestamp {} already has a price; use update", timestamp));
        }
        let fixed: i128 = to_fixed(price)?;
        self.prices.insert(timestamp, (price, fixed));
        self.total += fixed;
        self.push(timestamp, price);
        Ok(())
    }

    pub fn update(&mut self, timestamp: i64, price: f64) -> Result<(), String> {
        StockPriceTracker::check_price(price)?;
        let (old_price, old_fixed): (f64, i128) = match self.prices.get(&timestamp) {
            Some(&(p, f)) => (p, f),
            None => return Err(format!("unknown timestamp {}", timestamp)),
        };
        let fixed: i128 = to_fixed(price)?;
        self.total = self.total + fixed - old_fixed;
        self.prices.insert(timestamp, (price, fixed));
        if price != old_price {
            self.push(timestamp, price);
        }
        Ok(())
    }

    pub fn remove(&mut self, timestamp: i64) -> Result<(), String> {
        match self.prices.remove(&timestamp) {
            Some((_, fixed)) => {
                self.total -= fixed;
                Ok(())
            }
            None => Err(format!("unknown timestamp {}", timestamp)),
        }
    }

    fn is_live(&self, entry: &Entry) -> bool {
        match self.prices.get(&entry.timestamp) {
            Some(&(p, _)) => p == entry.price,
            None => false,
        }
    }

    /// Highest current price, or `None` when the tracker is empty.
    pub fn max(&mut self) -> Option<f64> {
        loop {
            let top: Entry = match self.max_heap.peek() {
                Some(e) => *e,
                None => return None,
            };
            if self.is_live(&top) {
                return Some(top.price);
            }
            self.max_heap.pop();
        }
    }

    /// Lowest current price, or `None` when the tracker is empty.
    pub fn min(&mut self) -> Option<f64> {
        loop {
            let top: Entry = match self.min_heap.peek() {
                Some(r) => r.0,
                None => return None,
            };
            if self.is_live(&top) {
                return Some(top.price);
            }
            self.min_heap.pop();
        }
    }

    /// Average of the current prices (exact sum, one final rounding to double), or `None` when empty.
    pub fn average(&self) -> Option<f64> {
        if self.prices.is_empty() {
            None
        } else {
            Some(exact_average(self.total, self.prices.len() as i64))
        }
    }

    pub fn size(&self) -> usize {
        self.prices.len()
    }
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

    fn next_bool(&mut self) -> bool {
        (self.next_u64() >> 63) == 1
    }

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / 9007199254740992.0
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

    let mut tracker = StockPriceTracker::new();
    let mut ok: bool = tracker.max().is_none()
        && tracker.min().is_none()
        && tracker.average().is_none()
        && tracker.size() == 0;
    t.check(1, ok, "an empty tracker has no max, min or average");

    let _ = tracker.add(1600000000, 100.0);
    let _ = tracker.add(1600000060, 105.5);
    let _ = tracker.add(1600000120, 98.25);
    let avg2: f64 = tracker.average().unwrap_or(0.0);
    ok = tracker.max() == Some(105.5)
        && tracker.min() == Some(98.25)
        && (avg2 - (100.0 + 105.5 + 98.25) / 3.0).abs() < 1e-12;
    t.check(
        2,
        ok,
        &format!("three datapoints: max 105.5, min 98.25, average {:.4}", avg2),
    );

    let _ = tracker.update(1600000060, 90.0);
    let avg3: f64 = tracker.average().unwrap_or(0.0);
    ok = tracker.max() == Some(100.0)
        && tracker.min() == Some(90.0)
        && (avg3 - (100.0 + 90.0 + 98.25) / 3.0).abs() < 1e-12;
    let max3 = tracker.max();
    let min3 = tracker.min();
    t.check(
        3,
        ok,
        &format!(
            "updating the old maximum down to 90 moves max to 100 and min to 90 | Got: {:?}, {:?}",
            max3, min3
        ),
    );

    let _ = tracker.remove(1600000000);
    ok = tracker.max() == Some(98.25) && tracker.min() == Some(90.0) && tracker.size() == 2;
    let max4 = tracker.max();
    t.check(
        4,
        ok,
        &format!("removing the 100 datapoint leaves max 98.25 | Got: {:?}", max4),
    );

    let _ = tracker.update(1600000060, 90.0);
    let _ = tracker.update(1600000060, 99.0);
    let _ = tracker.update(1600000060, 90.0);
    ok = tracker.min() == Some(90.0) && tracker.max() == Some(98.25);
    t.check(
        5,
        ok,
        "a price going away and coming back is handled (stale heap entries are never trusted)",
    );

    // The Python test also feeds "9" and True; wrong types cannot be expressed with a f64 parameter, so
    // an update with NaN and a -infinity add take their places.
    let mut errors: u32 = 0;
    if tracker.add(1600000060, 1.0).is_err() {
        errors += 1;
    }
    if tracker.update(5, 1.0).is_err() {
        errors += 1;
    }
    if tracker.remove(5).is_err() {
        errors += 1;
    }
    if tracker.add(7, f64::NAN).is_err() {
        errors += 1;
    }
    if tracker.add(7, f64::INFINITY).is_err() {
        errors += 1;
    }
    if tracker.add(7, f64::NEG_INFINITY).is_err() {
        errors += 1;
    }
    if tracker.update(1600000060, f64::NAN).is_err() {
        errors += 1;
    }
    ok = errors == 7
        && tracker.size() == 2
        && tracker.min() == Some(90.0)
        && tracker.max() == Some(98.25);
    t.check(
        6,
        ok,
        "duplicate add, unknown update/remove and non-finite prices are rejected without changing state",
    );

    tracker = StockPriceTracker::new();
    for i in 0..1000i64 {
        let _ = tracker.add(i, 0.1);
    }
    for i in 0..1000i64 {
        let _ = tracker.remove(i);
    }
    let _ = tracker.add(5, 0.1);
    let avg7 = tracker.average();
    t.check(
        7,
        avg7 == Some(0.1),
        &format!(
            "the exact running sum has no double drift after 1000 adds and removes (average is exactly 0.1) | Got: {:?}",
            avg7
        ),
    );

    let mut test_number: u32 = 7;
    let seeds_and_spans: Vec<(u64, u64)> = vec![(176, 8), (177, 60), (178, 1000)];
    for &(seed, span) in seeds_and_spans.iter() {
        test_number += 1;
        let mut rng = Rng::new(seed);
        let mut subject = StockPriceTracker::new();
        let mut oracle: HashMap<i64, f64> = HashMap::new();
        let mut bad: Option<String> = None;
        for step in 0..5000u32 {
            let timestamp: i64 = rng.next_int(span) as i64;
            let price: f64 = if rng.next_bool() {
                (1 + rng.next_int(50)) as f64
            } else {
                ((1.0 + rng.next_f64() * 49.0) * 100.0).round() / 100.0
            };
            if !oracle.contains_key(&timestamp) {
                if subject.add(timestamp, price).is_err() {
                    bad = Some(format!("unexpected error on add at step {}", step));
                    break;
                }
                oracle.insert(timestamp, price);
            } else if rng.next_f64() < 0.5 {
                if subject.update(timestamp, price).is_err() {
                    bad = Some(format!("unexpected error on update at step {}", step));
                    break;
                }
                oracle.insert(timestamp, price);
            } else {
                if subject.remove(timestamp).is_err() {
                    bad = Some(format!("unexpected error on remove at step {}", step));
                    break;
                }
                oracle.remove(&timestamp);
            }
            if !oracle.is_empty() {
                let mut sum: i128 = 0;
                let mut expected_max: f64 = f64::NEG_INFINITY;
                let mut expected_min: f64 = f64::INFINITY;
                for (_, &v) in oracle.iter() {
                    sum += to_fixed(v).unwrap_or(0);
                    expected_max = expected_max.max(v);
                    expected_min = expected_min.min(v);
                }
                let exact: f64 = exact_average(sum, oracle.len() as i64);
                if subject.max() != Some(expected_max)
                    || subject.min() != Some(expected_min)
                    || subject.average() != Some(exact)
                {
                    bad = Some(format!("mismatch at step {}", step));
                    break;
                }
            } else if subject.max().is_some() || subject.average().is_some() {
                bad = Some(format!("expected empty at step {}", step));
                break;
            }
        }
        let suffix: String = match &bad {
            Some(s) => s.clone(),
            None => String::new(),
        };
        t.check(
            test_number,
            bad.is_none(),
            &format!(
                "5000 seeded random add/update/remove over {} timestamps: max, min and average match a recomputation after every step | {}",
                span, suffix
            ),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
