// This problem was asked by Microsoft.
//
// Implement a URL shortener with the following methods:
//
// shorten(url), which shortens the url into a six-character alphanumeric
// string, such as zLg6wl.
// restore(short), which expands the shortened string into the original
// url. If no such shortened string exists, return None (null).
//
// Hint: What if we enter the same URL twice?

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{HashMap, HashSet};
use std::time::{SystemTime, UNIX_EPOCH};

pub const ALPHABET: &str = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
pub const CODE_LENGTH: usize = 6;

/// Small splitmix64 generator (no `rand` crate available).
struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
    }
}

/// Builds the default generator: random six-character codes over `ALPHABET`.
fn random_generator() -> Box<dyn FnMut() -> String> {
    let seed: u64 = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_nanos() as u64)
        .unwrap_or(12345);
    let mut rng = Rng(seed);
    let alphabet: Vec<char> = ALPHABET.chars().collect();
    Box::new(move || {
        let mut code = String::with_capacity(CODE_LENGTH);
        for _ in 0..CODE_LENGTH {
            let idx = rng.next_int(alphabet.len());
            code.push(alphabet[idx]);
        }
        code
    })
}

/// Not a hashing-based scheme (there is no hash of the URL -- just a random code with collision detection and
/// retry); it lives alongside FileSyncDelta under hashing/ because both solve "two resources need a short,
/// collision-aware mapping between each other."
///
/// Keeps two maps so both directions are O(1): url -> short code, and short code -> url. `shorten` is
/// idempotent per the prompt's hint -- shortening the same url twice returns the same code instead of minting
/// (and leaking) a new one.
///
/// Time Complexity: O(1) expected per call (random-code collisions are rare; the retry loop terminates in
/// O(1) expected tries)
/// Space Complexity: O(n), one entry pair per shortened url
pub struct UrlShortener {
    url_to_code: HashMap<String, String>,
    code_to_url: HashMap<String, String>,
    code_generator: Box<dyn FnMut() -> String>,
}

impl UrlShortener {
    /// Uses random codes.
    pub fn new() -> UrlShortener {
        UrlShortener::with_generator(random_generator())
    }

    /// Uses the given generator for new codes (tests force collisions this way).
    pub fn with_generator(code_generator: Box<dyn FnMut() -> String>) -> UrlShortener {
        UrlShortener {
            url_to_code: HashMap::new(),
            code_to_url: HashMap::new(),
            code_generator,
        }
    }

    /// Returns the six-character code for the url; the same url always gets the same code.
    pub fn shorten(&mut self, url: &str) -> String {
        if let Some(existing) = self.url_to_code.get(url) {
            return existing.clone();
        }

        let mut code: String = (self.code_generator)();
        while self.code_to_url.contains_key(&code) {
            code = (self.code_generator)();
        }

        self.url_to_code.insert(url.to_string(), code.clone());
        self.code_to_url.insert(code.clone(), url.to_string());
        code
    }

    /// Returns the original url for the code, or None if no such code was issued.
    pub fn restore(&self, short_code: &str) -> Option<String> {
        self.code_to_url.get(short_code).cloned()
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

fn is_valid_code(code: &str) -> bool {
    if code.chars().count() != CODE_LENGTH {
        return false;
    }
    for c in code.chars() {
        if !ALPHABET.contains(c) {
            return false;
        }
    }
    true
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut shortener = UrlShortener::new();

    let code1 = shortener.shorten("https://example.com/a");
    t.check(
        1,
        is_valid_code(&code1),
        &format!("shorten() returns a 6-char alphanumeric code | Got: {}", code1),
    );

    let restored1 = shortener.restore(&code1);
    t.check(
        2,
        restored1.as_deref() == Some("https://example.com/a"),
        &format!("restore() round-trips | Expected: https://example.com/a, Got: {:?}", restored1),
    );

    let code2 = shortener.shorten("https://example.com/a");
    t.check(
        3,
        code2 == code1,
        &format!("shorten() is idempotent | Expected: {}, Got: {}", code1, code2),
    );

    let missing = shortener.restore("zzzzzz");
    t.check(4, missing.is_none(), &format!("restore(unknown) | Expected: None, Got: {:?}", missing));

    let mut forced: Vec<String> = vec![
        "AAAAAA".to_string(),
        "AAAAAA".to_string(),
        "BBBBBB".to_string(),
    ];
    let mut collision_shortener = UrlShortener::with_generator(Box::new(move || forced.remove(0)));
    let first_code = collision_shortener.shorten("https://a.com");
    let second_code = collision_shortener.shorten("https://b.com");
    let collision_handled = first_code == "AAAAAA" && second_code == "BBBBBB" && second_code != first_code;
    t.check(
        5,
        collision_handled,
        &format!("Collision retry yields distinct codes | first={}, second={}", first_code, second_code),
    );
    t.check(
        6,
        collision_shortener.restore("BBBBBB").as_deref() == Some("https://b.com"),
        "Second url restores correctly after collision retry",
    );

    let mut many = UrlShortener::new();
    let mut codes: HashSet<String> = HashSet::new();
    let mut all_valid = true;
    let mut all_restore = true;
    for i in 0..20_000 {
        let url = format!("https://example.com/page/{}", i);
        let code = many.shorten(&url);
        all_valid = all_valid && is_valid_code(&code);
        all_restore = all_restore && many.restore(&code).as_deref() == Some(url.as_str());
        codes.insert(code);
    }
    t.check(
        7,
        all_valid && all_restore && codes.len() == 20_000,
        &format!(
            "20000 distinct urls get 20000 distinct valid codes that all restore | Distinct: {}",
            codes.len()
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
