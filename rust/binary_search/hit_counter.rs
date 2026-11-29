// This question was asked by Riot Games.
//
// Design and implement a HitCounter class that keeps track of requests (or
// hits). It should support the following operations:
//
// record(timestamp): records a hit that happened at timestamp
// total(): returns the total number of hits recorded
// range(lower, upper): returns the number of hits that occurred between
// timestamps lower and upper (inclusive)
// Follow-up: What if our system has limited memory

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Hits are kept in a sorted vector of timestamps. Timestamps normally arrive in order, so record() is an
/// amortized O(1) append; an out-of-order timestamp is placed with a binary-search insertion so the vector
/// stays sorted. range(lower, upper) is then two binary searches: the number of timestamps <= upper minus
/// the number < lower.
///
/// Limited-memory follow-up (not implemented here): store counts per time bucket (e.g. one counter per
/// second/minute) instead of one entry per hit, and drop buckets older than the retention window. Memory
/// becomes proportional to the window length, at the cost of range() answers being exact only at bucket
/// boundaries.
///
/// Time Complexity: record O(1) amortized (O(n) if out of order), total O(1), range O(log n)
/// Space Complexity: O(n)
pub struct HitCounter {
    timestamps: Vec<i64>,
}

impl HitCounter {
    pub fn new() -> HitCounter {
        HitCounter { timestamps: Vec::with_capacity(16) }
    }

    /// Records a hit that happened at the given timestamp.
    pub fn record(&mut self, timestamp: i64) {
        let n: usize = self.timestamps.len();
        if n > 0 && timestamp < self.timestamps[n - 1] {
            let at: usize = self.bisect_right(timestamp);
            self.timestamps.insert(at, timestamp);
        } else {
            self.timestamps.push(timestamp);
        }
    }

    /// Returns the total number of hits recorded.
    pub fn total(&self) -> usize {
        self.timestamps.len()
    }

    /// Returns the number of hits between lower and upper (both inclusive); 0 when lower is above upper.
    pub fn range(&self, lower: i64, upper: i64) -> usize {
        if lower > upper {
            return 0;
        }
        self.bisect_right(upper) - self.bisect_left(lower)
    }

    /// Number of timestamps strictly less than value.
    fn bisect_left(&self, value: i64) -> usize {
        let mut low: usize = 0;
        let mut high: usize = self.timestamps.len();
        while low < high {
            let mid: usize = low + (high - low) / 2;
            if self.timestamps[mid] < value {
                low = mid + 1;
            } else {
                high = mid;
            }
        }
        low
    }

    /// Number of timestamps less than or equal to value.
    fn bisect_right(&self, value: i64) -> usize {
        let mut low: usize = 0;
        let mut high: usize = self.timestamps.len();
        while low < high {
            let mid: usize = low + (high - low) / 2;
            if value < self.timestamps[mid] {
                high = mid;
            } else {
                low = mid + 1;
            }
        }
        low
    }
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

    let mut counter = HitCounter::new();
    t.check(1, counter.total() == 0 && counter.range(0, 100) == 0, "empty counter");

    for ts in [1i64, 2, 2, 5, 9, 9, 9, 20].iter() {
        counter.record(*ts);
    }

    t.check(2, counter.total() == 8, &format!("total after 8 hits | Expected: 8, Got: {}", counter.total()));

    let cases: Vec<(i64, i64, usize)> = vec![
        (2, 9, 6),
        (3, 8, 1),
        (10, 19, 0),
        (0, 100, 8),
        (9, 9, 3),
        (20, 20, 1),
        (9, 2, 0),
    ];
    let names: Vec<&str> = vec![
        "both ends inclusive, duplicates counted",
        "only the hit at 5",
        "empty window between hits",
        "window covering everything",
        "single-timestamp window",
        "last timestamp",
        "lower > upper",
    ];
    let mut test_number: u32 = 2;
    for i in 0..cases.len() {
        test_number += 1;
        let (lower, upper, expected) = cases[i];
        let result: usize = counter.range(lower, upper);
        t.check(
            test_number,
            result == expected,
            &format!("range({}, {}) {} | Expected: {}, Got: {}", lower, upper, names[i], expected, result),
        );
    }

    // Out-of-order arrival must not break later range queries.
    test_number += 1;
    counter.record(4);
    let ok: bool = counter.total() == 9 && counter.range(3, 5) == 2 && counter.range(2, 9) == 7;
    t.check(test_number, ok, "out-of-order record(4) keeps ranges correct");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
