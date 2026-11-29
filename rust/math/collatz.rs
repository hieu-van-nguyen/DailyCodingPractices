// This problem was asked by Apple.
//
// A Collatz sequence in mathematics can be defined as follows. Starting
// with any positive integer:
//
// if n is even, the next number in the sequence is n / 2
// if n is odd, the next number in the sequence is 3n + 1
// It is conjectured that every such sequence eventually reaches the number
// 1. Test this conjecture.
//
// Bonus: What input n <= 1000000 gives the longest sequence?

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Result of `longest_collatz_start(limit)`: the start value and its number of terms.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Longest {
    pub start: i32,
    pub terms: i32,
}

/// The full sequence from n down to 1 (n and 1 included). Values are held in an i64; an Err is returned if
/// a term would overflow an i64.
///
/// Time Complexity: O(length of the sequence)
/// Space Complexity: O(length of the sequence)
///
/// Returns Err if n is below 1.
pub fn collatz_sequence(n0: i64) -> Result<Vec<i64>, String> {
    if n0 < 1 {
        return Err("n must be a positive integer".to_string());
    }
    let mut n = n0;
    let mut sequence: Vec<i64> = Vec::new();
    sequence.push(n);
    while n != 1 {
        n = next(n)?;
        sequence.push(n);
    }
    Ok(sequence)
}

fn next(n: i64) -> Result<i64, String> {
    if n % 2 == 0 {
        return Ok(n / 2);
    }
    match n.checked_mul(3) {
        Some(m) => match m.checked_add(1) {
            Some(r) => Ok(r),
            None => Err("long overflow".to_string()),
        },
        None => Err("long overflow".to_string()),
    }
}

/// Number of terms (n and 1 included, so steps + 1) of the Collatz sequence of every n in 1..limit, as a
/// vector indexed by n (index 0 is unused and left at 0).
///
/// Memoisation: a sequence started at n needs no further work once it drops below n, because the length
/// for that smaller value is already stored. Only the part above n is walked, then the stored length is added;
/// the walk is recorded and unwound so every visited value below the limit is cached too.
///
/// Time Complexity: O(limit * small constant)
/// Space Complexity: O(limit)
pub fn collatz_lengths(limit: i32) -> Result<Vec<i32>, String> {
    if limit < 0 {
        return Err("limit must not be negative".to_string());
    }
    let limit_u = limit as usize;
    let limit_l = limit as i64;
    let mut lengths: Vec<i32> = vec![0; limit_u + 1];
    if limit >= 1 {
        lengths[1] = 1;
    }
    let mut path: Vec<i64> = Vec::new();
    let mut start: usize = 2;
    while start <= limit_u {
        path.clear();
        let mut n: i64 = start as i64;
        while n > limit_l || lengths[n as usize] == 0 {
            path.push(n);
            n = next(n)?;
        }
        let known = lengths[n as usize];
        let size = path.len();
        for offset in 1..=size {
            let value = path[size - offset];
            if value <= limit_l {
                lengths[value as usize] = known + offset as i32;
            }
        }
        start += 1;
    }
    Ok(lengths)
}

/// The start and term count with the most terms among 1..limit; the smallest start wins a tie.
pub fn longest_collatz_start(limit: i32) -> Result<Longest, String> {
    if limit < 1 {
        return Err("limit must be at least 1".to_string());
    }
    let lengths = collatz_lengths(limit)?;
    let mut best: usize = 1;
    for n in 2..=(limit as usize) {
        if lengths[n] > lengths[best] {
            best = n;
        }
    }
    Ok(Longest { start: best as i32, terms: lengths[best] })
}

/// Checks that every n in 1..limit reaches 1. A sequence that reached 1 ended, so a finished memoised table
/// is the proof; a hypothetical infinite loop would simply never return. Returns true when done. This can
/// only ever confirm the conjecture for a finite range, never prove it.
pub fn test_conjecture(limit: i32) -> Result<bool, String> {
    let lengths = collatz_lengths(limit)?;
    for n in 1..=(limit as usize) {
        if lengths[n] <= 0 {
            return Ok(false);
        }
    }
    Ok(true)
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

    let result = collatz_sequence(6).unwrap();
    let expected1: Vec<i64> = vec![6, 3, 10, 5, 16, 8, 4, 2, 1];
    t.check(1, result == expected1, &format!("sequence of 6 | Got: {:?}", result));
    t.check(2, collatz_sequence(1).unwrap() == vec![1i64], "sequence of 1 is just [1]");

    let length27 = collatz_sequence(27).unwrap().len();
    t.check(
        3,
        length27 == 112,
        &format!("27 takes 111 steps, 112 terms | Expected: 112, Got: {}", length27),
    );

    let lengths = collatz_lengths(100000).unwrap();
    let mut bad: Vec<i32> = Vec::new();
    let mut n: i32 = 1;
    while n <= 100000 {
        if lengths[n as usize] as usize != collatz_sequence(n as i64).unwrap().len() {
            bad.push(n);
        }
        n += 7;
    }
    let shown = std::cmp::min(3, bad.len());
    t.check(
        4,
        bad.is_empty(),
        &format!(
            "memoised lengths match direct walks for every 7th n up to 100000 | Bad: {:?}",
            &bad[..shown]
        ),
    );

    t.check(5, test_conjecture(100000).unwrap(), "every n up to 100000 reaches 1");

    let small = longest_collatz_start(30).unwrap();
    let mut expected_start: i32 = 1;
    let mut expected_terms: i32 = 1;
    for n in 1..=30i64 {
        let terms = collatz_sequence(n).unwrap().len() as i32;
        if terms > expected_terms {
            expected_start = n as i32;
            expected_terms = terms;
        }
    }
    t.check(
        6,
        small == Longest { start: expected_start, terms: expected_terms }
            && small == Longest { start: 27, terms: 112 },
        &format!("longest start up to 30 is 27 | Got: {:?}", small),
    );

    let big = longest_collatz_start(1000000).unwrap();
    let direct = collatz_sequence(big.start as i64).unwrap().len() as i32;
    t.check(
        7,
        big.terms == direct,
        &format!(
            "bonus, n <= 1,000,000: start {} has {} terms ({} steps), confirmed by a direct walk | Got: {}",
            big.start,
            big.terms,
            big.terms - 1,
            direct
        ),
    );

    // No other start in a sample beats it; the memo table covers all of them in test 7.
    let all = collatz_lengths(1000000).unwrap();
    let mut max: i32 = 0;
    let mut all_reach = true;
    for n in 1..=1000000usize {
        max = std::cmp::max(max, all[n]);
        all_reach = all_reach && all[n] > 0;
    }
    t.check(8, max == big.terms && all_reach, "no start up to 1,000,000 is longer and all reach 1");

    let threw = collatz_sequence(0).is_err();
    t.check(9, threw, "zero is rejected with an Err (it would loop forever)");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
