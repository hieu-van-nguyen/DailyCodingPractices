// This problem was asked by Google.
//
// Given a string of words delimited by spaces, reverse the words in
// string. For example, given "hello world here", return "here world hello"
//
// Follow-up: given a mutable string representation, can you perform this
// operation in-place?

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Split on single spaces and join the pieces back in reverse order. Splitting on ' ' (rather than any
/// whitespace) keeps empty pieces, so runs of repeated spaces survive in mirrored positions.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn reverse_words(s: &str) -> String {
    let mut pieces: Vec<&str> = s.split(' ').collect();
    pieces.reverse();
    pieces.join(" ")
}

fn reverse_range(chars: &mut [char], lo: i64, hi: i64) {
    let mut lo = lo;
    let mut hi = hi;
    while lo < hi {
        chars.swap(lo as usize, hi as usize);
        lo += 1;
        hi -= 1;
    }
}

/// Follow-up, for a mutable array of characters: reverse the entire buffer (which reverses word order but
/// also spells every word backwards), then reverse each word on its own to fix its spelling. Only swaps --
/// no extra buffer.
///
/// Mutates `chars` in place.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn reverse_words_in_place(chars: &mut [char]) {
    let n: i64 = chars.len() as i64;
    reverse_range(chars, 0, n - 1);

    let mut i: i64 = 0;
    while i < n {
        if chars[i as usize] == ' ' {
            i += 1;
            continue;
        }
        let mut j: i64 = i;
        while j < n && chars[j as usize] != ' ' {
            j += 1;
        }
        reverse_range(chars, i, j - 1);
        i = j;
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

struct Rng {
    state: u64,
}

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng { state: seed }
    }

    fn next_u64(&mut self) -> u64 {
        self.state = self.state.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.state;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let test_cases: Vec<(&str, &str)> = vec![
        ("hello world here", "here world hello"),
        ("single", "single"),
        ("", ""),
        ("a b", "b a"),
        ("a  b", "b  a"), // repeated space preserved in mirrored place
    ];

    let mut test_number: u32 = 0;
    for tc in test_cases.iter() {
        test_number += 1;
        let result: String = reverse_words(tc.0);
        t.check(
            test_number,
            result == tc.1,
            &format!("reverse_words(\"{}\") | Expected: \"{}\", Got: \"{}\"", tc.0, tc.1, result),
        );
    }

    for tc in test_cases.iter() {
        test_number += 1;
        let mut chars: Vec<char> = tc.0.chars().collect();
        let ptr_before = chars.as_ptr();
        reverse_words_in_place(&mut chars);
        let same_buffer: bool = chars.as_ptr() == ptr_before;
        let got: String = chars.iter().collect();
        t.check(
            test_number,
            same_buffer && got == tc.1,
            &format!(
                "in place \"{}\" | Expected: \"{}\", Got: \"{}\", same buffer: {}",
                tc.0, tc.1, got, same_buffer
            ),
        );
    }

    // Extra: the two implementations agree on strings with leading, trailing and repeated spaces.
    test_number += 1;
    let mut rng = Rng::new(77);
    let alphabet: Vec<char> = vec!['a', 'b', ' '];
    let mut bad: u32 = 0;
    for _round in 0..2000 {
        let len: usize = rng.next_int(12);
        let mut chars: Vec<char> = Vec::new();
        for _ in 0..len {
            let idx: usize = rng.next_int(3);
            chars.push(alphabet[idx]);
        }
        let s: String = chars.iter().collect();
        let mut copy: Vec<char> = chars.clone();
        reverse_words_in_place(&mut copy);
        let in_place: String = copy.iter().collect();
        if in_place != reverse_words(&s) {
            bad += 1;
        }
    }
    t.check(
        test_number,
        bad == 0,
        &format!("2000 seeded random strings: in-place version matches reverse_words | Bad: {}", bad),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
