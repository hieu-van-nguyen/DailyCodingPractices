// This problem was asked by Google.
//
// Given a string, split it into as few strings as possible such that each
// string is a palindrome.
//
// For example, given the input string racecarannakayak, return
// ["racecar", "anna", "kayak"].
//
// Given the input string abc, return ["a", "b", "c"]

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Two-stage DP.
/// 1. is_pal[j][i] says whether s[j..i) is a palindrome, filled from the inside out: s[j..i) is one when its
///    end characters match and its interior s[j+1..i-1) is one (or has length <= 1).
/// 2. best[i] = fewest pieces for the prefix s[0..i), taken over every split point j with s[j..i) a
///    palindrome: best[i] = best[j] + 1. `previous[i]` remembers the chosen j so the pieces can be rebuilt
///    by walking back from the end.
///
/// Ties are broken toward the earliest split point j (a longer last piece), so the result is deterministic;
/// the number of pieces is always minimal. An empty string gives an empty list.
///
/// Time Complexity: O(n^2)
/// Space Complexity: O(n^2) for the palindrome table
pub fn min_palindrome_partition(s: &str) -> Vec<String> {
    let chars: Vec<char> = s.chars().collect();
    let n = chars.len();
    if n == 0 {
        return Vec::new();
    }

    let mut is_pal: Vec<Vec<bool>> = vec![vec![false; n + 1]; n + 1];
    for i in 0..=n {
        is_pal[i][i] = true; // empty slice
    }
    for length in 1..=n {
        let mut j: usize = 0;
        while j + length <= n {
            let i = j + length;
            if length == 1 {
                is_pal[j][i] = true;
            } else {
                is_pal[j][i] = chars[j] == chars[i - 1] && is_pal[j + 1][i - 1];
            }
            j += 1;
        }
    }

    // n + 1 = "not reached yet" (n pieces is a real answer, e.g. "abc")
    let mut best: Vec<usize> = vec![n + 1; n + 1];
    best[0] = 0;
    let mut previous: Vec<usize> = vec![0; n + 1];
    for i in 1..=n {
        for j in 0..i {
            if is_pal[j][i] && best[j] + 1 < best[i] {
                best[i] = best[j] + 1;
                previous[i] = j;
            }
        }
    }

    let mut pieces: Vec<String> = Vec::new();
    let mut pos = n;
    while pos > 0 {
        let start = previous[pos];
        let piece: String = chars[start..pos].iter().collect();
        pieces.push(piece);
        pos = start;
    }
    pieces.reverse();
    pieces
}

/// Independent oracle: exhaustively try every first palindrome piece.
pub fn min_pieces_brute_force(s: &str) -> i32 {
    let chars: Vec<char> = s.chars().collect();
    pieces_rec(&chars)
}

fn pieces_rec(chars: &[char]) -> i32 {
    if chars.is_empty() {
        return 0;
    }
    let mut best = i32::MAX;
    for k in 1..=chars.len() {
        if is_palindrome_chars(&chars[0..k]) {
            let candidate = 1 + pieces_rec(&chars[k..]);
            if candidate < best {
                best = candidate;
            }
        }
    }
    best
}

fn is_palindrome_chars(text: &[char]) -> bool {
    let len = text.len();
    for i in 0..(len / 2) {
        if text[i] != text[len - 1 - i] {
            return false;
        }
    }
    true
}

fn is_palindrome(text: &str) -> bool {
    let chars: Vec<char> = text.chars().collect();
    is_palindrome_chars(&chars)
}

// --- Test Suite ---

/// java.util.Random (48-bit LCG) so the seeded tests see the same stream as the Java.
struct JavaRandom {
    seed: u64,
}

impl JavaRandom {
    fn new(seed: i64) -> JavaRandom {
        JavaRandom { seed: ((seed as u64) ^ 0x5DEECE66D) & ((1u64 << 48) - 1) }
    }

    fn next(&mut self, bits: u32) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66D).wrapping_add(0xB) & ((1u64 << 48) - 1);
        (self.seed >> (48 - bits)) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        if bound & (-bound) == bound {
            return (((bound as i64) * (self.next(31) as i64)) >> 31) as i32;
        }
        loop {
            let bits = self.next(31);
            let val = bits % bound;
            if bits.wrapping_sub(val).wrapping_add(bound - 1) >= 0 {
                return val;
            }
        }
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

fn strs(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for it in items.iter() {
        out.push(it.to_string());
    }
    out
}

fn valid(s: &str, pieces: &[String]) -> bool {
    let joined: String = pieces.concat();
    if joined != s {
        return false;
    }
    for piece in pieces.iter() {
        if piece.is_empty() || !is_palindrome(piece) {
            return false;
        }
    }
    true
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result: Vec<String> = min_palindrome_partition("racecarannakayak");
    t.check(
        1,
        result == strs(&["racecar", "anna", "kayak"]),
        &format!("prompt example | Expected: [racecar, anna, kayak], Got: {:?}", result),
    );

    result = min_palindrome_partition("abc");
    t.check(
        2,
        result == strs(&["a", "b", "c"]),
        &format!("no palindromes longer than 1 | Expected: [a, b, c], Got: {:?}", result),
    );

    t.check(3, min_palindrome_partition("").is_empty(), "empty string");
    t.check(4, min_palindrome_partition("a") == strs(&["a"]), "single character");

    result = min_palindrome_partition("level");
    t.check(
        5,
        result == strs(&["level"]),
        &format!("whole string is a palindrome | Got: {:?}", result),
    );

    result = min_palindrome_partition("aab");
    t.check(
        6,
        result == strs(&["aa", "b"]),
        &format!("Expected: [aa, b], Got: {:?}", result),
    );

    let mut s: String = "abacdc".to_string(); // "aba" + "cdc" = 2
    result = min_palindrome_partition(&s);
    t.check(
        7,
        valid(&s, &result) && result.len() == 2,
        &format!("two palindromes | Got: {:?}", result),
    );

    s = "abbaabc".to_string(); // minimality is verified by the oracle
    result = min_palindrome_partition(&s);
    let ok = valid(&s, &result) && (result.len() as i32) == min_pieces_brute_force(&s);
    t.check(8, ok, &format!("\"{}\" is minimal and valid | Got: {:?}", s, result));

    let mut rng = JavaRandom::new(8);
    let alphabet: Vec<char> = "abc".chars().collect();
    let mut bad: Vec<String> = Vec::new();
    for _round in 0..500 {
        let mut sb = String::new();
        let mut count = rng.next_int(12);
        while count > 0 {
            let idx = rng.next_int(alphabet.len() as i32) as usize;
            sb.push(alphabet[idx]);
            count -= 1;
        }
        s = sb;
        let pieces = min_palindrome_partition(&s);
        if !valid(&s, &pieces) || (pieces.len() as i32) != min_pieces_brute_force(&s) {
            bad.push(format!("{} -> {:?}", s, pieces));
        }
    }
    let shown = &bad[..std::cmp::min(2, bad.len())];
    t.check(
        9,
        bad.is_empty(),
        &format!("500 seeded random strings: valid pieces and minimal count match the oracle | Bad: {:?}", shown),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
