// This problem was asked by Amazon.
//
// Given a string, determine whether any permutation of it is a palindrome.
//
// For example, carrace should return true, since it can be rearranged to
// form racecar, which is a palindrome. daily should return false, since
// there's no rearrangement that can form a palindrome

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// A string can be rearranged into a palindrome exactly when at most one character has an odd count: every
/// character needs a partner on the other half, except possibly one in the middle (and only when the length
/// is odd). Characters (Unicode code points) are compared exactly, so 'A' and 'a' differ and spaces count as
/// characters.
///
/// Time Complexity: O(n)
/// Space Complexity: O(k), where k is the number of distinct characters
pub fn can_form_palindrome(s: &str) -> bool {
    let mut counts: HashMap<char, i32> = HashMap::new();
    for c in s.chars() {
        let entry = counts.entry(c).or_insert(0);
        *entry += 1;
    }
    let mut odd_counts: i32 = 0;
    for (_, &count) in counts.iter() {
        if count % 2 == 1 {
            odd_counts += 1;
        }
    }
    odd_counts <= 1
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

    let inputs: Vec<&str> = vec![
        "carrace", "daily", "", "a", "aa", "ab", "aab", "aabb", "aabbc", "aabbcd", "Aa", "a a", "abcabc", "abcabd",
    ];
    let expecteds: Vec<bool> = vec![
        true, false, true, true, true, false,
        true,       // odd length, one odd count
        true,       // even length, all even counts
        true, false /* two odd counts */, false /* case-sensitive */,
        true,       // the space is a character: a, ' ', a
        true, false /* c and d each appear once */,
    ];
    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let result = can_form_palindrome(inputs[i]);
        t.check(
            number,
            result == expecteds[i],
            &format!("s=\"{}\" | Expected: {}, Got: {}", inputs[i], expecteds[i], result),
        );
    }

    number += 1;
    let smiley = "\u{1F600}"; // one character outside the BMP (two UTF-16 units in Java)
    let grin = "\u{1F601}";
    let smiley_twice = format!("{}{}", smiley, smiley);
    let smiley_a = format!("{}a{}", smiley, smiley);
    let smiley_grin = format!("{}{}", smiley, grin);
    t.check(
        number,
        can_form_palindrome(&smiley_twice) && can_form_palindrome(&smiley_a) && !can_form_palindrome(&smiley_grin),
        "characters outside the BMP are counted as single characters, not as UTF-16 halves",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
