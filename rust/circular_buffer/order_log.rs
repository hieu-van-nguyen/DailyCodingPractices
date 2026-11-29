// This problem was asked by Twitter.
//
// You run an e-commerce website and want to record the last N order ids in a
// log. Implement a data structure to accomplish this, with the following API:
//
// record(order_id): adds the order_id to the log
// get_last(i): gets the ith last element from the log. i is guaranteed to be
// smaller than or equal to N.
//
// You should be as efficient with time and space as possible.
//
// Design note: get_last uses 1-based indexing, matching "the 1st last / most
// recent element" as i=1, up through i=N for the oldest element still
// retained in the last-N window.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

pub struct OrderLog<T> {
    capacity: usize,
    buffer: Vec<Option<T>>,
    total_recorded: u64,
}

impl<T: Clone> OrderLog<T> {
    /// Fixed-size circular buffer of capacity N. Only the most recent N order ids are ever kept; older ones are
    /// overwritten in place. A capacity of zero or less returns Err (Java: IllegalArgumentException).
    ///
    /// Time Complexity: O(1) for both record and get_last
    /// Space Complexity: O(N)
    pub fn new(capacity: i32) -> Result<OrderLog<T>, String> {
        if capacity <= 0 {
            return Err("capacity must be positive".to_string());
        }
        let cap: usize = capacity as usize;
        let mut buffer: Vec<Option<T>> = Vec::with_capacity(cap);
        for _ in 0..cap {
            buffer.push(None);
        }
        Ok(OrderLog {
            capacity: cap,
            buffer: buffer,
            total_recorded: 0,
        })
    }

    /// Adds the order id to the log, overwriting the oldest one once N have been recorded.
    pub fn record(&mut self, order_id: T) {
        let idx: usize = (self.total_recorded % (self.capacity as u64)) as usize;
        self.buffer[idx] = Some(order_id);
        self.total_recorded += 1;
    }

    /// Returns the ith last order id (1 = most recent). Returns Err (Java: IndexOutOfBoundsException) unless
    /// 1 <= i <= min(recorded so far, N).
    pub fn get_last(&self, i: i64) -> Result<T, String> {
        let available: i64 = std::cmp::min(self.total_recorded as i64, self.capacity as i64);
        if i < 1 || i > available {
            return Err(format!("i must be between 1 and {}, got {}", available, i));
        }

        let idx: usize = (((self.total_recorded as i64) - i) % (self.capacity as i64)) as usize;
        match &self.buffer[idx] {
            Some(v) => Ok(v.clone()),
            None => Err("slot is empty".to_string()),
        }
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

    // Test 1: basic most-recent lookup (i=1).
    let mut log: OrderLog<i32> = OrderLog::new(3).unwrap();
    for &order_id in [10, 20, 30, 40, 50].iter() {
        log.record(order_id);
    }
    t.check(1, log.get_last(1) == Ok(50), "most recent lookup (i=1)");

    // Test 2: i=N returns the oldest order still retained (wraparound past capacity has already overwritten
    // 10 and 20).
    t.check(2, log.get_last(3) == Ok(30), "i=N returns the oldest retained order");

    // Test 3: middle index.
    t.check(3, log.get_last(2) == Ok(40), "middle index");

    // Test 4: log with fewer records than capacity.
    let mut small_log: OrderLog<i32> = OrderLog::new(5).unwrap();
    small_log.record(1);
    small_log.record(2);
    t.check(
        4,
        small_log.get_last(1) == Ok(2) && small_log.get_last(2) == Ok(1),
        "log with fewer records than capacity",
    );

    // Test 5: out-of-range i raises.
    let mut raised: bool = small_log.get_last(3).is_err();
    t.check(5, raised, "out-of-range i returns Err (Java: IndexOutOfBoundsException)");

    // Test 6: i=0 raises.
    raised = log.get_last(0).is_err();
    t.check(6, raised, "i=0 returns Err (Java: IndexOutOfBoundsException)");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
