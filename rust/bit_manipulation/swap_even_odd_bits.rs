// This problem was asked by Cisco.
//
// Given an unsigned 8-bit integer, swap its even and odd bits. The 1st and
// 2nd bit should be swapped, the 3rd and 4th bit should be swapped, and so
// on.
//
// For example, 10101010 should be 01010101. 11100010 should be 11010001.
//
// Bonus: Can you do this in one line?

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Swaps the even and odd bits of an unsigned 8-bit integer.
///
/// 0xAA (10101010) selects the odd-position bits and 0x55 (01010101) the even-position ones. Shifting the
/// first group right by one and the second left by one swaps each adjacent pair; OR-ing recombines them.
/// Masking before shifting keeps the result inside 8 bits. (The body is the one-line bonus solution.)
///
/// The value is passed as an `i32` in 0..255 (mirrors the Java version); returns Err if n is outside that range.
///
/// Time Complexity: O(1)
/// Space Complexity: O(1)
pub fn swap_even_odd_bits(n: i32) -> Result<i32, String> {
    if n < 0 || n > 0xFF {
        return Err("n must be an unsigned 8-bit integer (0..255)".to_string());
    }
    Ok(((n & 0xAA) >> 1) | ((n & 0x55) << 1))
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

fn bin8(v: i32) -> String {
    format!("{:08b}", v)
}

fn main() {
    let mut t = Tester { failures: 0 };

    let cases: Vec<(i32, i32)> = vec![
        (0b10101010, 0b01010101),
        (0b11100010, 0b11010001),
        (0b00000000, 0b00000000),
        (0b11111111, 0b11111111),
        (0b00000001, 0b00000010),
        (0b00000010, 0b00000001),
        (0b01000000, 0b10000000),
        (0b00001111, 0b00001111),
    ];

    let mut number: u32 = 0;
    for &(input, expected) in cases.iter() {
        number += 1;
        let result: i32 = swap_even_odd_bits(input).unwrap();
        t.check(
            number,
            result == expected,
            &format!("n={} | Expected: {}, Got: {}", bin8(input), bin8(expected), bin8(result)),
        );
    }

    for &bad_input in [256i32, -1i32].iter() {
        number += 1;
        match swap_even_odd_bits(bad_input) {
            Ok(v) => {
                t.check(
                    number,
                    false,
                    &format!("n={} | Expected: error, Got: no error ({})", bad_input, v),
                );
            }
            Err(_) => {
                t.check(number, true, &format!("n={} raises an error (Java: IllegalArgumentException)", bad_input));
            }
        }
    }

    // Extra check: exhaustive over all 256 inputs against a bit-by-bit swap.
    number += 1;
    let mut bad: u32 = 0;
    for n in 0..256i32 {
        let mut expected: i32 = 0;
        for pair in 0..4i32 {
            let low: i32 = (n >> (2 * pair)) & 1;
            let high: i32 = (n >> (2 * pair + 1)) & 1;
            expected |= (low << (2 * pair + 1)) | (high << (2 * pair));
        }
        if swap_even_odd_bits(n).unwrap() != expected {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!("all 256 inputs match a pair-by-pair swap | Mismatches: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
