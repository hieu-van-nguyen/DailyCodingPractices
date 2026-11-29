// This problem was asked by Microsoft.
//
// You have n fair coins and you flip them all at the same time. Any that
// come up tails you set aside.
//
// The ones that come up heads you flip again. How many rounds do you
// expect to play before only one coin remains?
//
// Write a function that, given n, returns the number of rounds you'd
// expect to play until one coin remains.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Exact expectation by recursion on the number of coins left.
///
/// Interpretation: play stops as soon as *at most one* coin remains. (A round can knock out every
/// remaining coin, e.g. two coins both landing tails; the prompt doesn't say what happens then, and "stop when
/// no more than one coin is left" is the simplest consistent reading.) So E(0) = E(1) = 0.
///
/// For m >= 2 coins, each round leaves k of them with probability C(m, k) / 2^m, so
/// E(m) = 1 + sum_k C(m, k) / 2^m * E(k). The k = m term is E(m) itself (no coin was removed), so solving for
/// E(m) gives E(m) = (1 + sum_{k=1}^{m-1} C(m, k) / 2^m * E(k)) / (1 - 2^-m). Binomial weights are computed
/// with logarithms of factorials (a table of ln(i!) built by summation is used) so large
/// n doesn't overflow. The result grows like log2(n), matching the intuition that each round roughly halves
/// the coins.
///
/// Time Complexity: O(n^2)
/// Space Complexity: O(n)
///
/// Returns `Err` if n is negative.
pub fn expected_rounds(n: i32) -> Result<f64, String> {
    if n < 0 {
        return Err("n must be non-negative".to_string());
    }
    let n = n as usize;
    let mut log_factorial: Vec<f64> = vec![0.0; n + 2]; // log_factorial[i] = ln(i!)
    for i in 2..=(n + 1) {
        log_factorial[i] = log_factorial[i - 1] + (i as f64).ln();
    }

    let mut expected: Vec<f64> = vec![0.0; n + 1];
    let ln2: f64 = 2.0f64.ln();
    for m in 2..=n {
        let mut total: f64 = 0.0;
        for k in 1..m {
            let weight = (log_factorial[m] - log_factorial[k] - log_factorial[m - k] - (m as f64) * ln2).exp();
            total += weight * expected[k];
        }
        expected[m] = (1.0 + total) / (1.0 - 2.0f64.powf(-(m as f64)));
    }
    Ok(expected[n])
}

/// Small splitmix64 generator (no external crates); Java used java.util.Random with a seed.
pub struct Rng(u64);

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
        (self.next_u64() >> 11) as f64 / 9007199254740992.0
    }
}

/// Direct simulation, used only as an independent cross-check.
pub fn simulate_rounds(n: i32, rng: &mut Rng) -> i32 {
    let mut n = n;
    let mut rounds: i32 = 0;
    while n > 1 {
        let mut heads: i32 = 0;
        for _ in 0..n {
            if rng.next_f64() < 0.5 {
                heads += 1;
            }
        }
        n = heads;
        rounds += 1;
    }
    rounds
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

fn close(a: f64, b: f64) -> bool {
    (a - b).abs() <= 1e-9
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result: f64 = expected_rounds(1).unwrap();
    t.check(1, result == 0.0, &format!("one coin needs no rounds | Expected: 0, Got: {:?}", result));

    result = expected_rounds(0).unwrap();
    t.check(2, result == 0.0, &format!("no coins | Expected: 0, Got: {:?}", result));

    // Two coins: play ends unless both land heads (prob 1/4), so the expected number of rounds is 1 / (3/4) = 4/3.
    result = expected_rounds(2).unwrap();
    t.check(3, close(result, 4.0 / 3.0), &format!("n=2 | Expected: {}, Got: {}", 4.0 / 3.0, result));

    // Hand-derived: E(3) = (1 + 3 * (4/3) / 8) / (7/8) = 12/7.
    result = expected_rounds(3).unwrap();
    t.check(4, close(result, 12.0 / 7.0), &format!("n=3 | Expected: {}, Got: {}", 12.0 / 7.0, result));

    if expected_rounds(-1).is_err() {
        t.check(5, true, "n=-1 raises an error (IllegalArgumentException)");
    } else {
        t.check(5, false, "n=-1 | Expected: error (IllegalArgumentException), Got: no error");
    }

    result = expected_rounds(1024).unwrap();
    t.check(
        6,
        9.5 < result && result < 10.5,
        &format!("n=1024 is about log2(1024)=10 | Expected: 9.5 < E < 10.5, Got: {}", result),
    );

    // Cross-check the recursion against an independent Monte Carlo simulation. The generator is seeded, so this
    // is deterministic.
    let mut rng = Rng::new(12345);
    let trials: i32 = 20000;
    let mut total_rounds: i64 = 0;
    for _ in 0..trials {
        total_rounds += simulate_rounds(8, &mut rng) as i64;
    }
    let simulated: f64 = total_rounds as f64 / trials as f64;
    let exact: f64 = expected_rounds(8).unwrap();
    t.check(
        7,
        (simulated - exact).abs() < 0.05,
        &format!("n=8 simulation (seeded) vs recursion | Exact: {:.4}, Simulated: {:.4}", exact, simulated),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
