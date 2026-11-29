// Given a real number n, find the square root of n. For example, given
// n = 9, return 3

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Binary search on the answer. For n >= 1 the root lies in [0, n]; for 0 <= n < 1 the root is
/// *larger* than n (sqrt(0.25) = 0.5), so the upper bound must be 1, not n. Starting from
/// hi = max(1, n) covers both cases. A fixed iteration count (200 halvings, far more than the ~60 needed to
/// exhaust double precision for moderate n) avoids the infinite loops an epsilon-based stop condition can
/// hit on floats. (For astronomically large n, beyond about 1e60, 200 halvings are no longer enough to
/// reach full precision.)
///
/// Returns `Err` for negative or non-finite input (NaN, infinities).
///
/// Time Complexity: O(1) -- a fixed number of iterations
/// Space Complexity: O(1)
pub fn sqrt_real(n: f64) -> Result<f64, String> {
    if n.is_nan() || n.is_infinite() || n < 0.0 {
        return Err("n must be a non-negative finite number".to_string());
    }
    if n == 0.0 {
        return Ok(0.0);
    }

    let mut lo: f64 = 0.0;
    let mut hi: f64 = if n > 1.0 { n } else { 1.0 };
    for _ in 0..200 {
        let mid: f64 = (lo + hi) / 2.0;
        if mid * mid > n {
            hi = mid;
        } else {
            lo = mid;
        }
    }
    Ok((lo + hi) / 2.0)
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

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / (1u64 << 53) as f64
    }
}

struct Tester {
    failures: u32,
}

impl Tester {
    fn check(&mut self, number: u32, ok: bool, description: &str) {
        println!(
            "Test {}: {} | {}",
            number,
            if ok { "PASS" } else { "FAIL" },
            description
        );
        if !ok {
            self.failures += 1;
        }
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let test_cases: Vec<(f64, f64)> = vec![
        (9.0, 3.0),
        (2.0, 1.4142135623730951),
        (0.25, 0.5), // n < 1: the root is larger than n
        (0.01, 0.1),
        (0.0, 0.0),
        (1.0, 1.0),
        (1e12, 1e6),
        (1e-8, 1e-4),
        (16.0, 4.0),
    ];

    let mut number: u32 = 0;
    for &(input, expected) in test_cases.iter() {
        number += 1;
        let result: f64 = sqrt_real(input).unwrap_or(f64::NAN);
        let ok = (result - expected).abs() <= 1e-12 * expected.max(1e-300);
        t.check(
            number,
            ok,
            &format!(
                "sqrt_real({:?}) | Expected: {:?}, Got: {:?}",
                input, expected, result
            ),
        );
    }

    let bad_inputs: Vec<f64> = vec![-4.0, f64::INFINITY];
    for &bad in bad_inputs.iter() {
        number += 1;
        match sqrt_real(bad) {
            Ok(v) => {
                t.check(
                    number,
                    false,
                    &format!(
                        "sqrt_real({:?}) | Expected: Err, Got: {:?}",
                        bad, v
                    ),
                );
            }
            Err(_) => {
                t.check(
                    number,
                    true,
                    &format!("sqrt_real({:?}) returns Err (IllegalArgumentException in Java)", bad),
                );
            }
        }
    }

    // Extras: NaN is non-finite too, and the result agrees with f64::sqrt over a range of inputs.
    number += 1;
    let nan_rejected = sqrt_real(f64::NAN).is_err();
    t.check(number, nan_rejected, "sqrt_real(NaN) returns Err");

    number += 1;
    let mut rng = Rng::new(7);
    let mut bad: u32 = 0;
    for _round in 0..2000 {
        let n: f64 = 10f64.powf(rng.next_f64() * 24.0 - 12.0);
        let expected: f64 = n.sqrt();
        let got: f64 = sqrt_real(n).unwrap_or(f64::NAN);
        if !((got - expected).abs() <= 1e-12 * expected) {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!(
            "2000 seeded random inputs between 1e-12 and 1e12 agree with f64::sqrt | Bad: {}",
            bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
