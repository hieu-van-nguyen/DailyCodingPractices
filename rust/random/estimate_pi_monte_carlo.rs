// This problem was asked by Google.
//
// The area of a circle is defined as pi*r^2. Estimate pi to 3 decimal places
// using a Monte Carlo method.
//
// Hint: The basic equation of a circle is x^2 + y^2 = r^2.
//
// Note on precision: Monte Carlo error shrinks with roughly 1/sqrt(n), so
// reliably nailing pi to 3 decimal places (error < 0.0005) needs on the order
// of 1e7-1e8 samples, which is too slow for a quick inline test. The test
// below uses a seeded RNG and a looser tolerance (~0.01) at a smaller, fast
// sample size, which is enough to confirm the method converges correctly.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::time::{SystemTime, UNIX_EPOCH};

/// Small in-file pseudo random generator (splitmix64), standing in for java.util.Random.
pub struct Rng(u64);

impl Rng {
    pub fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    pub fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    /// Uniform double in [0, 1).
    pub fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / (1u64 << 53) as f64
    }
}

/// Error cases of `estimate_pi` (ArithmeticException / IllegalArgumentException in the Java version).
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum PiError {
    /// Zero samples: division by zero.
    ZeroSamples,
    /// A negative sample count.
    NegativeSamples,
}

fn fresh_rng() -> Rng {
    let seed: u64 = match SystemTime::now().duration_since(UNIX_EPOCH) {
        Ok(d) => d.as_nanos() as u64,
        Err(_) => 12345,
    };
    Rng::new(seed)
}

/// Same as `estimate_pi` with a freshly seeded random generator.
pub fn estimate_pi_default(num_samples: i64) -> Result<f64, PiError> {
    estimate_pi(num_samples, None)
}

/// Throws random (x, y) points into the square [-1, 1] x [-1, 1] and counts how many land inside the
/// inscribed unit circle. The ratio of hits to total samples approximates (pi * r^2) / (2r)^2 = pi / 4.
///
/// A `None` rng means a freshly seeded generator. Zero samples give `Err(PiError::ZeroSamples)`
/// (division by zero, as in Python); a negative count gives `Err(PiError::NegativeSamples)` (Python would
/// quietly return 0.0).
///
/// Time Complexity: O(numSamples)
/// Space Complexity: O(1)
pub fn estimate_pi(num_samples: i64, rng: Option<&mut Rng>) -> Result<f64, PiError> {
    if num_samples == 0 {
        return Err(PiError::ZeroSamples);
    }
    if num_samples < 0 {
        return Err(PiError::NegativeSamples);
    }
    let mut local: Rng = fresh_rng();
    let random: &mut Rng = match rng {
        Some(r) => r,
        None => &mut local,
    };
    let mut inside: i64 = 0;

    let mut i: i64 = 0;
    while i < num_samples {
        let x: f64 = -1.0 + 2.0 * random.next_f64(); // uniform in [-1, 1)
        let y: f64 = -1.0 + 2.0 * random.next_f64();
        if x * x + y * y <= 1.0 {
            inside += 1;
        }
        i += 1;
    }

    Ok(4.0 * (inside as f64) / (num_samples as f64))
}

// --- Test Suite ---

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

    let mut rng = Rng::new(42); // seeded for a deterministic, reproducible test
    let estimate: f64 = estimate_pi(1_000_000, Some(&mut rng)).unwrap_or(0.0);

    let tolerance: f64 = 0.01;
    let passed = (estimate - 3.14159).abs() < tolerance;
    t.check(
        1,
        passed,
        &format!(
            "Estimate: {:.4} | Expected: ~3.14159 (+/- {})",
            estimate, tolerance
        ),
    );

    // Sanity check: a small sample should still land in a plausible range (loose regression guard, not a
    // strict convergence proof).
    let small_estimate: f64 = estimate_pi(1_000, Some(&mut rng)).unwrap_or(0.0);
    let reasonable = 2.5 < small_estimate && small_estimate < 3.8;
    t.check(
        2,
        reasonable,
        &format!("Small-sample estimate in plausible range: {:.4}", small_estimate),
    );

    // Extra checks: the default generator path, and the invalid sample counts.
    let default_estimate: f64 = estimate_pi_default(200_000).unwrap_or(0.0);
    t.check(
        3,
        (default_estimate - std::f64::consts::PI).abs() < 0.05,
        &format!(
            "default (freshly seeded) generator also converges | Estimate: {:.4}",
            default_estimate
        ),
    );

    let zero_raises = estimate_pi(0, Some(&mut rng)) == Err(PiError::ZeroSamples);
    let negative_raises = estimate_pi(-5, Some(&mut rng)) == Err(PiError::NegativeSamples);
    t.check(
        4,
        zero_raises && negative_raises,
        "zero samples return Err(ZeroSamples), negative samples Err(NegativeSamples)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
