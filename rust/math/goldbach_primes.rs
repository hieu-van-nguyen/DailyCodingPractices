// This problem was asked by Alibaba.
//
// Given an even number (greater than 2), return two prime numbers whose sum
// will be equal to the given number.
//
// A solution will always exist. See Goldbach's conjecture.
//
// Example:
//
// Input: 4
// Output: 2 + 2 = 4
//
// If there are more than one solution possible, return the
// lexicographically smaller solution.
//
// If [a, b] is one solution with a <= b, and [c, d] is another solution
// with c <= d, then
//
// [a, b] < [c, d]
//
// If a < c OR a==c AND b < d.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Trial-division primality test (odd divisors up to the square root).
///
/// Time Complexity: O(sqrt(n))
/// Space Complexity: O(1)
pub fn is_prime(n: i64) -> bool {
    if n < 2 {
        return false;
    }
    if n % 2 == 0 {
        return n == 2;
    }
    let mut divisor: i64 = 3;
    while divisor * divisor <= n {
        if n % divisor == 0 {
            return false;
        }
        divisor += 2;
    }
    true
}

/// Iterate the smaller addend `a` upward from 2; the first a for which both a and n - a are prime is,
/// by construction, the lexicographically smallest pair (smallest a wins, and b = n - a is then forced).
///
/// Returns `Ok(Some([a, n - a]))`, or `Ok(None)` if no pair exists (unreachable if Goldbach's conjecture
/// holds for n). Returns `Err` if n is not an even number greater than 2.
///
/// Time Complexity: O(n * sqrt(n)) worst case (trial-division primality)
/// Space Complexity: O(1)
pub fn goldbach_pair(n: i64) -> Result<Option<[i64; 2]>, String> {
    if n <= 2 || n % 2 != 0 {
        return Err("n must be an even number greater than 2".to_string());
    }

    let mut a: i64 = 2;
    while a <= n / 2 {
        if is_prime(a) && is_prime(n - a) {
            return Ok(Some([a, n - a]));
        }
        a += 1;
    }

    Ok(None) // unreachable if Goldbach's conjecture holds for n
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

    let test_cases: Vec<[i64; 3]> = vec![
        [4, 2, 2],
        [6, 3, 3],
        [10, 3, 7], // lexicographically smaller than (5, 5)
        [28, 5, 23],
        [98, 19, 79],
        [100, 3, 97],
    ];

    let mut number: u32 = 0;
    for test_case in test_cases.iter() {
        number += 1;
        let expected: [i64; 2] = [test_case[1], test_case[2]];
        let result = goldbach_pair(test_case[0]).unwrap();
        t.check(
            number,
            result == Some(expected),
            &format!("goldbachPair({}) | Expected: {:?}, Got: {:?}", test_case[0], expected, result),
        );
    }

    let invalid: Vec<i64> = vec![2, 7];
    for &bad in invalid.iter() {
        number += 1;
        let raised = goldbach_pair(bad).is_err();
        t.check(number, raised, &format!("goldbachPair({}) raises an error (IllegalArgumentException)", bad));
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
