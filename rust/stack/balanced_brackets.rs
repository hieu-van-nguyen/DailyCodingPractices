// This problem was asked by Facebook.
//
// Given a string of round, curly, and square open and closing brackets,
// return whether the brackets are balanced (well-formed).
//
// For example, given the string "([])[]({})", you should return true.
//
// Given the string "([)]" or "((()", you should return false.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Push every opening bracket. On a closing bracket, it must match the bracket on top of the stack (LIFO
/// order); any mismatch, or a closing bracket with nothing left to match, means the string is invalid.
/// Leftover openers at the end also mean the string is invalid. Any other character is ignored.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn is_balanced(s: &str) -> bool {
    let mut stack: Vec<u8> = Vec::new();
    for &c in s.as_bytes() {
        let opener: u8 = match c {
            b')' => b'(',
            b']' => b'[',
            b'}' => b'{',
            _ => 0,
        };
        if c == b'(' || c == b'[' || c == b'{' {
            stack.push(c);
        } else if opener != 0 {
            match stack.pop() {
                Some(top) => {
                    if top != opener {
                        return false;
                    }
                }
                None => return false,
            }
        }
    }
    stack.is_empty()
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
    let inputs: Vec<&str> = vec!["([])[]({})", "([)]", "((()", "", "()", "(]", "([{}])", ")(", "(((())))"];
    let expected: Vec<bool> = vec![true, false, false, true, true, false, true, false, true];
    let mut number: u32 = 0;
    for i in 0..inputs.len() {
        number += 1;
        let result = is_balanced(inputs[i]);
        t.check(
            number,
            result == expected[i],
            &format!("Input: \"{}\" | Expected: {}, Got: {}", inputs[i], expected[i], result),
        );
    }

    // Extra checks: other characters are ignored, and very deep nesting works (the stack is iterative).
    number += 1;
    t.check(
        number,
        is_balanced("a(b[c]{d}e)f") && !is_balanced("a(b]c") && is_balanced("no brackets at all"),
        "characters other than brackets are ignored",
    );

    number += 1;
    let depth: usize = 500_000;
    let deep: String = format!("{}{}", "([{".repeat(depth), "}])".repeat(depth));
    let deeper: String = format!("{})", deep);
    t.check(
        number,
        is_balanced(&deep) && !is_balanced(&deeper),
        &format!("{} nested brackets without recursion", 3 * depth),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
