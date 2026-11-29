// This problem was asked by Google.
//
// Given an iterator with methods next() and has_next(), create a wrapper
// iterator, PeekableIterator (named PeekableInterface in the original prompt),
// which also implements peek(). peek shows the next element that would be
// returned on next().
//
// Here is the interface:
//
// pub struct PeekableIterator<I> { ... }
// impl<I: HasNext> PeekableIterator<I> {
//     pub fn new(iterator: I) -> Self
//     pub fn peek(&mut self) -> Option<I::Item>
//     pub fn next(&mut self) -> Option<I::Item>
//     pub fn has_next(&self) -> bool
// }

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// The underlying iterator the prompt assumes: next() and has_next(). (std iterators have no has_next, so the
/// Java `Iterator` interface is modelled with this small trait.) next() returns None when exhausted.
pub trait HasNext {
    type Item;
    fn has_next(&self) -> bool;
    fn next(&mut self) -> Option<Self::Item>;
}

/// Wraps an iterator and buffers at most one element. peek() pulls the next element out of the underlying
/// iterator into the buffer (only if the buffer is empty) and returns a copy without consuming it; next() returns
/// the buffered element if there is one, otherwise reads straight from the underlying iterator. Repeated peek()
/// calls therefore return the same value and never advance the iteration.
///
/// peek() and next() return None (the Java NoSuchElementException / Python StopIteration) when the iterator is
/// exhausted. The buffer is an `Option<Item>` ("buffer empty" is `None`), so elements that are themselves
/// "null"/zero-like (for example `None` inside an `Option<i32>` item type) are handled correctly.
///
/// Time Complexity: O(1) per operation
/// Space Complexity: O(1)
pub struct PeekableIterator<I: HasNext> {
    iterator: I,
    buffer: Option<I::Item>,
}

impl<I: HasNext> PeekableIterator<I>
where
    I::Item: Clone,
{
    pub fn new(iterator: I) -> PeekableIterator<I> {
        PeekableIterator { iterator: iterator, buffer: None }
    }

    /// Returns the element next() would return, without consuming it.
    pub fn peek(&mut self) -> Option<I::Item> {
        if self.buffer.is_none() {
            self.buffer = self.iterator.next();
        }
        self.buffer.clone()
    }

    pub fn next(&mut self) -> Option<I::Item> {
        match self.buffer.take() {
            Some(value) => Some(value),
            None => self.iterator.next(),
        }
    }

    pub fn has_next(&self) -> bool {
        self.buffer.is_some() || self.iterator.has_next()
    }
}

// --- Test Suite ---

/// A simple underlying iterator over a list: next() and has_next().
struct ListIterator<E: Clone> {
    items: Vec<E>,
    position: usize,
}

impl<E: Clone> ListIterator<E> {
    fn new(items: Vec<E>) -> ListIterator<E> {
        ListIterator { items: items, position: 0 }
    }
}

impl<E: Clone> HasNext for ListIterator<E> {
    type Item = E;

    fn has_next(&self) -> bool {
        self.position < self.items.len()
    }

    fn next(&mut self) -> Option<E> {
        if self.position >= self.items.len() {
            return None;
        }
        let item = self.items[self.position].clone();
        self.position += 1;
        Some(item)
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

    let mut p = PeekableIterator::new(ListIterator::new(vec![1, 2, 3]));

    // peek, peek, next, peek, next -- the double peek is the discriminator for an implementation that
    // advances on peek().
    let mut sequence: Vec<i32> = Vec::new();
    sequence.push(p.peek().unwrap());
    sequence.push(p.peek().unwrap());
    sequence.push(p.next().unwrap());
    sequence.push(p.peek().unwrap());
    sequence.push(p.next().unwrap());
    t.check(
        1,
        sequence == vec![1, 1, 1, 2, 2],
        &format!("peek,peek,next,peek,next | Expected: [1, 1, 1, 2, 2], Got: {:?}", sequence),
    );

    t.check(2, p.has_next() && p.next() == Some(3), "last element still available");
    t.check(3, !p.has_next(), "has_next false once exhausted");

    if p.peek().is_some() {
        t.check(4, false, "peek() when exhausted | Expected: None, Got: a value");
    } else {
        t.check(4, true, "peek() when exhausted returns None");
    }
    if p.next().is_some() {
        t.check(5, false, "next() when exhausted | Expected: None, Got: a value");
    } else {
        t.check(5, true, "next() when exhausted returns None");
    }

    let mut q = PeekableIterator::new(ListIterator::new(vec![10, 20]));
    let mut ok = q.has_next() && q.peek() == Some(10) && q.has_next() && q.next() == Some(10);
    t.check(6, ok, "has_next is true with a peeked element buffered");

    // peek of the final element, then has_next must still be true until consumed.
    let _ = q.peek();
    ok = q.has_next() && q.next() == Some(20) && !q.has_next();
    t.check(7, ok, "final element peeked, then consumed");

    let r = PeekableIterator::new(ListIterator::new(Vec::<i32>::new()));
    t.check(8, !r.has_next(), "empty iterator");

    // Items are Option<i32>, so `None` plays the role of the Java null element.
    let mut s = PeekableIterator::new(ListIterator::new(vec![None, Some(0)]));
    let mut seen: Vec<Option<i32>> = Vec::new();
    seen.push(s.peek().unwrap());
    seen.push(s.next().unwrap());
    seen.push(s.peek().unwrap());
    seen.push(s.next().unwrap());
    let expected_seen: Vec<Option<i32>> = vec![None, None, Some(0), Some(0)];
    t.check(
        9,
        seen == expected_seen && !s.has_next(),
        &format!("null and 0 elements are not mistaken for 'empty' | Got: {:?}", seen),
    );

    // Extra Java case: a peeked element is not lost when the wrapper is drained with has_next/next.
    let mut words = PeekableIterator::new(ListIterator::new(vec![
        "a".to_string(),
        "b".to_string(),
        "c".to_string(),
    ]));
    let _ = words.peek();
    let mut joined = String::new();
    while words.has_next() {
        joined.push_str(&words.next().unwrap());
    }
    t.check(
        10,
        joined == "abc",
        &format!("wrapping an iterator after a peek still yields every element | Got: {}", joined),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
