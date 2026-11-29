// This problem was asked by Snapchat.
//
// Given a string of digits, generate all possible valid IP address
// combinations.
//
// IP addresses must follow the format A.B.C.D, where A, B, C, and D are
// numbers between 0 and 255. Zero-prefixed numbers, such as 01 and 065, are
// not allowed, except for 0 itself.
//
// For example, given "2542540123", you should return ['254.25.40.123',
// '254.254.0.123']

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Backtracking over the four segments. Each segment takes 1 to 3 digits and must be 0..255 without a leading
/// zero (the single digit "0" is fine). Prune early: the digits left over must fit the segments still to come
/// (at least 1 and at most 3 digits each). Trying shorter segments first yields the results in the prompt's
/// order.
///
/// Returns a list of dotted strings; an empty list when none exist (including a string that is too short or
/// too long, or contains anything other than the ASCII digits 0-9).
///
/// Time Complexity: O(1) -- at most 3^4 segment choices
/// Space Complexity: O(1)
pub fn valid_ip_addresses(digits: &str) -> Vec<String> {
    let mut results: Vec<String> = Vec::new();
    if !is_all_digits(digits) || digits.len() < 4 || digits.len() > 12 {
        return results;
    }
    let mut parts: Vec<String> = Vec::new();
    place(digits, 0, &mut parts, &mut results);
    results
}

fn is_all_digits(s: &str) -> bool {
    if s.is_empty() {
        return false;
    }
    for b in s.bytes() {
        if b < b'0' || b > b'9' {
            return false;
        }
    }
    true
}

fn valid_segment(segment: &str) -> bool {
    segment.len() == 1 || (segment.as_bytes()[0] != b'0' && segment.parse::<i32>().unwrap() <= 255)
}

fn place(digits: &str, start: usize, parts: &mut Vec<String>, results: &mut Vec<String>) {
    let remaining_segments: usize = 4 - parts.len();
    let remaining_digits: usize = digits.len() - start;
    if remaining_digits < remaining_segments || remaining_digits > 3 * remaining_segments {
        return;
    }
    if remaining_segments == 0 {
        results.push(parts.join("."));
        return;
    }
    for length in 1..=3usize {
        if start + length > digits.len() {
            break;
        }
        let segment: &str = &digits[start..start + length];
        if valid_segment(segment) {
            parts.push(segment.to_string());
            place(digits, start + length, parts, results);
            parts.pop();
        }
    }
}

/// Independent oracle: try every way to place three cuts, then validate each piece.
pub fn valid_ip_addresses_brute_force(digits: &str) -> Vec<String> {
    let mut found: Vec<String> = Vec::new();
    let n: usize = digits.len();
    for a in 1..n {
        for b in (a + 1)..n {
            for c in (b + 1)..n {
                let parts: [&str; 4] = [&digits[0..a], &digits[a..b], &digits[b..c], &digits[c..]];
                let mut ok = true;
                for p in parts.iter() {
                    if p.is_empty()
                        || p.len() > 3
                        || !(*p == "0" || p.as_bytes()[0] != b'0')
                        || p.parse::<i32>().unwrap() > 255
                    {
                        ok = false;
                        break;
                    }
                }
                if ok {
                    found.push(parts.join("."));
                }
            }
        }
    }
    found
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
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

fn sorted(list: &Vec<String>) -> Vec<String> {
    let mut copy: Vec<String> = list.clone();
    copy.sort();
    copy
}

fn main() {
    let mut t = Tester { failures: 0 };
    let inputs: Vec<&str> = vec![
        "2542540123",
        "0000",
        "1111",
        "25525511135",
        "010010",
        "999",
        "1234567890123",
        "256256256256",
        "",
        "12a4",
    ];
    let expecteds: Vec<Vec<&str>> = vec![
        vec!["254.25.40.123", "254.254.0.123"],
        vec!["0.0.0.0"],
        vec!["1.1.1.1"],
        vec!["255.255.11.135", "255.255.111.35"],
        vec!["0.10.0.10", "0.100.1.0"], // no zero-prefixed segments
        vec![],                         // too short
        vec![],                         // too long
        vec![],                         // every segment is above 255
        vec![],
        vec![],
    ];

    let mut test_number: u32 = 0;
    for i in 0..inputs.len() {
        test_number += 1;
        let result: Vec<String> = valid_ip_addresses(inputs[i]);
        let expected: Vec<String> = expecteds[i].iter().map(|s| s.to_string()).collect();
        t.check(
            test_number,
            result == expected,
            &format!("'{}' | Expected: {:?}, Got: {:?}", inputs[i], expected, result),
        );
    }

    test_number += 1;
    let mut rng = Rng(37);
    let mut bad: Vec<String> = Vec::new();
    let alphabet: [char; 4] = ['0', '1', '2', '5'];
    for round in 0..600 {
        let length: usize = 4 + rng.next_int(9);
        let mut digits: String = String::new();
        for i in 0..length {
            digits.push(alphabet[rng.next_int(4)]);
        }
        if sorted(&valid_ip_addresses(&digits)) != sorted(&valid_ip_addresses_brute_force(&digits)) {
            bad.push(digits.clone());
        }
    }
    let shown: usize = std::cmp::min(3, bad.len());
    t.check(
        test_number,
        bad.is_empty(),
        &format!(
            "600 seeded random digit strings match the cut-placement oracle | Bad: {:?}",
            &bad[..shown]
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
