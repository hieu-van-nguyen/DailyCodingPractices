// This problem was asked by Google.
//
// Given an array of strictly the characters 'R', 'G', and 'B', segregate
// the values of the array so that all the Rs come first, the Gs come
// second, and the Bs come last. You can only swap elements of the array.
//
// Do this in linear time and in-place.
//
// For example, given the array ['G', 'B', 'R', 'R', 'B', 'R', 'G'], it
// should become ['R', 'R', 'R', 'G', 'G', 'B', 'B'].

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Dutch National Flag three-way partition. Three pointers: everything before `low` is confirmed 'R',
/// everything from `low` to `mid - 1` is confirmed 'G', everything after `high` is confirmed
/// 'B'; `mid` scans the unknown middle region. A single left-to-right pass classifies and swaps each
/// element into its final zone. The slice is rearranged in place.
///
/// Time Complexity: O(n), single pass
/// Space Complexity: O(1), in-place
pub fn sort_colors(arr: &mut [char]) {
    let mut low: usize = 0;
    let mut mid: usize = 0;
    let mut high: isize = arr.len() as isize - 1;

    while (mid as isize) <= high {
        if arr[mid] == 'R' {
            arr.swap(low, mid);
            low += 1;
            mid += 1;
        } else if arr[mid] == 'G' {
            mid += 1;
        } else {
            // 'B'
            arr.swap(mid, high as usize);
            high -= 1;
        }
    }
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

/// Mirrors Java's Arrays.toString(char[]): [G, B, R]
fn show_chars(arr: &[char]) -> String {
    let mut parts: Vec<String> = Vec::new();
    for &c in arr.iter() {
        parts.push(c.to_string());
    }
    format!("[{}]", parts.join(", "))
}

fn main() {
    let mut t = Tester { failures: 0 };

    let test_cases: Vec<(&str, &str)> = vec![
        ("GBRRBRG", "RRRGGBB"),
        ("", ""),
        ("R", "R"),
        ("BGR", "RGB"),
        ("RRR", "RRR"),
        ("BBGGRR", "RRGGBB"),
    ];

    for i in 0..test_cases.len() {
        let arr: Vec<char> = test_cases[i].0.chars().collect();
        let expected: Vec<char> = test_cases[i].1.chars().collect();
        let mut result: Vec<char> = arr.clone();
        sort_colors(&mut result);
        t.check(
            (i + 1) as u32,
            result == expected,
            &format!(
                "Input: {} | Expected: {}, Got: {}",
                show_chars(&arr),
                show_chars(&expected),
                show_chars(&result)
            ),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
