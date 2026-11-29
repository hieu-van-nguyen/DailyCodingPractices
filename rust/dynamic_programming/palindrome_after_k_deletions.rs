// This problem was asked by Google.
//
// Given a string which we can delete at most k, return whether you can
// make a palindrome.
//
// For example, given 'waterrfetawx' and a k of 2, you could delete f and x
// to get 'waterretaw'

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// The fewest deletions that turn s into a palindrome is
/// len(s) - LPS(s), where LPS is the length of the longest palindromic
/// *subsequence* (keep that subsequence, delete everything else). LPS(s)
/// equals the longest common subsequence of s and its reverse, computed
/// here with a single rolling DP row. Characters are compared as chars
/// (code points; the Java original compared UTF-16 units).
///
/// Time Complexity: O(n^2)
/// Space Complexity: O(n)
pub fn can_make_palindrome(s: &str, k: i32) -> bool {
    let chars: Vec<char> = s.chars().collect();
    let n: usize = chars.len();
    let mut reversed: Vec<char> = chars.clone();
    reversed.reverse();

    let mut previous: Vec<i32> = vec![0; n + 1];
    for i in 1..=n {
        let mut current: Vec<i32> = vec![0; n + 1];
        for j in 1..=n {
            if chars[i - 1] == reversed[j - 1] {
                current[j] = previous[j - 1] + 1;
            } else {
                current[j] = std::cmp::max(previous[j], current[j - 1]);
            }
        }
        previous = current;
    }

    let lps: i32 = previous[n];
    (n as i32) - lps <= k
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

    let test_cases: Vec<(&str, i32, bool)> = vec![
        ("waterrfetawx", 2, true),
        ("waterrfetawx", 1, false), // needs both the f and the x removed
        ("abc", 2, true),
        ("abc", 1, false),
        ("", 0, true),
        ("racecar", 0, true), // already a palindrome
        ("ab", 0, false),
        ("abcdeca", 2, true), // keep "acdca"
        ("abcdeca", 1, false),
    ];

    for i in 0..test_cases.len() {
        let s: &str = test_cases[i].0;
        let k: i32 = test_cases[i].1;
        let expected: bool = test_cases[i].2;
        let result: bool = can_make_palindrome(s, k);
        t.check(
            (i + 1) as u32,
            result == expected,
            &format!("s='{}', k={} | Expected: {}, Got: {}", s, k, expected, result),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
