// This problem was asked by Facebook.
//
// Given a 32-bit integer, return the number with its bits reversed.
//
// For example, given the binary number 1111 0000 1111 0000 1111 0000 1111
// 0000, return 0000 1111 0000 1111 0000 1111 0000 1111

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Reverses the 32 bits of an unsigned 32-bit value.
///
/// Repeats 32 times: shift the result left to make room, copy n's lowest bit into it, then shift n right to
/// expose the next bit. The first bit read (n's least significant) ends up as the result's most significant
/// bit.
///
/// The value is passed and returned as an `i64` holding an unsigned 32-bit value (mirroring the Java long), so
/// that the top bit does not turn into a sign bit. Convert a `u32` with `x as i64`. Returns Err if n is not
/// in [0, 2^32).
///
/// Time Complexity: O(32) = O(1)
/// Space Complexity: O(1)
pub fn reverse_bits(n: i64) -> Result<i64, String> {
    if n < 0 || n >= (1i64 << 32) {
        return Err("n must be an unsigned 32-bit integer".to_string());
    }

    let mut n: i64 = n;
    let mut result: i64 = 0;
    for _ in 0..32 {
        result = (result << 1) | (n & 1);
        n >>= 1;
    }
    Ok(result)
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

/// Small seeded generator (splitmix64) used in place of java.util.Random.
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
}

fn bin32(v: i64) -> String {
    let s: String = format!("{:b}", v);
    let pad: usize = if s.len() < 32 { 32 - s.len() } else { 0 };
    format!("{}{}", "0".repeat(pad), s)
}

fn main() {
    let mut t = Tester { failures: 0 };

    let cases: Vec<(i64, i64)> = vec![
        (0xF0F0F0F0i64, 0x0F0F0F0Fi64), // the prompt's example
        (0x00000000i64, 0x00000000i64),
        (0xFFFFFFFFi64, 0xFFFFFFFFi64),
        (0x00000001i64, 0x80000000i64),
        (0x80000000i64, 0x00000001i64),
        (0x00000002i64, 0x40000000i64),
        (0b1011i64, 0xD0000000i64), // 1011 -> 1101 followed by 28 zeros
    ];

    let mut number: u32 = 0;
    for c in cases.iter() {
        number += 1;
        let result: i64 = reverse_bits(c.0).unwrap_or(-1);
        t.check(
            number,
            result == c.1,
            &format!(
                "n={} | Expected: {}, Got: {}",
                bin32(c.0),
                bin32(c.1),
                bin32(result)
            ),
        );
    }

    // Reversing twice must return the original, for a spread of values.
    number += 1;
    let samples: Vec<i64> = vec![
        0,
        1,
        12345,
        0xDEADBEEFi64,
        0x12345678i64,
        0xFFFFFFFEi64,
        (1i64 << 31) + 1,
    ];
    let mut ok: bool = true;
    for &n in samples.iter() {
        let once: i64 = reverse_bits(n).unwrap_or(-1);
        ok &= reverse_bits(once).unwrap_or(-2) == n;
    }
    t.check(number, ok, "reversing twice restores the original");

    // Cross-check against the string-reversal formulation.
    number += 1;
    ok = true;
    for &n in samples.iter() {
        let reversed_text: String = bin32(n).chars().rev().collect();
        let parsed: i64 = i64::from_str_radix(&reversed_text, 2).unwrap_or(-1);
        ok &= reverse_bits(n).unwrap_or(-2) == parsed;
    }
    t.check(number, ok, "matches reversing the 32-character binary string");

    let bad_values: Vec<i64> = vec![-1, 1i64 << 32];
    for &bad in bad_values.iter() {
        number += 1;
        match reverse_bits(bad) {
            Ok(_) => t.check(
                number,
                false,
                &format!("n={} | Expected: Err, Got: Ok", bad),
            ),
            Err(_) => t.check(
                number,
                true,
                &format!("n={} returns Err (Java: IllegalArgumentException)", bad),
            ),
        }
    }

    // Extra check: agrees with the std library's u32::reverse_bits on random 32-bit values.
    number += 1;
    let mut rng: Rng = Rng::new(32);
    let mut bad_count: u32 = 0;
    for round in 0..5000 {
        let x: u32 = rng.next_u64() as u32;
        let expected_value: i64 = x.reverse_bits() as i64;
        if reverse_bits(x as i64).unwrap_or(-1) != expected_value {
            bad_count += 1;
        }
    }
    t.check(
        number,
        bad_count == 0,
        &format!(
            "5000 seeded random u32 values match u32::reverse_bits | Mismatches: {}",
            bad_count
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
