// This problem was asked by Facebook.
//
// Given the mapping a = 1, b = 2, ... z = 26, and an encoded message, count
// the number of ways it can be decoded.
//
// For example, the message '111' would give 3, since it could be decoded as
// 'aaa', 'ka', and 'ak'.
//
// You can assume that the messages are decodable. For example, '001' is not
// allowed.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Bottom-up DP where dp[i] is the number of ways to decode message[:i]. At each position, a single digit
/// contributes dp[i-1] ways if it is nonzero (a lone '0' can't stand alone), and the last two digits
/// contribute dp[i-2] ways if they form a valid 10-26 pair.
///
/// A None or empty message gives 0. The result is an i64 (it grows like a Fibonacci number, so it is exact
/// for messages of up to about 90 digits).
///
/// Time Complexity: O(n)
/// Space Complexity: O(1) (two rolling variables instead of a full dp array)
pub fn decode_ways(message: Option<&str>) -> i64 {
    let text: &str = match message {
        Some(m) => m,
        None => return 0,
    };
    if text.is_empty() {
        return 0;
    }

    let chars: Vec<char> = text.chars().collect();
    let n: usize = chars.len();
    // dp[i-2], dp[i-1] rolled into two_back / one_back
    let mut two_back: i64 = 1; // dp[0]: empty prefix, one way
    let mut one_back: i64 = if chars[0] != '0' { 1 } else { 0 }; // dp[1]

    for i in 2..=n {
        let mut ways: i64 = 0;
        let one_digit: char = chars[i - 1];
        let two_digit: [char; 2] = [chars[i - 2], chars[i - 1]];

        if one_digit != '0' {
            ways += one_back;
        }

        if two_digit >= ['1', '0'] && two_digit <= ['2', '6'] {
            ways += two_back;
        }

        two_back = one_back;
        one_back = ways;
    }

    one_back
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

    // The problem guarantees inputs are always decodable (e.g. '001' is
    // disallowed), so every case below is a well-formed encoded message.
    let messages: Vec<&str> = vec!["111", "12", "226", "10", "27", "1", ""];
    let expected: Vec<i64> = vec![3, 2, 3, 1, 1, 1, 0];
    for i in 0..messages.len() {
        let result: i64 = decode_ways(Some(messages[i]));
        t.check(
            (i + 1) as u32,
            result == expected[i],
            &format!("Input: '{}' | Expected: {}, Got: {}", messages[i], expected[i], result),
        );
    }

    t.check(
        (messages.len() + 1) as u32,
        decode_ways(None) == 0,
        "None message is treated like the empty message | Expected: 0",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
