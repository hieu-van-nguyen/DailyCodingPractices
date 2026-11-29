// This problem was asked by Uber.
//
// Implement a 2D iterator class. It will be initialized with an array of
// arrays, and should implement the following methods:
//
// next(): returns the next element in the array of arrays. If there are no
// more elements, raise an exception (here: return None).
// has_next(): returns whether or not the iterator still has elements left.
// For example, given the input [[1, 2], [3], [], [4, 5, 6]], calling
// next() repeatedly should output 1, 2, 3, 4, 5, 6.
//
// Do not use flatten or otherwise clone the arrays. Some of the arrays can
// be empty

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cell::RefCell;
use std::rc::Rc;

/// The caller's list of lists, shared so that (as in Java, where the iterator holds a reference) changes the
/// caller makes before the cursor reaches a row are visible to the iterator.
pub type Rows<T> = Rc<RefCell<Vec<Rc<RefCell<Vec<T>>>>>>;

/// Holds a reference to the original list of lists plus two cursors: which row we're in and which column inside
/// it. Nothing is flattened -- elements are read straight from the caller's lists when asked for (only the single
/// returned element is cloned) -- so changes the caller makes before the cursor reaches a row are visible.
///
/// `advance` moves the cursors forward past any exhausted or empty rows, leaving them on a real element
/// (or past the last row). has_next() and next() both call it, so empty rows anywhere (leading, trailing,
/// consecutive) are skipped.
///
/// next() returns None (the Java NoSuchElementException / Python StopIteration) when nothing is left. The struct
/// also implements `std::iter::Iterator`, so it works in generic iterator code.
///
/// Time Complexity: O(1) amortized per call (each empty row is skipped once over the iterator's lifetime)
/// Space Complexity: O(1)
pub struct Iterator2D<T: Clone> {
    arrays: Rows<T>,
    row: usize,
    col: usize,
}

impl<T: Clone> Iterator2D<T> {
    pub fn new(arrays: Rows<T>) -> Iterator2D<T> {
        Iterator2D { arrays: arrays, row: 0, col: 0 }
    }

    fn row_count(&self) -> usize {
        let n = self.arrays.borrow().len();
        n
    }

    fn row_len(&self, r: usize) -> usize {
        let arrays = self.arrays.borrow();
        let row = Rc::clone(&arrays[r]);
        let n = row.borrow().len();
        n
    }

    fn advance(&mut self) {
        while self.row < self.row_count() && self.col >= self.row_len(self.row) {
            self.row += 1;
            self.col = 0;
        }
    }

    pub fn has_next(&mut self) -> bool {
        self.advance();
        self.row < self.row_count()
    }
}

impl<T: Clone> Iterator for Iterator2D<T> {
    type Item = T;

    fn next(&mut self) -> Option<T> {
        if !self.has_next() {
            return None;
        }
        let arrays = self.arrays.borrow();
        let row = Rc::clone(&arrays[self.row]);
        let value: T = row.borrow()[self.col].clone();
        self.col += 1;
        Some(value)
    }
}

/// Collects everything the iterator still holds, in order.
pub fn drain<T: Clone>(mut iterator: Iterator2D<T>) -> Vec<T> {
    let mut values: Vec<T> = Vec::new();
    while iterator.has_next() {
        match iterator.next() {
            Some(v) => values.push(v),
            None => break,
        }
    }
    values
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

/// Wraps plain rows into the shared representation the iterator reads from.
fn shared<T: Clone>(rows: Vec<Vec<T>>) -> Rows<T> {
    let mut outer: Vec<Rc<RefCell<Vec<T>>>> = Vec::new();
    for r in rows {
        outer.push(Rc::new(RefCell::new(r)));
    }
    Rc::new(RefCell::new(outer))
}

/// Generic consumer that only knows std::iter::Iterator (the Java "java.util.Iterator" case).
fn drain_via_trait<T, I: Iterator<Item = T>>(mut it: I) -> Vec<T> {
    let mut v: Vec<T> = Vec::new();
    while let Some(x) = it.next() {
        v.push(x);
    }
    v
}

#[derive(Debug, Clone, PartialEq)]
enum Value {
    Int(i32),
    Null,
    Bool(bool),
    Str(String),
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result: Vec<i32> = drain(Iterator2D::new(shared(vec![vec![1, 2], vec![3], vec![], vec![4, 5, 6]])));
    t.check(
        1,
        result == vec![1, 2, 3, 4, 5, 6],
        &format!("prompt example | Expected: [1, 2, 3, 4, 5, 6], Got: {:?}", result),
    );

    // Leading, trailing and consecutive empty rows.
    result = drain(Iterator2D::new(shared(vec![vec![], vec![1], vec![], vec![], vec![2], vec![]])));
    t.check(
        2,
        result == vec![1, 2],
        &format!("leading/trailing/consecutive empty rows | Expected: [1, 2], Got: {:?}", result),
    );

    let no_rows: Vec<Vec<i32>> = Vec::new();
    t.check(3, drain(Iterator2D::new(shared(no_rows))).is_empty(), "no rows at all");
    let only_empty: Vec<Vec<i32>> = vec![vec![], vec![], vec![]];
    t.check(4, drain(Iterator2D::new(shared(only_empty))).is_empty(), "only empty rows");

    // Interleaving has_next/next, and calling has_next repeatedly, must not skip elements.
    let mut it: Iterator2D<i32> = Iterator2D::new(shared(vec![vec![1], vec![], vec![2, 3]]));
    let mut seen: Vec<String> = Vec::new();
    seen.push(format!("{}", it.has_next()));
    seen.push(format!("{}", it.has_next()));
    seen.push(format!("{}", it.next().unwrap()));
    seen.push(format!("{}", it.has_next()));
    seen.push(format!("{}", it.next().unwrap()));
    seen.push(format!("{}", it.next().unwrap()));
    seen.push(format!("{}", it.has_next()));
    let expected_seen: Vec<String> = vec!["true", "true", "1", "true", "2", "3", "false"]
        .iter()
        .map(|s| s.to_string())
        .collect();
    t.check(5, seen == expected_seen, &format!("repeated has_next is idempotent | Got: {:?}", seen));

    let mut single: Iterator2D<i32> = Iterator2D::new(shared(vec![vec![7]]));
    let _ = single.next();
    let after = single.next();
    if after.is_some() {
        t.check(6, false, "next() when exhausted | Expected: None, Got: a value");
    } else {
        t.check(6, true, "next() when exhausted returns None");
    }

    // Not flattened / cloned: rows appended to *after* construction, but before the cursor gets there, still
    // show up. A flattening implementation would have snapshotted the data in the constructor.
    let row_a: Rc<RefCell<Vec<i32>>> = Rc::new(RefCell::new(vec![1]));
    let row_b: Rc<RefCell<Vec<i32>>> = Rc::new(RefCell::new(vec![2]));
    let arrays: Rows<i32> = Rc::new(RefCell::new(vec![Rc::clone(&row_a), Rc::clone(&row_b)]));
    let lazy: Iterator2D<i32> = Iterator2D::new(Rc::clone(&arrays));
    row_b.borrow_mut().push(3);
    arrays.borrow_mut().push(Rc::new(RefCell::new(vec![4])));
    result = drain(lazy);
    t.check(
        7,
        result == vec![1, 2, 3, 4],
        &format!("reads the caller's lists lazily (no flatten/clone) | Expected: [1, 2, 3, 4], Got: {:?}", result),
    );

    // Falsy-like elements (0, false, empty string and null) are real elements.
    let falsy: Vec<Value> = drain(Iterator2D::new(shared(vec![
        vec![Value::Int(0), Value::Null],
        vec![Value::Bool(false), Value::Str(String::new())],
    ])));
    let expected_falsy: Vec<Value> =
        vec![Value::Int(0), Value::Null, Value::Bool(false), Value::Str(String::new())];
    t.check(
        8,
        falsy == expected_falsy,
        &format!("falsy values (0, null, false, \"\") are returned | Got: {:?}", falsy),
    );

    // Extra Java cases: use as a plain Iterator, and a very large input with many empty rows.
    let as_iterator: Iterator2D<i32> = Iterator2D::new(shared(vec![vec![1, 2], vec![], vec![3]]));
    let collected: Vec<i32> = drain_via_trait(as_iterator);
    let mut sum: i32 = 0;
    for v in collected.iter() {
        sum += *v;
    }
    t.check(9, sum == 6, &format!("works through the std::iter::Iterator interface | Sum: {}", sum));

    let mut large: Vec<Vec<i32>> = Vec::new();
    for i in 0..100_000i32 {
        if i % 1000 == 999 {
            large.push(vec![i]);
        } else {
            large.push(Vec::new());
        }
    }
    let large_result: Vec<i32> = drain(Iterator2D::new(shared(large)));
    t.check(
        10,
        large_result.len() == 100 && large_result[0] == 999 && large_result[99] == 99_999,
        &format!("100000 rows (mostly empty) are skipped iteratively | Got size: {}", large_result.len()),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
