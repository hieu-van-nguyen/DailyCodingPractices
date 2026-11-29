// This problem was asked by Facebook.
//
// We have some historical clickstream data gathered from our site anonymously using cookies. The histories contain URLs that users have visited in chronological order.
//
// Write a function that takes two users' browsing histories as input and returns the longest contiguous sequence of URLs that appear in both.
//
// For example, given the following two users' histories:
//
// user1 = ['/home', '/register', '/login', '/user', '/one', '/two']
// user2 = ['/home', '/red', '/login', '/user', '/one', '/pink']
// You should return the following:
//
// ['/login', '/user', '/one']

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp;

/// Longest common CONTIGUOUS run (longest common substring, over URLs instead of characters). run[j] is the
/// length of the common run ending at user1[i] and user2[j]: it extends the run ending at the previous pair
/// when the two URLs match, and resets to 0 when they differ. The best length and where it ends are tracked,
/// and the run is read back from user1. Only the previous row is kept. Ties go to the run that appears first
/// in user1. Returns an empty list when the histories share no URL.
///
/// Time Complexity: O(n * m)
/// Space Complexity: O(m)
pub fn longest_common_sequence(user1: &[String], user2: &[String]) -> Vec<String> {
    let mut best_length: usize = 0;
    let mut best_end: usize = 0;
    let mut previous: Vec<usize> = vec![0; user2.len() + 1];
    for i in 1..=user1.len() {
        let mut current: Vec<usize> = vec![0; user2.len() + 1];
        for j in 1..=user2.len() {
            if user1[i - 1] == user2[j - 1] {
                current[j] = previous[j - 1] + 1;
                if current[j] > best_length {
                    best_length = current[j];
                    best_end = i;
                }
            }
        }
        previous = current;
    }
    user1[(best_end - best_length)..best_end].to_vec()
}

/// Independent oracle: the length of the longest user1 slice that occurs as a slice of user2.
pub fn longest_common_by_brute_force(user1: &[String], user2: &[String]) -> usize {
    let mut longest: usize = 0;
    for start in 0..user1.len() {
        for end in (start + 1)..=user1.len() {
            let piece: &[String] = &user1[start..end];
            if occurs_in(piece, user2) {
                longest = cmp::max(longest, piece.len());
            }
        }
    }
    longest
}

fn occurs_in(piece: &[String], history: &[String]) -> bool {
    if piece.len() > history.len() {
        return false;
    }
    for k in 0..=(history.len() - piece.len()) {
        if &history[k..k + piece.len()] == piece {
            return true;
        }
    }
    false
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

/// Small deterministic generator (splitmix64) standing in for java.util.Random.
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

fn list(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for s in items.iter() {
        out.push(s.to_string());
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    let user1: Vec<String> = list(&["/home", "/register", "/login", "/user", "/one", "/two"]);
    let user2: Vec<String> = list(&["/home", "/red", "/login", "/user", "/one", "/pink"]);
    let mut result: Vec<String> = longest_common_sequence(&user1, &user2);
    t.check(
        1,
        result == list(&["/login", "/user", "/one"]),
        &format!("prompt example | Got: {:?}", result),
    );

    let test_cases: Vec<(Vec<String>, Vec<String>, Vec<String>)> = vec![
        (list(&[]), list(&[]), list(&[])),
        (list(&["a"]), list(&[]), list(&[])),
        (list(&["a"]), list(&["b"]), list(&[])),
        (list(&["a"]), list(&["a"]), list(&["a"])),
        (list(&["a", "b"]), list(&["b", "a"]), list(&["a"])),
        (list(&["a", "b", "c"]), list(&["a", "b", "c"]), list(&["a", "b", "c"])),
        (list(&["a", "b", "c", "d"]), list(&["b", "c"]), list(&["b", "c"])),
        // a gap breaks contiguity
        (list(&["a", "x", "b", "c"]), list(&["a", "b", "c"]), list(&["b", "c"])),
        // tie: the first run in user1
        (list(&["a", "b", "x", "c", "d"]), list(&["a", "b", "y", "c", "d"]), list(&["a", "b"])),
        (list(&["a", "a", "a"]), list(&["a", "a"]), list(&["a", "a"])),
    ];
    let mut test_number: u32 = 1;
    for test_case in test_cases.iter() {
        test_number += 1;
        let first: &Vec<String> = &test_case.0;
        let second: &Vec<String> = &test_case.1;
        let expected: &Vec<String> = &test_case.2;
        result = longest_common_sequence(first, second);
        t.check(
            test_number,
            result == *expected,
            &format!("{:?} vs {:?} | Expected: {:?}, Got: {:?}", first, second, expected, result),
        );
    }

    test_number += 1;
    let mut rng = Rng(191);
    let alphabet: Vec<&str> = vec!["a", "b", "c"];
    let mut bad: Vec<String> = Vec::new();
    for _round in 0..1500 {
        let mut first: Vec<String> = Vec::new();
        let mut i: usize = rng.next_int(10);
        while i > 0 {
            first.push(alphabet[rng.next_int(alphabet.len())].to_string());
            i -= 1;
        }
        let mut second: Vec<String> = Vec::new();
        let mut i2: usize = rng.next_int(10);
        while i2 > 0 {
            second.push(alphabet[rng.next_int(alphabet.len())].to_string());
            i2 -= 1;
        }
        result = longest_common_sequence(&first, &second);
        let found: bool = occurs_in(&result, &second) && occurs_in(&result, &first);
        if result.len() != longest_common_by_brute_force(&first, &second) || !found {
            bad.push(format!("{:?} vs {:?}", first, second));
        }
    }
    let first_bad: String = if bad.is_empty() { String::from("[]") } else { bad[0].clone() };
    t.check(
        test_number,
        bad.is_empty(),
        &format!(
            "1500 seeded random histories: the length equals the brute-force maximum and the run really occurs in both | Bad: {}",
            first_bad
        ),
    );

    test_number += 1;
    let mut first: Vec<String> = Vec::new();
    let mut second: Vec<String> = Vec::new();
    for i in 0..1500usize {
        first.push(format!("/page{}", i % 50));
        second.push(format!("/page{}", (i + 7) % 50));
    }
    result = longest_common_sequence(&first, &second);
    t.check(
        test_number,
        result.len() == 1493,
        &format!(
            "two 1500-click histories in O(n*m) with a single row of memory | Got length {}",
            result.len()
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
