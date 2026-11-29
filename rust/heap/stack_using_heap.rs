// This problem was asked by Amazon.
//
// Implement a stack API using only a heap. A stack implements the
// following methods:
//
// push(item), which adds an element to the stack
// pop(), which removes and returns the most recently added element (or
// throws an error if there is nothing on the stack)
// Recall that a heap has the following operations:
//
// push(item), which adds a new key to the heap
// pop(), which removes and returns the max value of the heap

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BinaryHeap;
use std::collections::HashMap;

/// The only structure the stack may use: push(item) and pop() returning the maximum. It is a thin wrapper over
/// a `BinaryHeap` (Rust's BinaryHeap is already a max-heap). The heap holds plain `i64` keys.
pub struct MaxHeap {
    data: BinaryHeap<i64>,
}

impl MaxHeap {
    pub fn new() -> MaxHeap {
        MaxHeap { data: BinaryHeap::new() }
    }

    pub fn push(&mut self, item: i64) {
        self.data.push(item);
    }

    /// Removes and returns the maximum; Err when empty.
    pub fn pop(&mut self) -> Result<i64, String> {
        match self.data.pop() {
            Some(top) => Ok(top),
            None => Err("pop from empty heap".to_string()),
        }
    }

    pub fn size(&self) -> usize {
        self.data.len()
    }
}

/// "Most recently added" must be the maximum, so each pushed element is paired with a strictly increasing
/// sequence number and the heap is ordered by that number: the newest push always has the largest number and
/// therefore pops first. The heap itself only ever holds those sequence numbers (keeping its contract: push a
/// key, pop the max); a map takes each sequence number back to the real value, so the stack can hold
/// arbitrary, even non-comparable (or absent, i.e. `None`) values.
///
/// pop() on an empty stack returns Err (Java: NoSuchElementException, Python: IndexError).
///
/// Time Complexity: O(log n) per push/pop
/// Space Complexity: O(n)
pub struct HeapStack<T> {
    heap: MaxHeap,
    values: HashMap<i64, T>,
    counter: i64,
}

impl<T> HeapStack<T> {
    pub fn new() -> HeapStack<T> {
        HeapStack {
            heap: MaxHeap::new(),
            values: HashMap::new(),
            counter: 0,
        }
    }

    pub fn push(&mut self, item: T) {
        self.counter += 1;
        self.values.insert(self.counter, item);
        self.heap.push(self.counter);
    }

    pub fn pop(&mut self) -> Result<T, String> {
        if self.heap.size() == 0 {
            return Err("pop from empty stack".to_string());
        }
        let key: i64 = self.heap.pop()?;
        match self.values.remove(&key) {
            Some(v) => Ok(v),
            None => Err("internal error: missing value".to_string()),
        }
    }
}

// --- Test Suite ---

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

    let mut s: HeapStack<String> = HeapStack::new();
    s.push("a".to_string());
    s.push("b".to_string());
    s.push("c".to_string());
    let p1: String = s.pop().unwrap();
    let p2: String = s.pop().unwrap();
    let p3: String = s.pop().unwrap();
    let got: Vec<String> = vec![p1, p2, p3];
    let expected_abc: Vec<String> = vec!["c".to_string(), "b".to_string(), "a".to_string()];
    t.check(1, got == expected_abc, &format!("LIFO order | Expected: [c, b, a], Got: {:?}", got));

    // Interleaved push/pop is the shape that catches an implementation that only works for
    // push-all-then-pop-all.
    let mut tt: HeapStack<i32> = HeapStack::new();
    tt.push(1);
    tt.push(2);
    let first: i32 = tt.pop().unwrap();
    tt.push(3);
    tt.push(4);
    let mut rest: Vec<i32> = Vec::new();
    for _ in 0..3 {
        rest.push(tt.pop().unwrap());
    }
    t.check(
        2,
        first == 2 && rest == vec![4, 3, 1],
        &format!("interleaved push/pop | Expected: 2 then [4, 3, 1], Got: {} then {:?}", first, rest),
    );

    // Values smaller and larger than earlier ones: order is by arrival, not by value (a plain max-heap of the
    // values would get this wrong).
    let mut u: HeapStack<i32> = HeapStack::new();
    for value in [50, 10, 99, 1] {
        u.push(value);
    }
    let mut got_u: Vec<i32> = Vec::new();
    for _ in 0..4 {
        got_u.push(u.pop().unwrap());
    }
    t.check(
        3,
        got_u == vec![1, 99, 10, 50],
        &format!("order follows arrival, not value | Expected: [1, 99, 10, 50], Got: {:?}", got_u),
    );

    // Duplicates.
    let mut v: HeapStack<String> = HeapStack::new();
    v.push("x".to_string());
    v.push("x".to_string());
    let d1: Result<String, String> = v.pop();
    let d2: Result<String, String> = v.pop();
    t.check(
        4,
        d1 == Ok("x".to_string()) && d2 == Ok("x".to_string()),
        "duplicate values both returned",
    );

    let mut empty_stack: HeapStack<i32> = HeapStack::new();
    let threw: bool = empty_stack.pop().is_err();
    t.check(5, threw, "pop on empty returns an error (Java: NoSuchElementException)");

    // Emptying the stack and reusing it.
    let mut w: HeapStack<i32> = HeapStack::new();
    w.push(1);
    let _ = w.pop();
    let emptied: bool = w.pop().is_err();
    w.push(7);
    let after: Result<i32, String> = w.pop();
    t.check(
        6,
        emptied && after == Ok(7),
        "pop after emptying fails, and the stack is reusable after being emptied",
    );

    // Arbitrary (non-numeric, non-comparable) values work, including an absent one (Java null -> None).
    let mut x: HeapStack<Option<HashMap<String, i32>>> = HeapStack::new();
    let mut map: HashMap<String, i32> = HashMap::new();
    map.insert("k".to_string(), 1);
    x.push(Some(map.clone()));
    x.push(None);
    let top: Option<HashMap<String, i32>> = x.pop().unwrap();
    let next: Option<HashMap<String, i32>> = x.pop().unwrap();
    t.check(
        7,
        top.is_none() && next == Some(map.clone()),
        "non-comparable values (map, absent value)",
    );

    // Larger run against a plain list used as a reference stack.
    let mut rng = Rng(3);
    let mut heap_stack: HeapStack<i32> = HeapStack::new();
    let mut reference: Vec<i32> = Vec::new();
    let mut ok: bool = true;
    for _step in 0..500 {
        if !reference.is_empty() && rng.next_f64() < 0.45 {
            let expected: i32 = reference.pop().unwrap();
            let got_value: Result<i32, String> = heap_stack.pop();
            ok = ok && got_value == Ok(expected);
        } else {
            let value: i32 = rng.next_int(1001) as i32;
            heap_stack.push(value);
            reference.push(value);
        }
    }
    t.check(8, ok, "500 seeded random operations agree with a plain list stack");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
