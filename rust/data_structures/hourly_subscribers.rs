// This problem was asked by Twitter.
//
// You are given an array of length 24, where each element represents the
// number of new subscribers during the corresponding hour. Implement a data
// structure that efficiently supports the following:
//
// update(hour: int, value: int): Increment the element at index hour by
// value.
// query(start: int, end: int): Retrieve the number of subscribers that have
// signed up between start and end (inclusive).
//
// You can assume that all values get cleared at the end of the day, and
// that you will not be asked for start and end values that wrap around
// midnight

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

pub const HOURS: usize = 24;

/// A Fenwick (binary indexed) tree over the 24 hours. Each tree slot holds the sum of a block of hours whose size
/// is the lowest set bit of the slot's index, so both an update and a prefix sum touch only O(log 24) slots; a
/// range query is the difference of two prefix sums. For only 24 hours a plain array would also be fast, but the
/// tree keeps both operations logarithmic if the number of buckets grows (for example minutes instead of hours).
///
/// Counts are i64; arithmetic uses `checked_*`, so an overflow returns `Err` instead of silently wrapping (the
/// Python integers are unbounded).
///
/// Time Complexity: update(hour, value): O(log n); query(start, end): O(log n)
/// Space Complexity: O(n)
pub struct HourlySubscribers {
    size: usize,
    tree: Vec<i64>,
}

impl HourlySubscribers {
    pub fn new() -> HourlySubscribers {
        HourlySubscribers::with_hours(HOURS)
    }

    pub fn with_hours(hours: usize) -> HourlySubscribers {
        HourlySubscribers {
            size: hours,
            tree: vec![0i64; hours + 1], // 1-based; slot 0 unused
        }
    }

    /// Adds `value` to the given hour (0..23).
    pub fn update(&mut self, hour: i64, value: i64) -> Result<(), String> {
        let h = self.check_hour(hour)?;
        let mut index: usize = h + 1;
        while index <= self.size {
            let current = self.tree[index];
            match current.checked_add(value) {
                Some(v) => self.tree[index] = v,
                None => return Err("long overflow".to_string()),
            }
            index += index & index.wrapping_neg();
        }
        Ok(())
    }

    /// Total subscribers for hours start..end inclusive.
    pub fn query(&self, start: i64, end: i64) -> Result<i64, String> {
        let s = self.check_hour(start)?;
        let e = self.check_hour(end)?;
        if s > e {
            return Err("start must not be after end (no wrapping past midnight)".to_string());
        }
        let hi = self.prefix(e + 1)?;
        let lo = self.prefix(s)?;
        match hi.checked_sub(lo) {
            Some(v) => Ok(v),
            None => Err("long overflow".to_string()),
        }
    }

    /// Resets every hour to 0 (the end-of-day reset).
    pub fn clear(&mut self) {
        self.tree = vec![0i64; self.size + 1];
    }

    /// Sum of the first `count` hours.
    fn prefix(&self, count: usize) -> Result<i64, String> {
        let mut total: i64 = 0;
        let mut c = count;
        while c > 0 {
            match total.checked_add(self.tree[c]) {
                Some(v) => total = v,
                None => return Err("long overflow".to_string()),
            }
            c -= c & c.wrapping_neg();
        }
        Ok(total)
    }

    fn check_hour(&self, hour: i64) -> Result<usize, String> {
        if hour < 0 || hour >= self.size as i64 {
            return Err(format!("hour must be between 0 and {}", self.size as i64 - 1));
        }
        Ok(hour as usize)
    }
}

// --- Test Suite ---

/// Java's java.util.Random (48-bit LCG) so the seeded streams match the Java tests.
struct Rng {
    seed: u64,
}

impl Rng {
    fn new(seed: i64) -> Rng {
        Rng { seed: ((seed as u64) ^ 0x5DEECE66Du64) & ((1u64 << 48) - 1) }
    }

    fn next_bits(&mut self, bits: u32) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66Du64).wrapping_add(0xBu64) & ((1u64 << 48) - 1);
        (self.seed >> (48 - bits)) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        if (bound & bound.wrapping_neg()) == bound {
            return (((bound as i64) * (self.next_bits(31) as i64)) >> 31) as i32;
        }
        loop {
            let bits = self.next_bits(31);
            let val = bits % bound;
            if bits.wrapping_sub(val).wrapping_add(bound - 1) >= 0 {
                return val;
            }
        }
    }

    fn next_double(&mut self) -> f64 {
        let a: i64 = (self.next_bits(26) as i64) << 27;
        let b: i64 = self.next_bits(27) as i64;
        ((a + b) as f64) * (1.0 / ((1u64 << 53) as f64))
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

fn q(s: &HourlySubscribers, start: i64, end: i64) -> i64 {
    s.query(start, end).unwrap()
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut subs = HourlySubscribers::new();
    subs.update(3, 5).unwrap();
    subs.update(4, 2).unwrap();
    subs.update(3, 1).unwrap();
    let mut ok = q(&subs, 3, 3) == 6 && q(&subs, 3, 4) == 8 && q(&subs, 0, 23) == 8 && q(&subs, 5, 10) == 0;
    t.check(
        1,
        ok,
        &format!(
            "updates accumulate and ranges are inclusive | Got: {}, {}, {}",
            q(&subs, 3, 3),
            q(&subs, 3, 4),
            q(&subs, 0, 23)
        ),
    );

    subs.update(0, 1).unwrap();
    subs.update(23, 4).unwrap();
    ok = q(&subs, 0, 0) == 1 && q(&subs, 23, 23) == 4 && q(&subs, 0, 23) == 13;
    t.check(
        2,
        ok,
        &format!(
            "the first and last hours work | Got: {}, {}, {}",
            q(&subs, 0, 0),
            q(&subs, 23, 23),
            q(&subs, 0, 23)
        ),
    );

    subs.update(3, -2).unwrap();
    t.check(3, q(&subs, 3, 3) == 4, &format!("negative updates (corrections) | Expected: 4, Got: {}", q(&subs, 3, 3)));

    subs.clear();
    t.check(4, q(&subs, 0, 23) == 0, "clear() resets the whole day");

    let mut errors: Vec<String> = Vec::new();
    if subs.update(24, 1).is_ok() {
        errors.push("hour 24".to_string());
    }
    if subs.update(-1, 1).is_ok() {
        errors.push("hour -1".to_string());
    }
    if subs.query(5, 2).is_ok() {
        errors.push("query with start > end".to_string());
    }
    if subs.query(0, 24).is_ok() {
        errors.push("query past 23".to_string());
    }
    t.check(
        5,
        errors.is_empty(),
        &format!("invalid hours and ranges are rejected with Err | Not rejected: {:?}", errors),
    );

    let mut rng = Rng::new(62);
    let mut random = HourlySubscribers::new();
    let mut reference: Vec<i64> = vec![0i64; 24];
    let mut bad: Vec<String> = Vec::new();
    for _ in 0..3000 {
        if rng.next_double() < 0.5 {
            let hour = rng.next_int(24);
            let value = rng.next_int(26) - 5;
            random.update(hour as i64, value as i64).unwrap();
            reference[hour as usize] += value as i64;
        } else {
            let start = rng.next_int(24);
            let end = start + rng.next_int(24 - start);
            let mut expected: i64 = 0;
            for h in start..=end {
                expected += reference[h as usize];
            }
            if q(&random, start as i64, end as i64) != expected {
                bad.push(format!("({}, {})", start, end));
            }
        }
    }
    t.check(6, bad.is_empty(), &format!("3000 seeded random operations match a plain array | Bad: {:?}", bad));

    let mut wide = HourlySubscribers::with_hours(1000);
    let mut expected_range: i64 = 0;
    let mut expected_all: i64 = 0;
    for i in 0..1000i64 {
        wide.update(i, i).unwrap();
        expected_all += i;
        if i >= 10 && i <= 19 {
            expected_range += i;
        }
    }
    t.check(
        7,
        q(&wide, 10, 19) == expected_range && q(&wide, 0, 999) == expected_all,
        "the same structure scales to 1000 buckets",
    );

    // Extra Java case: values beyond the int range are fine, and a long overflow is reported, not wrapped.
    let mut huge = HourlySubscribers::new();
    huge.update(5, 4_000_000_000i64).unwrap();
    huge.update(5, 4_000_000_000i64).unwrap();
    let sum_ok = q(&huge, 5, 5) == 8_000_000_000i64;
    let overflow_reported = huge.update(5, i64::MAX).is_err();
    t.check(
        8,
        sum_ok && overflow_reported,
        "counts beyond the int range work; a long overflow returns Err instead of wrapping",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
