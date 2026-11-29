// This problem was asked by Google.
//
// UTF-8 is a character encoding that maps each symbol to one, two, three, or
// four bytes.
//
// For example, the Euro sign (U+20AC), corresponds to the three bytes 11100010
// 10000010 10101100. The rules for mapping characters are as follows:
//
// For a single-byte character, the first bit must be zero.
// For an n-byte character, the first byte starts with n ones and a zero. The
// other n - 1 bytes all start with 10.
// Visually, this can be represented as follows.
//
//  Bytes   |           Byte format
// -----------------------------------------------
//    1     | 0xxxxxxx
//    2     | 110xxxxx 10xxxxxx
//    3     | 1110xxxx 10xxxxxx 10xxxxxx
//    4     | 11110xxx 10xxxxxx 10xxxxxx 10xxxxxx
// Write a program that takes in an array of integers representing byte values,
// and returns whether it is a valid UTF-8 encoding.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// Returns whether the array of byte values is a valid UTF-8 encoding.
///
/// Scans the bytes once, tracking how many continuation bytes (10xxxxxx) the current character still needs.
/// With masks:
/// - expecting a lead byte: 0xxxxxxx is a whole character; 110xxxxx, 1110xxxx and 11110xxx start
///   characters of 2, 3 and 4 bytes (1, 2 and 3 continuation bytes to come); anything else (a stray
///   10xxxxxx, or 11111xxx) cannot start a character;
/// - expecting a continuation byte: it must match 10xxxxxx.
///
/// Valid iff every byte fits and no character is left unfinished at the end. An empty array encodes no
/// characters and is valid.
///
/// This checks the STRUCTURE in the prompt's table only. It does not apply the Unicode-level rules that real
/// decoders add: it accepts overlong encodings (such as C0 80 for NUL), surrogate code points and values above
/// U+10FFFF, because the prompt's rules allow them.
///
/// Every element must be an integer in 0..255, otherwise Err (that is not a byte at all, as opposed to an
/// invalid encoding, which is Ok(false)). As in the Python version the check happens while scanning, so an
/// invalid encoding found earlier returns Ok(false) before a later non-byte element is looked at.
///
/// Time Complexity: O(n)
/// Space Complexity: O(1)
pub fn is_valid_utf8(data: &[i32]) -> Result<bool, String> {
    let mut needed: i32 = 0;
    for &value in data.iter() {
        if value < 0 || value > 255 {
            return Err(format!("{} is not a byte value", value));
        }
        if needed != 0 {
            if (value & 0xC0) != 0x80 {
                return Ok(false);
            }
            needed -= 1;
        } else if (value & 0x80) == 0x00 {
            continue;
        } else if (value & 0xE0) == 0xC0 {
            needed = 1;
        } else if (value & 0xF0) == 0xE0 {
            needed = 2;
        } else if (value & 0xF8) == 0xF0 {
            needed = 3;
        } else {
            return Ok(false);
        }
    }
    Ok(needed == 0)
}

/// Independent oracle: the prompt's table written as the regular expression
/// `([\x00-\x7f]|[\xc0-\xdf][\x80-\xbf]|[\xe0-\xef][\x80-\xbf]{2}|[\xf0-\xf7][\x80-\xbf]{3})*`
/// over raw bytes, matched here by hand (the lead byte's range fixes the length, so a greedy parse is exact).
/// Only meant for inputs already in 0..255.
pub fn is_valid_utf8_by_regex(data: &[i32]) -> bool {
    let n: usize = data.len();
    let mut i: usize = 0;
    while i < n {
        let b: i32 = data[i];
        let extra: usize;
        if b >= 0x00 && b <= 0x7f {
            extra = 0;
        } else if b >= 0xc0 && b <= 0xdf {
            extra = 1;
        } else if b >= 0xe0 && b <= 0xef {
            extra = 2;
        } else if b >= 0xf0 && b <= 0xf7 {
            extra = 3;
        } else {
            return false;
        }
        if i + extra >= n && extra > 0 {
            return false;
        }
        for k in 1..(extra + 1) {
            let c: i32 = data[i + k];
            if c < 0x80 || c > 0xbf {
                return false;
            }
        }
        i += extra + 1;
    }
    true
}

/// The standard library's strict UTF-8 decoder, used only as a cross-check in the tests.
pub fn is_valid_utf8_strict(data: &[i32]) -> bool {
    let mut bytes: Vec<u8> = Vec::with_capacity(data.len());
    for &v in data.iter() {
        bytes.push(v as u8);
    }
    std::str::from_utf8(&bytes).is_ok()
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

fn unsigned(bytes: &[u8]) -> Vec<i32> {
    let mut out: Vec<i32> = Vec::with_capacity(bytes.len());
    for &b in bytes.iter() {
        out.push(b as i32);
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    let euro: Vec<i32> = vec![0b11100010, 0b10000010, 0b10101100];
    t.check(
        1,
        is_valid_utf8(&euro) == Ok(true),
        "the prompt's Euro sign | Expected: true",
    );
    let euro_text: String = "\u{20AC}".to_string();
    t.check(
        2,
        is_valid_utf8(&unsigned(euro_text.as_bytes())) == Ok(true),
        "the bytes Rust produces for the Euro sign match",
    );

    let cases: Vec<(&str, Vec<i32>, bool)> = vec![
        ("empty array", vec![], true),
        ("ASCII", vec![72, 105], true),
        ("two-byte character", vec![0xC3, 0xA9], true),
        ("four-byte character", vec![0xF0, 0x9F, 0x98, 0x80], true),
        (
            "mixed lengths",
            vec![0x41, 0xC3, 0xA9, 0xE2, 0x82, 0xAC, 0xF0, 0x9F, 0x98, 0x80, 0x7A],
            true,
        ),
        ("stray continuation byte", vec![0x80], false),
        ("continuation byte after ASCII", vec![0x41, 0xA9], false),
        ("truncated 2-byte character", vec![0xC3], false),
        ("truncated 3-byte character", vec![0xE2, 0x82], false),
        ("truncated 4-byte at the end", vec![0x41, 0xF0, 0x9F, 0x98], false),
        ("lead byte where a continuation is needed", vec![0xE2, 0x82, 0x41], false),
        ("5-byte lead 11111000", vec![0xF8, 0x80, 0x80, 0x80, 0x80], false),
        ("0xFF", vec![0xFF], false),
        ("two lead bytes in a row", vec![0xC3, 0xC3, 0xA9], false),
        ("too many continuation bytes", vec![0xC3, 0xA9, 0xA9], false),
    ];
    let mut number: u32 = 2;
    for case in cases.iter() {
        number += 1;
        let result: Result<bool, String> = is_valid_utf8(&case.1);
        let expected: bool = case.2;
        t.check(
            number,
            result == Ok(expected),
            &format!("{} | Expected: {}, Got: {:?}", case.0, expected, result),
        );
    }

    number += 1;
    t.check(
        number,
        is_valid_utf8(&[0xC0, 0x80]) == Ok(true) && !is_valid_utf8_strict(&[0xC0, 0x80]),
        "documented leniency: the overlong C0 80 matches the prompt's table, though the standard library's strict decoder rejects it",
    );

    // The Python version also rejects non-int elements (1.5, "a", None); a slice of i32 cannot hold those, so
    // only out-of-range values remain to be tested.
    number += 1;
    let mut accepted: u32 = 0;
    let out_of_range: Vec<Vec<i32>> = vec![vec![256], vec![-1], vec![i32::MAX], vec![i32::MIN]];
    for data in out_of_range.iter() {
        if is_valid_utf8(data).is_ok() {
            accepted += 1;
        }
    }
    t.check(
        number,
        accepted == 0,
        &format!(
            "non-byte values are rejected with Err (type checks of the Python test do not apply to i32 slices) | Accepted: {}",
            accepted
        ),
    );

    let mut rng = Rng(101);
    let pool: Vec<i32> = vec![
        0x00, 0x41, 0x7F, 0x80, 0xA9, 0xBF, 0xC0, 0xC3, 0xDF, 0xE0, 0xE2, 0xEF, 0xF0, 0xF4, 0xF7, 0xF8, 0xFF,
        0x82, 0xAC, 0x9F, 0x98,
    ];

    number += 1;
    let mut bad: u32 = 0;
    let mut valid_count: u32 = 0;
    let mut invalid_count: u32 = 0;
    for _round in 0..5000 {
        let len: usize = rng.next_int(7);
        let mut data: Vec<i32> = Vec::with_capacity(len);
        for _i in 0..len {
            data.push(pool[rng.next_int(pool.len())]);
        }
        let result: bool = is_valid_utf8(&data).unwrap();
        if result {
            valid_count += 1;
        } else {
            invalid_count += 1;
        }
        if result != is_valid_utf8_by_regex(&data) {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0 && valid_count > 300 && invalid_count > 300,
        &format!(
            "5000 seeded random byte arrays equal the regex form of the prompt's table ({} valid, {} invalid) | Bad: {}",
            valid_count, invalid_count, bad
        ),
    );

    number += 1;
    let mut wide_pool: Vec<i32> = pool.clone();
    for i in 0..256i32 {
        wide_pool.push(i);
    }
    bad = 0;
    let mut strict_accepts: u32 = 0;
    let mut lenient_only: u32 = 0;
    for _round in 0..3000 {
        let len: usize = rng.next_int(6);
        let mut data: Vec<i32> = Vec::with_capacity(len);
        for _i in 0..len {
            data.push(wide_pool[rng.next_int(wide_pool.len())]);
        }
        let ours: bool = is_valid_utf8(&data).unwrap();
        let strict: bool = is_valid_utf8_strict(&data);
        if strict {
            strict_accepts += 1;
        }
        if ours && !strict {
            lenient_only += 1;
        }
        if strict && !ours {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0 && strict_accepts > 100 && lenient_only > 0,
        &format!(
            "anything the standard library's strict decoder accepts is accepted here ({} such arrays; {} accepted only by the more lenient structural check) | Bad: {}",
            strict_accepts, lenient_only, bad
        ),
    );

    number += 1;
    bad = 0;
    for _round in 0..1000 {
        let mut text: String = String::new();
        let length: usize = rng.next_int(7);
        for _i in 0..length {
            let code_point: u32 = match rng.next_int(4) {
                0 => 0x20 + (rng.next_int((0x7E - 0x20 + 1) as usize) as u32),
                1 => 0xA0 + (rng.next_int((0x7FF - 0xA0 + 1) as usize) as u32),
                2 => 0x800 + (rng.next_int((0xD7FF - 0x800 + 1) as usize) as u32),
                _ => 0x10000 + (rng.next_int((0x10FFFF - 0x10000 + 1) as usize) as u32),
            };
            text.push(char::from_u32(code_point).unwrap());
        }
        if is_valid_utf8(&unsigned(text.as_bytes())) != Ok(true) {
            bad += 1;
        }
    }
    t.check(
        number,
        bad == 0,
        &format!(
            "1000 random strings encoded by Rust's own encoder are accepted | Bad: {}",
            bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
