// This problem was asked by Facebook.
//
// Mastermind is a two-player game in which the first player attempts to guess the secret code of the second. In this version, the code may be any six-digit number with all distinct digits.
//
// Each turn the first player guesses some number, and the second player responds by saying how many digits in this number correctly matched their location in the secret code. For example, if the secret code were 123456, then a guess of 175286 would score two, since 1 and 6 were correctly placed.
//
// Write an algorithm which, given a sequence of guesses and their scores, determines whether there exists some secret code that could have produced them.
//
// For example, for the following scores you should return True, since they correspond to the secret code 123456:
//
// {175286: 2, 293416: 3, 654321: 0}
// However, it is impossible for any key to result in the following scores, so in this case you should return False:
//
// {123456: 4, 345678: 4, 567890: 4}

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

const CODE_LENGTH: usize = 6;

/// Backtracking over the six positions of the secret, left to right, trying each unused digit. For every guess
/// we keep how many of its digits matched so far, and abandon a partial code as soon as it cannot lead to the
/// required score: matches so far > score (already too many), or matches so far + positions left < score
/// (cannot reach the score). A complete code that survives satisfies every score. The search space is at most
/// 10*9*8*7*6*5 = 151200 codes and pruning usually cuts it far lower. The code must be a genuine six-digit
/// number: distinct digits, no leading zero.
///
/// `guesses` is a slice of `[guess, score]` pairs (so the same guess may appear twice with
/// different scores); each guess must be a six-digit integer (100000..999999, digits may repeat in a guess)
/// and each score a count from 0 to 6, and each pair must have exactly two entries, otherwise
/// Err (Java throws IllegalArgumentException). Returns Ok(Some(code)) for a consistent code, or Ok(None) if
/// no code exists.
///
/// Time Complexity: O(10!/4! * G) worst case, a constant for the fixed code length (G guesses)
/// Space Complexity: O(G)
pub fn find_code(guesses: &[Vec<i32>]) -> Result<Option<i32>, String> {
    let count: usize = guesses.len();
    let mut digits_of: Vec<Vec<i32>> = Vec::new();
    let mut scores: Vec<i32> = Vec::new();
    for pair in guesses {
        if pair.len() != 2 {
            return Err("each entry must be a {guess, score} pair".to_string());
        }
        let guess: i32 = pair[0];
        let score: i32 = pair[1];
        if guess < 100000 || guess > 999999 {
            return Err(format!("guess must be a six-digit integer, got {}", guess));
        }
        if score < 0 || score > CODE_LENGTH as i32 {
            return Err(format!("score must be between 0 and {}, got {}", CODE_LENGTH, score));
        }
        digits_of.push(digits(guess));
        scores.push(score);
    }

    let mut matches: Vec<i32> = vec![0; count];
    let mut code: Vec<i32> = vec![0; CODE_LENGTH];
    let mut used: Vec<bool> = vec![false; 10];
    if !place(0, &digits_of, &scores, &mut matches, &mut code, &mut used) {
        return Ok(None);
    }
    let mut value: i32 = 0;
    for &digit in code.iter() {
        value = value * 10 + digit;
    }
    Ok(Some(value))
}

/// The six decimal digits of a six-digit number.
fn digits(guess: i32) -> Vec<i32> {
    let text: String = guess.to_string();
    let bytes: &[u8] = text.as_bytes();
    let mut result: Vec<i32> = vec![0; CODE_LENGTH];
    for i in 0..CODE_LENGTH {
        result[i] = (bytes[i] - b'0') as i32;
    }
    result
}

/// Convenience overload taking an ordered list of `(guess, score)` entries (the `{guess: score}` map of the prompt).
pub fn find_code_map(guesses: &[(i32, i32)]) -> Result<Option<i32>, String> {
    let mut pairs: Vec<Vec<i32>> = Vec::new();
    for &(guess, score) in guesses {
        pairs.push(vec![guess, score]);
    }
    find_code(&pairs)
}

fn place(
    position: usize,
    digits_of: &Vec<Vec<i32>>,
    scores: &Vec<i32>,
    matches: &mut Vec<i32>,
    code: &mut Vec<i32>,
    used: &mut Vec<bool>,
) -> bool {
    if position == CODE_LENGTH {
        for g in 0..scores.len() {
            if matches[g] != scores[g] {
                return false;
            }
        }
        return true;
    }
    let left_after: i32 = (CODE_LENGTH - position - 1) as i32;
    for digit in 0..10usize {
        if used[digit] || (position == 0 && digit == 0) {
            continue;
        }
        let mut ok: bool = true;
        for g in 0..scores.len() {
            if digits_of[g][position] == digit as i32 {
                matches[g] += 1;
            }
        }
        for g in 0..scores.len() {
            if matches[g] > scores[g] || matches[g] + left_after < scores[g] {
                ok = false;
                break;
            }
        }
        if ok {
            used[digit] = true;
            code[position] = digit as i32;
            if place(position + 1, digits_of, scores, matches, code, used) {
                return true;
            }
            used[digit] = false;
        }
        for g in 0..scores.len() {
            if digits_of[g][position] == digit as i32 {
                matches[g] -= 1;
            }
        }
    }
    false
}

/// True if some secret code could have produced all of the scores.
pub fn is_consistent(guesses: &[Vec<i32>]) -> Result<bool, String> {
    let found: Option<i32> = find_code(guesses)?;
    Ok(found.is_some())
}

/// True if some secret code could have produced all of the scores (map form).
pub fn is_consistent_map(guesses: &[(i32, i32)]) -> Result<bool, String> {
    let found: Option<i32> = find_code_map(guesses)?;
    Ok(found.is_some())
}

/// Independent oracle: test every code (arrangements of 6 distinct digits, no leading zero) against every
/// guess.
pub fn is_consistent_by_brute_force(guesses: &[(i32, i32)]) -> bool {
    let mut code: Vec<i32> = vec![0; CODE_LENGTH];
    let mut used: Vec<bool> = vec![false; 10];
    brute_force(&mut code, 0, &mut used, guesses)
}

fn brute_force(code: &mut Vec<i32>, position: usize, used: &mut Vec<bool>, pairs: &[(i32, i32)]) -> bool {
    if position == CODE_LENGTH {
        for &(guess, expected) in pairs {
            if score(&code[..], guess) != expected {
                return false;
            }
        }
        return true;
    }
    let start: usize = if position == 0 { 1 } else { 0 };
    for digit in start..10usize {
        if used[digit] {
            continue;
        }
        used[digit] = true;
        code[position] = digit as i32;
        if brute_force(code, position + 1, used, pairs) {
            return true;
        }
        used[digit] = false;
    }
    false
}

fn score(code: &[i32], guess: i32) -> i32 {
    let text: String = guess.to_string();
    let bytes: &[u8] = text.as_bytes();
    let mut matched: i32 = 0;
    for i in 0..CODE_LENGTH {
        if (bytes[i] - b'0') as i32 == code[i] {
            matched += 1;
        }
    }
    matched
}

// --- Test Suite ---

/// Re-implementation of java.util.Random so the Java seeds give the same streams.
struct JavaRandom {
    seed: u64,
}

impl JavaRandom {
    fn new(seed: i64) -> JavaRandom {
        JavaRandom { seed: ((seed as u64) ^ 0x5DEECE66D_u64) & ((1u64 << 48) - 1) }
    }

    fn next(&mut self, bits: u32) -> i32 {
        self.seed = self.seed.wrapping_mul(0x5DEECE66D_u64).wrapping_add(0xB_u64) & ((1u64 << 48) - 1);
        (self.seed >> (48 - bits)) as i32
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        let mut r: i32 = self.next(31);
        let m: i32 = bound - 1;
        if (bound & m) == 0 {
            r = (((bound as i64) * (r as i64)) >> 31) as i32;
        } else {
            let mut u: i32 = r;
            loop {
                r = u % bound;
                if u.wrapping_sub(r).wrapping_add(m) >= 0 {
                    break;
                }
                u = self.next(31);
            }
        }
        r
    }

    /// Same algorithm as java.util.Collections.shuffle(list, rnd) on a RandomAccess list.
    fn shuffle<T>(&mut self, list: &mut Vec<T>) {
        let mut i: usize = list.len();
        while i > 1 {
            let j: usize = self.next_int(i as i32) as usize;
            list.swap(i - 1, j);
            i -= 1;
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

/// Like a LinkedHashMap put: replace the value of an existing key, otherwise append.
fn map_put(map: &mut Vec<(i32, i32)>, key: i32, value: i32) {
    for entry in map.iter_mut() {
        if entry.0 == key {
            entry.1 = value;
            return;
        }
    }
    map.push((key, value));
}

fn map(key_values: &[i32]) -> Vec<(i32, i32)> {
    let mut result: Vec<(i32, i32)> = Vec::new();
    let mut i: usize = 0;
    while i + 1 < key_values.len() {
        map_put(&mut result, key_values[i], key_values[i + 1]);
        i += 2;
    }
    result
}

fn pairs(key_values: &[i32]) -> Vec<Vec<i32>> {
    let mut result: Vec<Vec<i32>> = Vec::new();
    let mut i: usize = 0;
    while i + 1 < key_values.len() {
        result.push(vec![key_values[i], key_values[i + 1]]);
        i += 2;
    }
    result
}

/// Test helper: consistency of well-formed input (malformed input counts as false).
fn consistent(guesses: &[Vec<i32>]) -> bool {
    is_consistent(guesses).unwrap_or(false)
}

fn consistent_map(guesses: &[(i32, i32)]) -> bool {
    is_consistent_map(guesses).unwrap_or(false)
}

fn main() {
    let mut t = Tester { failures: 0 };
    let first: Vec<(i32, i32)> = map(&[175286, 2, 293416, 3, 654321, 0]);
    let result: Option<i32> = find_code_map(&first).unwrap_or(None);
    t.check(
        1,
        consistent_map(&first) && result.is_some(),
        &format!("prompt example 1: consistent (123456 works) | Got: {:?}", result),
    );

    let mut checks: bool = result.is_some();
    if let Some(found) = result {
        let mut code: Vec<i32> = vec![0; CODE_LENGTH];
        let code_text: String = found.to_string();
        let code_bytes: &[u8] = code_text.as_bytes();
        let mut seen: Vec<bool> = vec![false; 10];
        let mut distinct: bool = code_text.len() == CODE_LENGTH;
        let mut i: usize = 0;
        while distinct && i < CODE_LENGTH {
            code[i] = (code_bytes[i] - b'0') as i32;
            distinct = !seen[code[i] as usize];
            seen[code[i] as usize] = true;
            i += 1;
        }
        for &(key, value) in first.iter() {
            checks = checks && score(&code, key) == value;
        }
        checks = checks && distinct;
    }
    t.check(
        2,
        checks,
        &format!("the code returned reproduces every score and has six distinct digits | Code: {:?}", result),
    );

    let second: Vec<(i32, i32)> = map(&[123456, 4, 345678, 4, 567890, 4]);
    t.check(
        3,
        !consistent_map(&second) && find_code_map(&second).unwrap_or(Some(0)).is_none(),
        "prompt example 2: impossible",
    );

    let perfect: Option<i32> = find_code_map(&map(&[123456, 6])).unwrap_or(None);
    let empty_guesses: Vec<(i32, i32)> = Vec::new();
    t.check(
        4,
        consistent_map(&empty_guesses) && consistent_map(&map(&[123456, 6])) && perfect == Some(123456),
        "no guesses, or a perfect score, are consistent",
    );

    t.check(
        5,
        !consistent(&pairs(&[123456, 6, 123456, 5])) && consistent(&pairs(&[123456, 5])),
        "the same guess with two different scores is rejected, while a lone score of 5 is possible (the sixth digit comes from 0, 7, 8 or 9)",
    );

    t.check(
        6,
        !consistent_map(&map(&[112233, 6])) && consistent_map(&map(&[112233, 2])),
        "a guess with repeated digits can never score 6 but can score less",
    );

    let mut test_number: u32 = 6;
    // Python also rejects a str guess and a float score; those cannot be expressed with int pairs, so they are
    // replaced by a pair of the wrong length.
    let malformed: Vec<Vec<Vec<i32>>> = vec![
        pairs(&[12345, 1]),
        pairs(&[1234567, 1]),
        pairs(&[123456, 7]),
        pairs(&[123456, -1]),
        pairs(&[-12345, 1]),
        vec![vec![123456]],
    ];
    let mut errors: Vec<String> = Vec::new();
    for bad in malformed.iter() {
        if find_code(bad).is_ok() {
            if bad[0].len() > 0 {
                errors.push(bad[0][0].to_string());
            } else {
                errors.push("?".to_string());
            }
        }
    }
    test_number += 1;
    t.check(
        test_number,
        errors.is_empty(),
        &format!("malformed guesses or scores raise IllegalArgumentException | Accepted: {:?}", errors),
    );

    let mut rng = JavaRandom::new(165);
    test_number += 1;
    let mut bad: Vec<String> = Vec::new();
    for round in 0..300 {
        let mut secret: Vec<i32> = vec![0; CODE_LENGTH];
        secret[0] = 1 + rng.next_int(9);
        let mut pool: Vec<i32> = Vec::new();
        for d in 0..10 {
            if d != secret[0] {
                pool.push(d);
            }
        }
        rng.shuffle(&mut pool);
        for i in 1..CODE_LENGTH {
            secret[i] = pool[i - 1];
        }
        let mut guesses: Vec<(i32, i32)> = Vec::new();
        let games: i32 = 1 + rng.next_int(5);
        for k in 0..games {
            let mut guess: i32 = 1 + rng.next_int(9);
            for i in 1..CODE_LENGTH {
                guess = guess * 10 + rng.next_int(10);
            }
            let s: i32 = score(&secret, guess);
            map_put(&mut guesses, guess, s);
        }
        if !consistent_map(&guesses) {
            bad.push(format!("{:?}", guesses));
        }
    }
    let shown: usize = bad.len().min(1);
    t.check(
        test_number,
        bad.is_empty(),
        &format!(
            "300 seeded random games generated from a hidden secret are all reported consistent | Bad: [{}]",
            bad[0..shown].join(", ")
        ),
    );

    test_number += 1;
    bad = Vec::new();
    let mut inconsistent: i32 = 0;
    for round in 0..40 {
        let mut guesses: Vec<(i32, i32)> = Vec::new();
        let games: i32 = 2 + rng.next_int(3);
        for k in 0..games {
            let key: i32 = 100000 + rng.next_int(900000);
            let value: i32 = rng.next_int(6);
            map_put(&mut guesses, key, value);
        }
        let expected: bool = is_consistent_by_brute_force(&guesses);
        if !expected {
            inconsistent += 1;
        }
        if consistent_map(&guesses) != expected {
            bad.push(format!("{:?}", guesses));
        }
    }
    let shown2: usize = bad.len().min(1);
    t.check(
        test_number,
        bad.is_empty(),
        &format!(
            "40 seeded random score sets (so {} are impossible) match the exhaustive check over all codes | Bad: [{}]",
            inconsistent,
            bad[0..shown2].join(", ")
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
