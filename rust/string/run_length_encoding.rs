// This problem was asked by Amazon.
//
// Run-length encoding is a fast and simple method of encoding strings. The
// basic idea is to represent repeated successive characters as a single
// count and character. For example, the string "AAAABBBCCDAA" would be
// encoded as "4A3B2C1D2A".
//
// Implement run-length encoding and decoding. You can assume the string to
// be encoded have no digits and consists solely of alphabetic characters.
// You can assume the string to be decoded is valid.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Single pass, tracking the current run's character and length; flush "<count><char>" to the
/// output whenever the run breaks (or at the end of the string).
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn encode(s: &str) -> String {
    let chars: Vec<char> = s.chars().collect();
    if chars.is_empty() {
        return String::new();
    }

    let mut parts = String::new();
    let mut current: char = chars[0];
    let mut count: usize = 1;

    for i in 1..chars.len() {
        let c = chars[i];
        if c == current {
            count += 1;
        } else {
            parts.push_str(&count.to_string());
            parts.push(current);
            current = c;
            count = 1;
        }
    }

    parts.push_str(&count.to_string());
    parts.push(current);
    parts
}

/// Single pass, accumulating consecutive digit characters into a (possibly multi-digit) count before reading
/// the single letter that terminates the run and repeating it that many times. A count that does not fit an
/// i32 (the decoded text could not exist anyway) returns `Err` (Java threw IllegalArgumentException).
///
/// Time Complexity: O(n) where n is the length of the decoded output
/// Space Complexity: O(n)
pub fn decode(s: &str) -> Result<String, String> {
    let mut parts = String::new();
    let mut count: i32 = 0;

    for c in s.chars() {
        if c.is_ascii_digit() {
            let digit: i32 = (c as u32 - '0' as u32) as i32;
            let next: Option<i32> = count.checked_mul(10).and_then(|v| v.checked_add(digit));
            match next {
                Some(v) => count = v,
                None => return Err("run length too large".to_string()),
            }
        } else {
            for _ in 0..count {
                parts.push(c);
            }
            count = 0;
        }
    }

    Ok(parts)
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
}

fn decode_or_marker(s: &str) -> String {
    match decode(s) {
        Ok(v) => v,
        Err(e) => format!("<error: {}>", e),
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let encode_cases: Vec<(&str, &str)> = vec![
        ("AAAABBBCCDAA", "4A3B2C1D2A"),
        ("", ""),
        ("A", "1A"),
        ("ABCD", "1A1B1C1D"),
        ("AAAAAAAAAAAA", "12A"), // 12 As -- exercises multi-digit counts
    ];

    let mut test_number: u32 = 0;
    for c in encode_cases.iter() {
        test_number += 1;
        let result = encode(c.0);
        t.check(
            test_number,
            result == c.1,
            &format!("Encode | Input: '{}' | Expected: '{}', Got: '{}'", c.0, c.1, result),
        );
    }

    let decode_cases: Vec<(&str, &str)> = vec![
        ("4A3B2C1D2A", "AAAABBBCCDAA"),
        ("", ""),
        ("1A", "A"),
        ("1A1B1C1D", "ABCD"),
        ("12A", "AAAAAAAAAAAA"), // multi-digit count must be accumulated, not just the last digit
    ];

    for c in decode_cases.iter() {
        test_number += 1;
        let result = decode_or_marker(c.0);
        t.check(
            test_number,
            result == c.1,
            &format!("Decode | Input: '{}' | Expected: '{}', Got: '{}'", c.0, c.1, result),
        );
    }

    test_number += 1;
    let mut rng = Rng::new(88);
    let mut bad: u32 = 0;
    for round in 0..2000 {
        let mut sb = String::new();
        let length = rng.next_int(40);
        for _ in 0..length {
            let offset = rng.next_int(3) as u8;
            sb.push((b'A' + offset) as char);
        }
        let text = sb;
        let round_trip = decode_or_marker(&encode(&text));
        if round_trip != text {
            bad += 1;
        }
    }
    t.check(
        test_number,
        bad == 0,
        &format!("2000 seeded random strings survive decode(encode(s)) | Bad: {}", bad),
    );

    test_number += 1;
    let mut run = "Z".repeat(100_000);
    run.push('Y');
    t.check(
        test_number,
        encode(&run) == "100000Z1Y" && decode_or_marker("100000Z1Y") == run,
        "a run of 100000 characters round-trips (multi-digit count)",
    );

    test_number += 1;
    let rejected: bool = decode("99999999999A").is_err();
    t.check(
        test_number,
        rejected,
        "a run length beyond an int throws IllegalArgumentException",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
