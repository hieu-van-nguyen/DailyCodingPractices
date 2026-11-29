// This problem was asked by Square.
//
// The Sieve of Eratosthenes is an algorithm used to generate all prime
// numbers smaller than N. The method is to take increasingly larger prime
// numbers, and mark their multiples as composite.
//
// For example, to find all primes less than 100, we would first mark
// [4, 6, 8, ...] (multiples of two), then [6, 9, 12, ...] (multiples of
// three), and so on. Once we have done this for all primes less than N, the
// unmarked numbers that remain will be prime.
//
// Implement this algorithm.
//
// Bonus: Create a generator that produces primes indefinitely (that is,
// without taking N as an input)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{HashMap, HashSet};

/// Returns every prime below n, in increasing order. A table marks each number as possibly prime; for every
/// prime p with p * p < n, all of its multiples from p * p upward are crossed off (smaller multiples have
/// a smaller prime factor and were already crossed off). What is left unmarked is prime. For n <= 2 the
/// result is empty.
///
/// Time Complexity: O(n log log n)
/// Space Complexity: O(n)
pub fn sieve(n: i32) -> Vec<i32> {
    if n <= 2 {
        return Vec::new();
    }
    let limit: usize = n as usize;
    let mut composite: Vec<bool> = vec![false; limit];
    composite[0] = true;
    composite[1] = true;
    let mut p: usize = 2;
    while p * p < limit {
        if !composite[p] {
            let mut multiple: usize = p * p;
            while multiple < limit {
                composite[multiple] = true;
                multiple += p;
            }
        }
        p += 1;
    }
    let mut primes: Vec<i32> = Vec::new();
    for i in 0..limit {
        if !composite[i] {
            primes.push(i as i32);
        }
    }
    primes
}

/// Bonus: an unbounded generator (an `Iterator` that never runs dry on its own). Instead of a fixed
/// table, keep a map from each upcoming composite number to the primes that will hit it. When the counter n
/// is not in the map it is prime: yield it and schedule its square (smaller multiples were scheduled by
/// smaller primes). When n is in the map it is composite: move each recorded prime on to its next multiple,
/// n + p. Values are i64; Java threw ArithmeticException once a prime's square would overflow a long
/// (primes beyond about 3 billion); here the iterator ends (`next()` returns `None`, `has_next()` turns
/// false) at that point.
///
/// Time Complexity: O(log log n) amortised per number
/// Space Complexity: O(number of primes below sqrt(n)) in the map
pub struct Primes {
    upcoming: HashMap<i64, Vec<i64>>,
    n: i64,
    exhausted: bool,
}

impl Primes {
    pub fn new() -> Primes {
        Primes {
            upcoming: HashMap::new(),
            n: 2,
            exhausted: false,
        }
    }

    pub fn has_next(&self) -> bool {
        !self.exhausted
    }
}

impl Iterator for Primes {
    type Item = i64;

    fn next(&mut self) -> Option<i64> {
        loop {
            if self.exhausted {
                return None;
            }
            let current: i64 = self.n;
            self.n += 1;
            let factors_opt: Option<Vec<i64>> = self.upcoming.remove(&current);
            match factors_opt {
                None => {
                    match current.checked_mul(current) {
                        None => {
                            self.exhausted = true;
                            return None;
                        }
                        Some(square) => {
                            self.upcoming.insert(square, vec![current]);
                            return Some(current);
                        }
                    }
                }
                Some(factors) => {
                    for p in factors {
                        self.upcoming.entry(current + p).or_insert_with(Vec::new).push(p);
                    }
                }
            }
        }
    }
}

pub fn primes() -> Primes {
    Primes::new()
}

/// Independent oracle.
pub fn is_prime_by_trial_division(n: i64) -> bool {
    if n < 2 {
        return false;
    }
    let mut d: i64 = 2;
    while d * d <= n {
        if n % d == 0 {
            return false;
        }
        d += 1;
    }
    true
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

fn take(generator: &mut Primes, count: usize) -> Vec<i64> {
    let mut result: Vec<i64> = Vec::new();
    for _ in 0..count {
        result.push(generator.next().unwrap());
    }
    result
}

fn widen(values: &[i32]) -> Vec<i64> {
    let mut result: Vec<i64> = Vec::new();
    for v in values {
        result.push(*v as i64);
    }
    result
}

fn main() {
    let mut t = Tester { failures: 0 };

    let below100: Vec<i64> = vec![
        2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97,
    ];
    let mut result: Vec<i32> = sieve(100);
    t.check(
        1,
        widen(&result) == below100,
        &format!("primes below 100 (25 of them) | Got {} primes", result.len()),
    );

    let mut ok = sieve(0).is_empty()
        && sieve(1).is_empty()
        && sieve(2).is_empty()
        && sieve(3) == vec![2]
        && sieve(-7).is_empty();
    t.check(2, ok, "tiny limits; the bound itself is excluded");

    ok = sieve(11) == vec![2, 3, 5, 7] && sieve(12) == vec![2, 3, 5, 7, 11];
    t.check(3, ok, "n is exclusive: sieve(11) leaves out 11");

    result = sieve(1000000);
    t.check(
        4,
        result.len() == 78498 && result[result.len() - 1] == 999983,
        &format!(
            "78498 primes below a million, the last is 999983 | Got: {}, {}",
            result.len(),
            result[result.len() - 1]
        ),
    );

    let mut prime_set: HashSet<i32> = HashSet::new();
    for p in sieve(2000) {
        prime_set.insert(p);
    }
    let mut bad: Vec<i32> = Vec::new();
    for n in 0..2000i32 {
        if prime_set.contains(&n) != is_prime_by_trial_division(n as i64) {
            bad.push(n);
        }
    }
    let shown: Vec<i32> = bad.iter().take(3).cloned().collect();
    t.check(
        5,
        bad.is_empty(),
        &format!("every n below 2000 agrees with trial division | Bad: {:?}", shown),
    );

    let mut gen25 = primes();
    t.check(
        6,
        take(&mut gen25, 25) == below100,
        "the generator's first 25 values are the primes below 100",
    );

    let mut gen10000 = primes();
    let ten_thousand: Vec<i64> = take(&mut gen10000, 10000);
    ok = ten_thousand == widen(&sieve(104730)) && ten_thousand[ten_thousand.len() - 1] == 104729;
    t.check(7, ok, "the generator's first 10000 primes equal the sieve's; the 10000th is 104729");

    let mut generator = primes();
    let taken: Vec<i64> = take(&mut generator, 5);
    let resumed: Vec<i64> = take(&mut generator, 5);
    let mut both: Vec<i64> = Vec::new();
    both.extend_from_slice(&taken);
    both.extend_from_slice(&resumed);
    t.check(
        8,
        both == below100[0..10].to_vec(),
        &format!("the generator resumes where it left off | Got: {:?}", both),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
