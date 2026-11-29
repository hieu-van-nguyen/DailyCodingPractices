// This problem was asked by Google.
//
// Given two strings A and B, return whether or not A can be shifted some
// number of times to get B.
//
// For example, if A is abcde and B is cdeab, return true. If A is abc and
// B is acb, return false.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Every rotation of A appears as a contiguous substring of A + A, and every length-len(A) substring of
/// A + A is a rotation of A. So B is a rotation of A exactly when the lengths match and B occurs in A + A.
/// Zero shifts counts as "some number of times", so a string is a rotation of itself.
///
/// Time Complexity: O(n) with a linear-time substring search (std's `str::contains` uses the Two-Way
/// algorithm, which is linear)
/// Space Complexity: O(n)
pub fn can_shift_to(a: &str, b: &str) -> bool {
    if a.chars().count() != b.chars().count() {
        return false;
    }
    let doubled = format!("{}{}", a, a);
    doubled.contains(b)
}

/// Independent oracle: try every rotation explicitly.
pub fn can_shift_to_by_rotating(a: &str, b: &str) -> bool {
    let ac: Vec<char> = a.chars().collect();
    let bc: Vec<char> = b.chars().collect();
    if ac.len() != bc.len() {
        return false;
    }
    if ac.is_empty() {
        return true;
    }
    for shift in 0..ac.len() {
        let mut rotated: Vec<char> = Vec::new();
        rotated.extend_from_slice(&ac[shift..]);
        rotated.extend_from_slice(&ac[..shift]);
        if rotated == bc {
            return true;
        }
    }
    false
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

/// Small splitmix64 generator (std has no random numbers).
struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }

    fn next_bool(&mut self) -> bool {
        self.next_int(2) == 1
    }
}

fn random_string(rng: &mut Rng) -> String {
    let length = rng.next_int(7);
    let mut sb = String::new();
    for _ in 0..length {
        let offset = rng.next_int(2) as u8;
        sb.push((b'a' + offset) as char);
    }
    sb
}

fn rotate(s: &str, shift: usize) -> String {
    let chars: Vec<char> = s.chars().collect();
    if chars.is_empty() {
        return String::new();
    }
    let sh = shift % chars.len();
    let mut out = String::new();
    for c in chars[sh..].iter() {
        out.push(*c);
    }
    for c in chars[..sh].iter() {
        out.push(*c);
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    let pairs: Vec<(&str, &str)> = vec![
        ("abcde", "cdeab"),
        ("abc", "acb"), // same letters, not a rotation
        ("", ""),
        ("a", "a"),
        ("abc", "abcd"), // different lengths
        ("abab", "baba"), // periodic string
        ("aab", "aba"),
        ("abcde", "abced"),
    ];
    let expecteds: Vec<bool> = vec![true, false, true, true, false, true, true, false];

    let mut test_number: u32 = 0;
    for i in 0..pairs.len() {
        test_number += 1;
        let result = can_shift_to(pairs[i].0, pairs[i].1);
        t.check(
            test_number,
            result == expecteds[i],
            &format!(
                "A='{}', B='{}' | Expected: {}, Got: {}",
                pairs[i].0, pairs[i].1, expecteds[i], result
            ),
        );
    }

    test_number += 1;
    let mut rng = Rng::new(77);
    let mut bad: u32 = 0;
    for round in 0..3000 {
        let a = random_string(&mut rng);
        let b: String = if rng.next_bool() {
            random_string(&mut rng)
        } else {
            let shift = rng.next_int(a.chars().count() + 1);
            rotate(&a, shift)
        };
        if can_shift_to(&a, &b) != can_shift_to_by_rotating(&a, &b) {
            bad += 1;
        }
    }
    t.check(
        test_number,
        bad == 0,
        &format!("3000 seeded random pairs match trying every rotation | Mismatches: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
