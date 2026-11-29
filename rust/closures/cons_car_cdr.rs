// This problem was asked by Jane Street.
//
// cons(a, b) constructs a pair, and car(pair) and cdr(pair) returns the first
// and last element of that pair. For example, car(cons(3, 4)) returns 3, and
// cdr(cons(3, 4)) returns 4.
//
// Given this implementation of cons (in Rust, a pair is an object that takes a selector function f
// and returns f(a, b)):
//
// pub fn cons<A, B>(a: A, b: B) -> Pair<A, B> {
//     Pair { a, b }          // and Pair::apply(&self, f) returns f(&a, &b)
// }
//
// Implement car and cdr.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::fmt::Debug;

/// A pair that only ever hands its two elements to a selector function. (Java used an anonymous class because
/// the method is generic in the selector's result type; Rust keeps the same shape with a generic `apply`.)
pub struct Pair<A, B> {
    a: A,
    b: B,
}

impl<A, B> Pair<A, B> {
    /// Applies the selector to (a, b) and returns whatever it returns.
    pub fn apply<R, F: FnOnce(&A, &B) -> R>(&self, selector: F) -> R {
        selector(&self.a, &self.b)
    }
}

pub fn cons<A, B>(a: A, b: B) -> Pair<A, B> {
    Pair { a, b }
}

/// A pair is a function that, when called with a selector f, applies f to (a, b). Passing a selector that
/// returns the first argument recovers a.
///
/// Time Complexity: O(1)
/// Space Complexity: O(1)
pub fn car<A: Clone, B>(pair: &Pair<A, B>) -> A {
    pair.apply(|a, _b| a.clone())
}

/// Same idea as car, but the selector returns the second argument.
///
/// Time Complexity: O(1)
/// Space Complexity: O(1)
pub fn cdr<A, B: Clone>(pair: &Pair<A, B>) -> B {
    pair.apply(|_a, b| b.clone())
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

fn check_pair<A: Clone + PartialEq + Debug, B: Clone + PartialEq + Debug>(
    t: &mut Tester,
    number: u32,
    p: &Pair<A, B>,
    expected_car: A,
    expected_cdr: B,
) {
    let got_car: A = car(p);
    let got_cdr: B = cdr(p);
    let ok = got_car == expected_car && got_cdr == expected_cdr;
    t.check(
        number,
        ok,
        &format!(
            "Expected: car={:?}, cdr={:?} | Got: car={:?}, cdr={:?}",
            expected_car, expected_cdr, got_car, got_cdr
        ),
    );
}

fn main() {
    let mut t = Tester { failures: 0 };

    check_pair(&mut t, 1, &cons(3, 4), 3, 4);
    check_pair(&mut t, 2, &cons("left", "right"), "left", "right");
    check_pair(&mut t, 3, &cons(0, -1), 0, -1);
    // Java null -> None
    check_pair(&mut t, 4, &cons(None::<i32>, 42), None::<i32>, 42);

    if t.failures > 0 {
        std::process::exit(1);
    }
}
