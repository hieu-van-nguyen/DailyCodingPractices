// This problem was asked by Paypal.
//
// Read this Wikipedia article on Base64 encoding.
//
// Implement a function that converts a hex string to base64.
//
// For example, the string:
//
// deadbeef
// should produce:
//
// 3q2+7w==
//
// This problem was asked by Google.
//
// Yesterday you implemented a function that encodes a hexadecimal string into Base64.
//
// Write a function to decode a Base64 string back to a hexadecimal string.
//
// For example, the following string:
//
// 3q2+7w==
// should produce:
//
// deadbeef

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

pub const ALPHABET: &str = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const HEX: &str = "0123456789abcdef";

fn hex_value(c: char) -> i32 {
    if c >= '0' && c <= '9' {
        return c as i32 - '0' as i32;
    }
    if c >= 'a' && c <= 'f' {
        return c as i32 - 'a' as i32 + 10;
    }
    if c >= 'A' && c <= 'F' {
        return c as i32 - 'A' as i32 + 10;
    }
    -1
}

/// Base64 packs every 3 bytes (24 bits) into 4 characters of 6 bits each.
/// 1. Turn each pair of hex digits into one byte.
/// 2. For each group of 3 bytes, glue them into a 24-bit number and cut it into four 6-bit values, each an
///    index into the 64-character alphabet.
/// 3. A final group of 1 byte gives 2 characters and is padded with '=='; a final group of 2 bytes gives
///    3 characters and one '='.
///
/// deadbeef -> bytes DE AD BE EF -> '3q2+' for DE AD BE, then EF alone -> '7w' + '==' = 3q2+7w==.
///
/// Hex digits may be upper or lower case. An odd number of digits or a non-hex character (signs, spaces
/// and underscores included) returns Err. No base64 library is used in the solution.
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn hex_to_base64(hex_string: &str) -> Result<String, String> {
    let hex_chars: Vec<char> = hex_string.chars().collect();
    if hex_chars.len() % 2 != 0 {
        return Err("a hex string needs an even number of digits".to_string());
    }
    let alphabet: Vec<char> = ALPHABET.chars().collect();
    let mut data: Vec<u32> = Vec::new();
    for i in 0..hex_chars.len() / 2 {
        let high = hex_value(hex_chars[2 * i]);
        let low = hex_value(hex_chars[2 * i + 1]);
        if high < 0 || low < 0 {
            return Err("not a hexadecimal string".to_string());
        }
        data.push((high * 16 + low) as u32);
    }
    let mut output = String::new();
    let mut start: usize = 0;
    while start < data.len() {
        let chunk: usize = if data.len() - start < 3 { data.len() - start } else { 3 };
        let padding: usize = 3 - chunk;
        let mut bits: u32 = 0;
        for i in 0..3usize {
            let value: u32 = if i < chunk { data[start + i] } else { 0 };
            bits = (bits << 8) | value;
        }
        for produced in 0..(4 - padding) {
            let shift: u32 = 18 - 6 * (produced as u32);
            output.push(alphabet[((bits >> shift) & 63) as usize]);
        }
        for _ in 0..padding {
            output.push('=');
        }
        start += 3;
    }
    Ok(output)
}

/// The inverse: every 4 characters hold 24 bits, i.e. 3 bytes.
/// 1. Validate: the length is a multiple of 4, '=' appears only as 1 or 2 padding characters at the very
///    end, and everything else is in the alphabet.
/// 2. Look each character up to get its 6 bits, join the four values into a 24-bit number and split it
///    into 3 bytes; with '==' keep only the first byte, with '=' the first two.
/// 3. Write every byte as two lowercase hex digits.
///
/// 3q2+7w== -> DE AD BE EF -> deadbeef.
///
/// Returns Err for any malformed input (bad length, characters outside the
/// alphabet, misplaced padding).
///
/// Time Complexity: O(n)
/// Space Complexity: O(n)
pub fn base64_to_hex(encoded: &str) -> Result<String, String> {
    let chars: Vec<char> = encoded.chars().collect();
    if chars.len() % 4 != 0 {
        return Err("a base64 string has a length that is a multiple of 4".to_string());
    }
    let mut body_length: usize = chars.len();
    while body_length > 0 && chars[body_length - 1] == '=' {
        body_length -= 1;
    }
    let padding = chars.len() - body_length;
    if padding > 2 {
        return Err("too much padding".to_string());
    }
    for i in 0..body_length {
        if ALPHABET.find(chars[i]).is_none() {
            return Err("invalid base64 character".to_string());
        }
    }
    let hex_digits: Vec<char> = HEX.chars().collect();
    let mut result = String::new();
    let mut start: usize = 0;
    while start < chars.len() {
        let mut count: u32 = 0;
        let mut bits: u32 = 0;
        for i in start..start + 4 {
            let c = chars[i];
            if c != '=' {
                let idx = ALPHABET.find(c).unwrap() as u32;
                bits = (bits << 6) | idx;
                count += 1;
            }
        }
        bits <<= 6 * (4 - count);
        let bytes: u32 = count * 6 / 8;
        for b in 0..bytes {
            let value: u32 = (bits >> (16 - 8 * b)) & 0xFF;
            result.push(hex_digits[(value >> 4) as usize]);
            result.push(hex_digits[(value & 15) as usize]);
        }
        start += 4;
    }
    Ok(result)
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

/// Small splitmix64 generator (std has no random numbers).
struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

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

/// Independent oracle encoder (bit-stream accumulator instead of 3-byte groups); stands in for
/// java.util.Base64, which std does not have.
fn oracle_base64_encode(data: &[u8]) -> String {
    let alphabet: Vec<char> = ALPHABET.chars().collect();
    let mut out = String::new();
    let mut buffer: u32 = 0;
    let mut bit_count: u32 = 0;
    for &b in data.iter() {
        buffer = (buffer << 8) | (b as u32);
        bit_count += 8;
        while bit_count >= 6 {
            bit_count -= 6;
            out.push(alphabet[((buffer >> bit_count) & 63) as usize]);
        }
        buffer &= (1u32 << bit_count) - 1;
    }
    if bit_count > 0 {
        out.push(alphabet[((buffer << (6 - bit_count)) & 63) as usize]);
    }
    while out.len() % 4 != 0 {
        out.push('=');
    }
    out
}

/// Oracle hex parser (ASCII hex text of even length).
fn oracle_parse_hex(text: &str) -> Vec<u8> {
    let bytes: &[u8] = text.as_bytes();
    let mut data: Vec<u8> = Vec::new();
    let mut i: usize = 0;
    while i + 1 < bytes.len() {
        let pair = &text[i..i + 2];
        data.push(u8::from_str_radix(pair, 16).unwrap());
        i += 2;
    }
    data
}

fn oracle_format_hex(data: &[u8]) -> String {
    let mut s = String::new();
    for &b in data.iter() {
        s.push_str(&format!("{:02x}", b));
    }
    s
}

fn oracle_encode(hex_text: &str) -> String {
    oracle_base64_encode(&oracle_parse_hex(hex_text))
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut result: String = hex_to_base64("deadbeef").unwrap();
    t.check(
        1,
        result == "3q2+7w==",
        &format!("prompt example: deadbeef -> 3q2+7w== | Got: {}", result),
    );

    result = base64_to_hex("3q2+7w==").unwrap();
    t.check(
        2,
        result == "deadbeef",
        &format!("prompt example: 3q2+7w== -> deadbeef | Got: {}", result),
    );

    let cases: Vec<(&str, &str)> = vec![
        ("", ""),
        ("00", "AA=="),
        ("ff", "/w=="),
        ("0000", "AAA="),
        ("ffff", "//8="),
        ("000000", "AAAA"),
        ("ffffff", "////"),
        ("4d616e", "TWFu"),
        ("4d61", "TWE="),
        ("4d", "TQ=="),
        ("DEADBEEF", "3q2+7w=="),
    ];
    let mut number: u32 = 2;
    for c in cases.iter() {
        number += 1;
        let got: String = hex_to_base64(c.0).unwrap();
        t.check(
            number,
            got == c.1 && got == oracle_encode(c.0),
            &format!("'{}' | Expected: '{}', Got: '{}'", c.0, c.1, got),
        );
    }

    number += 1;
    let mut accepted = String::new();
    for bad in ["abc", "zz", "0g", "+1", " 1", "1_", "-1"].iter() {
        if hex_to_base64(bad).is_ok() {
            accepted.push_str(bad);
            accepted.push(' ');
        }
    }
    t.check(
        number,
        accepted.is_empty(),
        &format!(
            "odd length and non-hex input (including signs, spaces, underscores) return an error | Accepted: [{}]",
            accepted
        ),
    );

    number += 1;
    accepted = String::new();
    for bad in [
        "abc", "ab", "a===", "====", "ab=c", "=abc", "ab!d", "ab d", "ab-_", "A===", "\u{e9}bcd",
    ]
    .iter()
    {
        if base64_to_hex(bad).is_ok() {
            accepted.push_str(bad);
            accepted.push(' ');
        }
    }
    t.check(
        number,
        accepted.is_empty(),
        &format!(
            "bad length, bad characters and misplaced padding return an error when decoding | Accepted: [{}]",
            accepted
        ),
    );

    number += 1;
    let mut rng = Rng::new(186);
    let mut bad_count: u32 = 0;
    for round in 0..2000 {
        let len = rng.next_int(41);
        let mut data: Vec<u8> = Vec::new();
        for _ in 0..len {
            data.push((rng.next_u64() & 0xFF) as u8);
        }
        let hex_text = oracle_format_hex(&data);
        let encoded = hex_to_base64(&hex_text).unwrap();
        let decoded = base64_to_hex(&encoded).unwrap();
        if encoded != oracle_base64_encode(&data) || decoded != hex_text {
            bad_count += 1;
        }
    }
    t.check(
        number,
        bad_count == 0,
        &format!(
            "2000 seeded random byte strings (every length mod 3): encoding equals the reference Base64 encoder and decoding returns the original hex | Bad: {}",
            bad_count
        ),
    );

    number += 1;
    let mut data: Vec<u8> = Vec::new();
    for i in 0..(256 * 400usize) {
        data.push((i % 256) as u8);
    }
    let hex_text = oracle_format_hex(&data);
    let encoded = oracle_base64_encode(&data);
    let ok = hex_to_base64(&hex_text).unwrap() == encoded && base64_to_hex(&encoded).unwrap() == hex_text;
    t.check(number, ok, "102400 bytes round trip");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
