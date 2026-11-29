// This problem was asked by Grammarly.
//
// Soundex is an algorithm used to categorize phonetically, such that two names
// that sound alike but are spelled differently have the same representation.
//
// Soundex maps every name to a string consisting of one letter and three
// numbers, like M460.
//
// One version of the algorithm is as follows:
//
// 1. Remove consecutive consonants with the same sound (for example, change ck
//    -> c).
// 2. Keep the first letter. The remaining steps only apply to the rest of the
//    string.
// 3. Remove all vowels, including y, w, and h.
// 4. Replace all consonants with the following digits:
//    - b, f, p, v -> 1
//    - c, g, j, k, q, s, x, z -> 2
//    - d, t -> 3
//    - l -> 4
//    - m, n -> 5
//    - r -> 6
// 5. If you don't have three numbers yet, append zeros until you do. Keep the
//    first three numbers.
//
// Using this scheme, Jackson and Jaxen both map to J250.
//
// Implement Soundex

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// The digit (as an ASCII byte) of consonant `letter`, or 0 for vowels, y, w and h.
fn code_of(letter: char) -> u8 {
    match letter {
        'b' | 'f' | 'p' | 'v' => b'1',
        'c' | 'g' | 'j' | 'k' | 'q' | 's' | 'x' | 'z' => b'2',
        'd' | 't' => b'3',
        'l' => b'4',
        'm' | 'n' => b'5',
        'r' => b'6',
        _ => 0,
    }
}

/// Lower-cased a-z letters of the name; `None` (Java null) is an error.
fn letters_of(name: Option<&str>) -> Result<Vec<char>, String> {
    let text = match name {
        None => return Err("the name must contain at least one letter".to_string()),
        Some(t) => t,
    };
    let lowered: String = text.to_lowercase();
    let mut letters: Vec<char> = Vec::new();
    for c in lowered.chars() {
        if c >= 'a' && c <= 'z' {
            letters.push(c);
        }
    }
    Ok(letters)
}

/// Follows the prompt's steps literally.
/// 1. Collapse each run of ADJACENT consonants that share a digit (c, k and s in "Jackson" all sound alike)
///    into its first letter. This happens on the original spelling, so a vowel, y, w or h between two
///    same-sounding consonants keeps them apart (they are not consecutive).
/// 2. Keep the first letter, upper-cased.
/// 3. Drop the vowels and y, w, h from the rest.
/// 4. Turn the remaining consonants into digits.
/// 5. Pad with zeros (or cut) to exactly three digits.
///
/// Case and any non-letters (spaces, apostrophes, hyphens; accents are NOT transliterated: they are simply
/// skipped) are ignored. A name with no letters (or `None`) is an `Err`.
///
/// This is the prompt's variant. The classic NARA/Knuth rules differ in small ways (for example h and w do
/// not separate same-sounding consonants there), so "Ashcraft" is A226 here, and A261 in the classic version.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn soundex(name: Option<&str>) -> Result<String, String> {
    let letters = letters_of(name)?;
    if letters.is_empty() {
        return Err("the name must contain at least one letter".to_string());
    }
    let mut collapsed: Vec<char> = Vec::new();
    collapsed.push(letters[0]);
    for i in 1..letters.len() {
        let letter = letters[i];
        let previous = collapsed[collapsed.len() - 1];
        if code_of(letter) != 0 && code_of(previous) != 0 && code_of(letter) == code_of(previous) {
            continue;
        }
        collapsed.push(letter);
    }
    let mut digits = String::new();
    for i in 1..collapsed.len() {
        let code = code_of(collapsed[i]);
        if code != 0 {
            digits.push(code as char);
        }
    }
    let padded = format!("{}000", digits);
    let first = collapsed[0].to_ascii_uppercase();
    Ok(format!("{}{}", first, &padded[0..3]))
}

/// Independent oracle: one left-to-right pass over the letters that keeps the "digit of the previous letter"
/// in a variable instead of building intermediate lists, written differently from `soundex`.
pub fn soundex_by_scanning(name: Option<&str>) -> Result<String, String> {
    let text = match name {
        None => return Err("no letters".to_string()),
        Some(t) => t,
    };
    let mut first: Option<char> = None;
    let mut output = String::new();
    let mut previous_digit: u8 = 0;
    let lowered: String = text.to_lowercase();
    for c in lowered.chars() {
        if c < 'a' || c > 'z' {
            continue;
        }
        let digit = code_of(c); // 0 for vowels, y, w, h
        if first.is_none() {
            first = Some(c.to_ascii_uppercase());
            previous_digit = digit;
            continue;
        }
        if digit != 0 && digit != previous_digit {
            output.push(digit as char);
        }
        previous_digit = digit;
    }
    match first {
        None => Err("no letters".to_string()),
        Some(f) => {
            let padded = format!("{}000", output);
            Ok(format!("{}{}", f, &padded[0..3]))
        }
    }
}

// --- Test Suite ---

/// Small deterministic generator (splitmix64); the stream differs from java.util.Random.
struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u32) -> u32 {
        ((self.next_u64() >> 33) as u32) % bound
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

/// Soundex of a plain name, with failures turned into a visible marker string.
fn sx(name: &str) -> String {
    match soundex(Some(name)) {
        Ok(s) => s,
        Err(e) => format!("ERR({})", e),
    }
}

fn sx_scan(name: &str) -> String {
    match soundex_by_scanning(Some(name)) {
        Ok(s) => s,
        Err(e) => format!("ERR({})", e),
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    t.check(
        1,
        sx("Jackson") == "J250" && sx("Jaxen") == "J250",
        &format!("prompt example: Jackson and Jaxen both map to J250 | Got: {}, {}", sx("Jackson"), sx("Jaxen")),
    );

    let cases: Vec<(&str, &str)> = vec![
        ("Robert", "R163"),
        ("Rupert", "R163"),
        ("Rubin", "R150"),
        ("Tymczak", "T522"),
        ("Pfister", "P236"),
        ("Lee", "L000"),
        ("A", "A000"),
        ("Smith", "S530"),
        ("Smythe", "S530"),
        ("Ashcraft", "A226"),
        ("Honeyman", "H555"),
        ("Washington", "W252"),
        ("Lloyd", "L300"),
        ("Gutierrez", "G362"),
    ];
    let mut test_number: u32 = 1;
    for c in cases.iter() {
        test_number += 1;
        let result = sx(c.0);
        let scanning = sx_scan(c.0);
        t.check(
            test_number,
            result == c.1 && result == scanning,
            &format!("{} | Expected: {}, Got: {}, scanning: {}", c.0, c.1, result, scanning),
        );
    }

    test_number += 1;
    t.check(
        test_number,
        sx("JACKSON") == sx("jackson") && sx("jackson") == sx("  Jack-son ") && sx("jackson") == "J250",
        "case, spaces and hyphens do not matter",
    );

    test_number += 1;
    let mut errors: Vec<String> = Vec::new();
    let bad_inputs: Vec<Option<&str>> = vec![Some(""), Some("123"), Some(" - "), None];
    for bad in bad_inputs.iter() {
        if soundex(*bad).is_ok() {
            errors.push(format!("{:?}", bad));
        }
    }
    t.check(
        test_number,
        errors.is_empty(),
        &format!("a name with no letters (or null) is rejected (Err) | Accepted: {:?}", errors),
    );

    test_number += 1;
    let mut rng = Rng(156);
    let mut bad: Vec<String> = Vec::new();
    let mut only_four_chars = true;
    for _round in 0..3000 {
        let mut name = String::new();
        let length = 1 + rng.next_int(10);
        for _i in 0..length {
            name.push((b'a' + rng.next_int(26) as u8) as char);
        }
        let result = sx(&name);
        only_four_chars = only_four_chars && result.len() == 4;
        let rc: Vec<char> = result.chars().collect();
        let name_first: char = name.chars().next().unwrap().to_ascii_uppercase();
        let mut digits_ok = true;
        for i in 1..rc.len() {
            if !(rc[i] >= '0' && rc[i] <= '9') {
                digits_ok = false;
            }
        }
        if result != sx_scan(&name)
            || rc.len() != 4
            || !rc[0].is_ascii_uppercase()
            || !digits_ok
            || rc[0] != name_first
        {
            bad.push(name.clone());
        }
    }
    let shown = if bad.len() > 3 { &bad[..3] } else { &bad[..] };
    t.check(
        test_number,
        bad.is_empty() && only_four_chars,
        &format!(
            "3000 seeded random names: always one letter + three digits, first letter kept, and the two implementations agree | Bad: {:?}",
            shown
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
