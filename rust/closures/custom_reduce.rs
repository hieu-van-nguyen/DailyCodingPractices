// This problem was asked by Stripe.
//
// reduce (also known as fold) is a function that takes in an array, a
// combining function, and an initial value and builds up a result by calling
// the combining function on each element of the array, left to right. For
// example, we can write sum() in terms of reduce:
//
// fn add(a: i32, b: i32) -> i32 {
//     a + b
// }
//
// fn sum(lst: &[i32]) -> i32 {
//     reduce(lst.iter().cloned(), add, 0)
// }
//
// This should call add on the initial value with the first element of the
// array, and then the result of that with the second element of the array,
// and so on until we reach the end, when we return the sum of the array.
//
// Implement your own version of reduce

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// Folds `items` from left to right: result = combine(result, item) for each item, starting from
/// `initial`. The argument order is the prompt's: (array, combining function, initial value). The
/// initial value may be an `Option::None` (it is a perfectly good starting value), because "no initial value" is the
/// separate `reduce_no_initial` function.
///
/// `items` may be any IntoIterator, including a one-shot iterator; it is read exactly once.
///
/// Time Complexity: O(n) calls to combine
/// Space Complexity: O(1) besides the result
pub fn reduce<T, R, I, F>(items: I, mut combine: F, initial: R) -> R
where
    I: IntoIterator<Item = T>,
    F: FnMut(R, T) -> R,
{
    let mut result: R = initial;
    for item in items {
        result = combine(result, item);
    }
    result
}

/// Version without an initial value: the first item is the starting value and the fold begins with the
/// second (so a single-item input returns that item, untouched, and `combine` is never called). An
/// empty input has nothing to return and returns Err (Java threw NoSuchElementException, Python raised
/// TypeError, as functools.reduce does).
///
/// Time Complexity: O(n) calls to combine
/// Space Complexity: O(1) besides the result
pub fn reduce_no_initial<T, I, F>(items: I, mut combine: F) -> Result<T, String>
where
    I: IntoIterator<Item = T>,
    F: FnMut(T, T) -> T,
{
    let mut iterator = items.into_iter();
    let first: T = match iterator.next() {
        Some(x) => x,
        None => return Err("reduce() of empty iterable with no initial value".to_string()),
    };
    let mut result: T = first;
    for item in iterator {
        result = combine(result, item);
    }
    Ok(result)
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

struct Rng {
    state: u64,
}

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng { state: seed }
    }

    fn next_u64(&mut self) -> u64 {
        self.state = self.state.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.state;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u32) -> i32 {
        ((self.next_u64() >> 33) % (bound as u64)) as i32
    }
}

fn add(a: i32, b: i32) -> i32 {
    a + b
}

fn total(lst: &[i32]) -> i32 {
    reduce(lst.iter().cloned(), add, 0)
}

fn main() {
    let mut t = Tester { failures: 0 };

    t.check(
        1,
        total(&[1, 2, 3, 4]) == 10 && total(&[]) == 0,
        "the prompt's sum() in terms of reduce, including the empty list",
    );

    let mut calls: Vec<String> = Vec::new();
    reduce(
        vec![1, 2, 3],
        |a: i32, b: i32| {
            calls.push(format!("({}, {})", a, b));
            a + b
        },
        100,
    );
    let expected_calls: Vec<String> = vec![
        "(100, 1)".to_string(),
        "(101, 2)".to_string(),
        "(103, 3)".to_string(),
    ];
    t.check(
        2,
        calls == expected_calls,
        &format!(
            "combine is called on the running result and each element, left to right | Got: {:?}",
            calls
        ),
    );

    t.check(
        3,
        reduce_no_initial(vec![1, 2, 3, 4], |a: i32, b: i32| a * b) == Ok(24)
            && reduce_no_initial(vec![7], add) == Ok(7),
        "no initial value: the first element starts the fold, and a single element is returned as is",
    );

    let empty_result: Result<i32, String> = reduce_no_initial(Vec::<i32>::new(), add);
    if empty_result.is_err() {
        t.check(4, true, "an empty input with no initial value returns Err (Java: NoSuchElementException)");
    } else {
        t.check(4, false, "empty with no initial | Expected: Err");
    }

    t.check(
        5,
        reduce(Vec::<String>::new(), |a: String, b: String| a + &b, "start".to_string()) == "start",
        "an empty input returns the initial value",
    );

    let concatenated: Vec<i32> = reduce(
        vec![vec![1], vec![2], vec![3]],
        |acc: Vec<i32>, x: Vec<i32>| {
            let mut joined: Vec<i32> = acc.clone();
            joined.extend(x);
            joined
        },
        Vec::<i32>::new(),
    );
    t.check(
        6,
        reduce(vec!["a", "b", "c"], |a: String, b: &str| a + b, String::new()) == "abc"
            && concatenated == vec![1, 2, 3],
        "works for strings and lists, in order (concatenation is not commutative)",
    );

    let squares: Vec<i32> = reduce(
        vec![1, 2, 3],
        |acc: Vec<i32>, x: i32| {
            let mut next: Vec<i32> = acc.clone();
            next.push(x * x);
            next
        },
        Vec::<i32>::new(),
    );
    t.check(
        7,
        squares == vec![1, 4, 9] && reduce(vec![3, 1, 2], |a: i32, b: i32| a.max(b), 0) == 3,
        "an accumulator of a different type than the elements (build a list of squares)",
    );

    let none_start: Option<i32> = None;
    let sum_from_none: Option<i32> = reduce(
        vec![1, 2],
        |acc: Option<i32>, x: i32| Some(acc.unwrap_or(0) + x),
        none_start,
    );
    t.check(
        8,
        sum_from_none == Some(3),
        "None is a valid initial value (it is not confused with 'no initial value')",
    );

    // A plain iterator is one-shot by nature (like a Python generator).
    let one_shot = vec![1, 2, 3, 4].into_iter();
    let mut set: HashSet<i32> = HashSet::new();
    set.insert(5);
    set.insert(6);
    t.check(
        9,
        reduce(one_shot, add, 0) == 10
            && reduce_no_initial(0..5, add) == Ok(10)
            && reduce(set, add, 0) == 11,
        "one-shot iterables, ranges and sets work (read once)",
    );

    let mut rng = Rng::new(149);
    let mut bad: u32 = 0;
    for _round in 0..1000 {
        let mut values: Vec<i32> = Vec::new();
        let size = rng.next_int(13) as usize;
        for _ in 0..size {
            values.push(rng.next_int(101) - 50);
        }
        let initial: i32 = rng.next_int(11) - 5;
        // not associative: order matters; the oracle is a plain left-to-right loop
        let mut oracle_with_initial: i32 = initial;
        for v in values.iter() {
            oracle_with_initial = oracle_with_initial - *v;
        }
        let mut mismatch =
            reduce(values.iter().cloned(), |a: i32, b: i32| a - b, initial) != oracle_with_initial;
        if !values.is_empty() {
            let mut oracle_no_initial: i32 = values[0];
            for i in 1..values.len() {
                oracle_no_initial = oracle_no_initial - values[i];
            }
            let got: Result<i32, String> =
                reduce_no_initial(values.iter().cloned(), |a: i32, b: i32| a - b);
            if got != Ok(oracle_no_initial) {
                mismatch = true;
            }
        }
        if mismatch {
            bad += 1;
        }
    }
    t.check(
        10,
        bad == 0,
        &format!(
            "1000 seeded random lists agree with a plain loop using subtraction (which exposes any ordering mistake) | Bad: {}",
            bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
