// This problem was asked by LinkedIn.
//
// You are given a string consisting of the letters x and y, such as
// xyxxxyxyy. In addition, you have an operation called flip, which changes a
// single x to y or vice versa.
//
// Determine how many times you would need to apply this operation to ensure
// that all x's come before all y's. In the preceding example, it suffices to
// flip the second and sixth characters, so you should return 2.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// The finished string must look like x...xy...y: some split point, all x before it and all y after it.
/// Splitting after position i costs (number of y's in the prefix, each flipped to x) + (number of x's in the
/// suffix, each flipped to y). Scan once, tracking the y's seen so far and the x's still ahead, and take the
/// cheapest split (including the two extremes: all x's, and all y's).
///
/// Characters other than 'x' and 'y' return `Err` (Java IllegalArgumentException). The empty string needs no
/// flips.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn min_flips(text: &str) -> Result<i32, String> {
    let bytes: &[u8] = text.as_bytes();
    let mut x_ahead: i32 = 0;
    for &c in bytes.iter() {
        if c != b'x' && c != b'y' {
            return Err("the string may contain only 'x' and 'y'".to_string());
        }
        if c == b'x' {
            x_ahead += 1;
        }
    }
    let mut y_behind: i32 = 0;
    let mut best: i32 = x_ahead; // split before everything: flip every x to y
    for &c in bytes.iter() {
        if c == b'x' {
            x_ahead -= 1;
        } else {
            y_behind += 1;
        }
        best = best.min(y_behind + x_ahead);
    }
    Ok(best)
}

/// Independent oracle: compare against every target string of the form x^i y^(n-i).
pub fn min_flips_by_brute_force(text: &str) -> i32 {
    let bytes: &[u8] = text.as_bytes();
    let n: usize = bytes.len();
    let mut best: i32 = i32::MAX;
    for i in 0..=n {
        let mut differences: i32 = 0;
        for j in 0..n {
            let target: u8 = if j < i { b'x' } else { b'y' };
            if bytes[j] != target {
                differences += 1;
            }
        }
        best = best.min(differences);
    }
    best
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

    let texts: Vec<&str> = vec!["xyxxxyxyy", "", "x", "y", "xxyy", "yyxx", "yx", "xxxx", "yyyy", "yxyxyx"];
    let expecteds: Vec<i32> = vec![2, 0, 0, 0, 0, 2, 1, 0, 0, 3];
    let mut test_number: u32 = 0;
    for i in 0..texts.len() {
        test_number += 1;
        let result: i32 = min_flips(texts[i]).unwrap_or(-1);
        t.check(
            test_number,
            result == expecteds[i] && result == min_flips_by_brute_force(texts[i]),
            &format!("\"{}\" | Expected: {}, Got: {}", texts[i], expecteds[i], result),
        );
    }

    test_number += 1;
    let mut bad: Vec<String> = Vec::new();
    let mut total: u32 = 0;
    for n in 0..=10u32 {
        for mask in 0..(1u32 << n) {
            let mut sb = String::new();
            for bit in 0..n {
                sb.push(if ((mask >> bit) & 1) == 0 { 'x' } else { 'y' });
            }
            total += 1;
            if min_flips(&sb) != Ok(min_flips_by_brute_force(&sb)) {
                bad.push(sb);
            }
        }
    }
    let bad_shown: Vec<&String> = bad.iter().take(3).collect();
    t.check(
        test_number,
        bad.is_empty() && total == 2047,
        &format!("all 2047 strings of length 0-10 match the brute force | Bad: {:?}", bad_shown),
    );

    test_number += 1;
    let threw: bool = min_flips("xyz").is_err();
    t.check(test_number, threw, "other characters return an error (IllegalArgumentException in Java)");

    test_number += 1;
    t.check(test_number, min_flips(&"yx".repeat(100_000)) == Ok(100_000), "200000 characters in linear time");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
