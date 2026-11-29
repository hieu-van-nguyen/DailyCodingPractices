// This problem was asked by Two Sigma.
//
// Given two sorted iterators, merge it into one iterator.
//
// For example, given these two iterators:
//
// let foo = vec![5, 10, 15].into_iter();
// let bar = vec![3, 8, 9].into_iter();
//
// You should be able to do:
//
// let mut merged = merge_iterators(foo, bar);
// while merged.has_next() {
//     println!("{}", merged.next().unwrap());
// }
//
// // 3
// // 5
// // 8
// // 9
// // 10
// // 15
//
// Bonus: Make it work without pulling in the contents of the iterators in memory.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cell::Cell;
use std::cmp::Ordering;
use std::rc::Rc;

/// Lazy merged iterator holding just ONE look-ahead value from each source.
pub struct MergedIterator<T, A, B>
where
    A: Iterator<Item = T>,
    B: Iterator<Item = T>,
{
    first: A,
    second: B,
    a: Option<T>,
    b: Option<T>,
    a_done: bool,
    b_done: bool,
}

impl<T, A, B> MergedIterator<T, A, B>
where
    T: Ord,
    A: Iterator<Item = T>,
    B: Iterator<Item = T>,
{
    /// Makes sure each head slot holds its next element, unless that source is exhausted.
    fn fill(&mut self) {
        if self.a.is_none() && !self.a_done {
            match self.first.next() {
                Some(v) => self.a = Some(v),
                None => self.a_done = true,
            }
        }
        if self.b.is_none() && !self.b_done {
            match self.second.next() {
                Some(v) => self.b = Some(v),
                None => self.b_done = true,
            }
        }
    }

    /// True if another element is available (takes `&mut self` because it lazily reads the sources).
    pub fn has_next(&mut self) -> bool {
        self.fill();
        self.a.is_some() || self.b.is_some()
    }
}

impl<T, A, B> Iterator for MergedIterator<T, A, B>
where
    T: Ord,
    A: Iterator<Item = T>,
    B: Iterator<Item = T>,
{
    type Item = T;

    /// Returns the next smaller head, or None once both sources are exhausted (NoSuchElementException in Java).
    fn next(&mut self) -> Option<T> {
        self.fill();
        if self.a.is_some() && self.b.is_some() {
            let b_first: bool = {
                let a_ref: &T = self.a.as_ref().unwrap();
                let b_ref: &T = self.b.as_ref().unwrap();
                b_ref.cmp(a_ref) == Ordering::Less
            };
            if b_first {
                self.b.take()
            } else {
                self.a.take()
            }
        } else if self.a.is_some() {
            self.a.take()
        } else {
            self.b.take()
        }
    }
}

/// Returns a lazy iterator holding just ONE look-ahead value from each source (the two-pointer merge, with the
/// "pointers" being the iterators themselves). Each `next()` returns the smaller of the two heads and
/// advances only that iterator (on the following call), so the inputs are consumed lazily, one element at a
/// time: the bonus is satisfied (O(1) memory, and it works on infinite sorted streams). On equal heads the first
/// iterator's element comes first (stable). When one iterator ends, the rest of the other is passed through.
/// Nothing is read from either source until the result is first queried.
///
/// Time Complexity: O(n + m) total, O(1) per element produced
/// Space Complexity: O(1)
pub fn merge_iterators<T, A, B>(first: A, second: B) -> MergedIterator<T, A, B>
where
    T: Ord,
    A: Iterator<Item = T>,
    B: Iterator<Item = T>,
{
    MergedIterator { first: first, second: second, a: None, b: None, a_done: false, b_done: false }
}

/// Like `merge_iterators`, but the sources are optional: `None` (Java's null) is rejected with Err.
pub fn merge_iterators_opt<T, A, B>(first: Option<A>, second: Option<B>) -> Result<MergedIterator<T, A, B>, String>
where
    T: Ord,
    A: Iterator<Item = T>,
    B: Iterator<Item = T>,
{
    let f: A = match first {
        Some(x) => x,
        None => return Err("first".to_string()),
    };
    let s: B = match second {
        Some(x) => x,
        None => return Err("second".to_string()),
    };
    Ok(merge_iterators(f, s))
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

/// Equal when the numbers are equal; the tag only shows which source an element came from.
#[derive(Debug, Clone)]
struct Tagged {
    n: i64,
    tag: String,
}

impl PartialEq for Tagged {
    fn eq(&self, other: &Tagged) -> bool {
        self.n == other.n
    }
}

impl Eq for Tagged {}

impl PartialOrd for Tagged {
    fn partial_cmp(&self, other: &Tagged) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

impl Ord for Tagged {
    fn cmp(&self, other: &Tagged) -> Ordering {
        self.n.cmp(&other.n)
    }
}

fn tagged(n: i64, tag: &str) -> Tagged {
    Tagged { n: n, tag: tag.to_string() }
}

/// Lazy arithmetic progression start, start + step, ... below stop (stop = i32::MAX for "infinite").
struct Range {
    step: i64,
    stop: i64,
    pulled: Option<Rc<Cell<i64>>>,
    current: i64,
}

impl Range {
    fn new(start: i64, stop: i64, step: i64, pulled: Option<Rc<Cell<i64>>>) -> Range {
        Range { step: step, stop: stop, pulled: pulled, current: start }
    }
}

impl Iterator for Range {
    type Item = i64;

    fn next(&mut self) -> Option<i64> {
        if self.current >= self.stop {
            return None;
        }
        if let Some(counter) = &self.pulled {
            counter.set(counter.get() + 1);
        }
        let value: i64 = self.current;
        self.current += self.step;
        Some(value)
    }
}

fn drain<T, I>(mut iterator: I) -> Vec<T>
where
    I: Iterator<Item = T>,
{
    let mut out: Vec<T> = Vec::new();
    while let Some(x) = iterator.next() {
        out.push(x);
    }
    out
}

fn it(values: &[i64]) -> std::vec::IntoIter<i64> {
    values.to_vec().into_iter()
}

fn random_sorted(rng: &mut Rng) -> Vec<i64> {
    let mut values: Vec<i64> = Vec::new();
    let length: usize = rng.next_int(16) as usize;
    for _ in 0..length {
        values.push(rng.next_int(41) as i64 - 20);
    }
    values.sort();
    values
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt_result: Vec<i64> = drain(merge_iterators(it(&[5, 10, 15]), it(&[3, 8, 9])));
    t.check(
        1,
        prompt_result == vec![3, 5, 8, 9, 10, 15],
        &format!("prompt example | Got: {:?}", prompt_result),
    );

    let cases: Vec<(Vec<i64>, Vec<i64>, Vec<i64>)> = vec![
        (vec![], vec![], vec![]),
        (vec![1], vec![], vec![1]),
        (vec![], vec![2], vec![2]),
        (vec![1, 2], vec![3, 4], vec![1, 2, 3, 4]),
        (vec![3, 4], vec![1, 2], vec![1, 2, 3, 4]),
        (vec![1, 1], vec![1], vec![1, 1, 1]),
        (vec![1, 3, 5, 7], vec![2], vec![1, 2, 3, 5, 7]),
        (vec![0, 0], vec![-1, 0], vec![-1, 0, 0, 0]),
    ];
    let mut number: u32 = 1;
    for c in cases.iter() {
        number += 1;
        let result: Vec<i64> = drain(merge_iterators(c.0.clone().into_iter(), c.1.clone().into_iter()));
        t.check(
            number,
            result == c.2,
            &format!("{:?} + {:?} | Expected: {:?}, Got: {:?}", c.0, c.1, c.2, result),
        );
    }

    number += 1;
    let mut infinite = merge_iterators(
        Range::new(0, i32::MAX as i64, 2, None),
        Range::new(1, i32::MAX as i64, 2, None),
    );
    let mut first_ten: Vec<i64> = Vec::new();
    for _ in 0..10 {
        first_ten.push(infinite.next().unwrap());
    }
    t.check(
        number,
        first_ten == vec![0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        &format!(
            "two infinite sorted streams merge lazily (first 10 of evens and odds) | Got: {:?}",
            first_ten
        ),
    );

    number += 1;
    let pulled_a: Rc<Cell<i64>> = Rc::new(Cell::new(0));
    let pulled_b: Rc<Cell<i64>> = Rc::new(Cell::new(0));
    let mut merged = merge_iterators(
        Range::new(0, 1000, 2, Some(pulled_a.clone())),
        Range::new(1, 1000, 2, Some(pulled_b.clone())),
    );
    let mut taken: Vec<i64> = Vec::new();
    for _ in 0..5 {
        taken.push(merged.next().unwrap());
    }
    let total_pulled: i64 = pulled_a.get() + pulled_b.get();
    t.check(
        number,
        taken == vec![0, 1, 2, 3, 4] && total_pulled <= 7,
        &format!(
            "after taking 5 items only {} source elements were read (nothing is loaded up front)",
            total_pulled
        ),
    );

    number += 1;
    let ties: Vec<Tagged> = drain(merge_iterators(
        vec![tagged(1, "a"), tagged(2, "a")].into_iter(),
        vec![tagged(1, "b"), tagged(2, "b")].into_iter(),
    ));
    let keyed: Vec<i64> = drain(merge_iterators(it(&[1, 2]), it(&[1, 2])));
    t.check(
        number,
        keyed == vec![1, 1, 2, 2]
            && ties.len() == 4
            && ties[0].tag == "a"
            && ties[1].tag == "b"
            && ties[2].tag == "a"
            && ties[3].tag == "b",
        &format!("equal values keep the first iterator's element first (stable) | Got: {:?}", ties),
    );

    number += 1;
    let mut rng = Rng::new(172);
    let mut bad: u32 = 0;
    for _round in 0..1000 {
        let a: Vec<i64> = random_sorted(&mut rng);
        let b: Vec<i64> = random_sorted(&mut rng);
        let mut expected: Vec<i64> = a.clone();
        expected.extend(b.iter().cloned());
        expected.sort();
        if drain(merge_iterators(a.into_iter(), b.into_iter())) != expected {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("1000 seeded random sorted inputs equal sorted(a + b) | Bad: {}", bad),
    );

    number += 1;
    let words: Vec<&str> = drain(merge_iterators(
        vec!["apple", "melon"].into_iter(),
        vec!["banana", "cherry", "zebra"].into_iter(),
    ));
    t.check(
        number,
        words == vec!["apple", "banana", "cherry", "melon", "zebra"],
        &format!("works for any comparable items, e.g. strings | Got: {:?}", words),
    );

    number += 1;
    let n: i64 = 300_000;
    let mut streamed = merge_iterators(Range::new(0, n, 2, None), Range::new(1, n, 2, None));
    let mut total: i64 = 0;
    let mut previous: i64 = -1;
    let mut sorted_stream: bool = true;
    while streamed.has_next() {
        let value: i64 = streamed.next().unwrap();
        sorted_stream = sorted_stream && value > previous;
        previous = value;
        total += 1;
    }
    t.check(
        number,
        total == n && sorted_stream,
        &format!("{} elements streamed through without building a list", n),
    );

    // Extra (Java): an exhausted merge reports "no more elements" (None here, NoSuchElementException in Java) and
    // missing (None) sources are rejected (Err here, NullPointerException in Java).
    number += 1;
    let mut small = merge_iterators(it(&[1]), it(&[]));
    small.next();
    let exhausted_throws: bool = small.next().is_none();
    let null_result = merge_iterators_opt::<i64, std::vec::IntoIter<i64>, std::vec::IntoIter<i64>>(
        None,
        Some(it(&[])),
    );
    let null_rejected: bool = null_result.is_err();
    t.check(
        number,
        exhausted_throws && null_rejected && !small.has_next(),
        "next() on an exhausted merge returns None (NoSuchElementException in Java); missing sources are rejected (NullPointerException in Java)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
