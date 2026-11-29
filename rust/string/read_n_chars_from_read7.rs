// This problem was asked by Microsoft.
//
// Using a read7() method that returns 7 characters from a file, implement
// readN(n) which reads n characters.
//
// For example, given a file with the content "Hello world", three read7()
// returns "Hello w", "orld" and then "".

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

/// A read7()-like primitive: each call returns the next chunk (None, like Java null, or "" means end of file).
pub type Read7 = Box<dyn FnMut() -> Option<String>>;

/// Wraps a read7()-like primitive and buffers whatever it over-reads so later read_n() calls can pick up
/// exactly where the previous one left off. The buffer is the crux of the problem: a read7() chunk rarely
/// lines up with the caller's requested n, so leftover characters from one call must persist as state into
/// the next.
///
/// Time Complexity: O(n) per read_n(n) call (amortized across read7() calls, each character is buffered
/// and consumed exactly once)
/// Space Complexity: O(1) extra beyond the up-to-6-character buffer
pub struct FileReader {
    read7: Read7,
    buffer: Vec<char>,
    exhausted: bool,
}

impl FileReader {
    pub fn new(read7: Read7) -> FileReader {
        FileReader { read7: read7, buffer: Vec::new(), exhausted: false }
    }

    /// Reads up to n characters (fewer only when the file ends); n <= 0 returns "".
    pub fn read_n(&mut self, n: i32) -> String {
        let mut result = String::new();
        let mut remaining: i64 = n as i64;

        while remaining > 0 {
            if !self.buffer.is_empty() {
                let count: usize = std::cmp::min(remaining as usize, self.buffer.len());
                let taken: Vec<char> = self.buffer.drain(0..count).collect();
                for c in taken {
                    result.push(c);
                }
                remaining -= count as i64;
            } else if !self.exhausted {
                let chunk: Option<String> = (self.read7)();
                match chunk {
                    None => {
                        self.exhausted = true;
                    }
                    Some(text) => {
                        if text.is_empty() {
                            self.exhausted = true;
                        } else {
                            self.buffer = text.chars().collect();
                        }
                    }
                }
            } else {
                break;
            }
        }

        result
    }
}

/// Builds a read7()-like function that walks through a fixed string.
pub fn make_read7(content: &str) -> Read7 {
    let chars: Vec<char> = content.chars().collect();
    let mut position: usize = 0;
    Box::new(move || {
        let end: usize = std::cmp::min(chars.len(), position + 7);
        let chunk: String = chars[position..end].iter().collect();
        position += end - position;
        Some(chunk)
    })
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

    // Reproduces the prompt's exact read7() sequence: "Hello w", "orld", "".
    let mut prompt: Read7 = make_read7("Hello world");
    let first: Option<String> = prompt();
    let second: Option<String> = prompt();
    let third: Option<String> = prompt();
    t.check(
        1,
        first == Some("Hello w".to_string()) && second == Some("orld".to_string()) && third == Some(String::new()),
        "make_read7 yields the prompt's chunks \"Hello w\", \"orld\", \"\"",
    );

    let mut reader = FileReader::new(make_read7("Hello world"));

    let result1: String = reader.read_n(3);
    t.check(2, result1 == "Hel", &format!("read_n(3) | Expected: Hel, Got: \"{}\"", result1));

    // Leftover "lo w" from the first read7() call must carry over.
    let result2: String = reader.read_n(3);
    t.check(3, result2 == "lo ", &format!("read_n(3) (buffered leftover) | Expected: 'lo ', Got: \"{}\"", result2));

    // Remaining content is "world" (5 chars); asking for 10 should yield just those 5.
    let result3: String = reader.read_n(10);
    t.check(4, result3 == "world", &format!("read_n(10) past end of file | Expected: world, Got: \"{}\"", result3));

    // Further reads after exhaustion return empty.
    let result4: String = reader.read_n(5);
    t.check(5, result4 == "", &format!("read_n(5) after exhaustion | Expected: '', Got: \"{}\"", result4));

    // A single read_n() call spanning multiple read7() calls.
    let mut reader2 = FileReader::new(make_read7("abcdefghij"));
    let result5: String = reader2.read_n(9);
    t.check(
        6,
        result5 == "abcdefghi",
        &format!("read_n(9) spanning two read7() calls | Expected: abcdefghi, Got: \"{}\"", result5),
    );

    // Extra: n = 0 and negative n read nothing and consume nothing.
    let mut reader3 = FileReader::new(make_read7("abc"));
    let zero: String = reader3.read_n(0);
    let negative: String = reader3.read_n(-2);
    let rest: String = reader3.read_n(5);
    t.check(
        7,
        zero == "" && negative == "" && rest == "abc",
        "read_n(0) and read_n(-2) return \"\" without consuming input",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
