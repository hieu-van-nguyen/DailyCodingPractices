// This problem was asked by Google.
//
// Given a string of parentheses, write a function to compute the minimum
// number of parentheses to be removed to make the string valid (i.e. each
// open parenthesis is eventually closed).
//
// For example, given the string "()())()", you should return 1. Given the
// string ")(", you should return 2, since we must remove all of them.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// A stack tracks unmatched '(' characters. Every ')' either matches the most recent unmatched '(' (pop it) or
/// is itself unmatched (no '(' to pair with, so it must be removed). Whatever '(' remains on the stack at the
/// end never found a match either and must also be removed. The total removal count is the unmatched ')' seen
/// plus whatever is left on the stack. Characters other than parentheses are ignored.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn min_removals_to_valid(s: &str) -> i32 {
    let mut stack: Vec<char> = Vec::new();
    let mut unmatched_close: i32 = 0;

    for c in s.chars() {
        if c == '(' {
            stack.push(c);
        } else if c == ')' {
            if !stack.is_empty() {
                stack.pop();
            } else {
                unmatched_close += 1;
            }
        }
    }

    unmatched_close + stack.len() as i32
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

    let inputs: Vec<&str> = vec!["()())()", ")(", "", "()", "(((", ")))", "()()()"];
    let expecteds: Vec<i32> = vec![1, 2, 0, 0, 3, 3, 0];

    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let result = min_removals_to_valid(inputs[i]);
        t.check(
            number,
            result == expecteds[i],
            &format!("s=\"{}\" | Expected: {}, Got: {}", inputs[i], expecteds[i], result),
        );
    }

    number += 1;
    let ignored = min_removals_to_valid("a(b)c)d(");
    t.check(
        number,
        ignored == 2,
        &format!("non-parenthesis characters are ignored | Expected: 2, Got: {}", ignored),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
