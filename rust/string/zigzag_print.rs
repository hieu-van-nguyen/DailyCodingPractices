// This problem was asked by PayPal.
//
// Given a string and a number of lines k, print the string in zigzag form.
// In zigzag, characters are printed out diagonally from top left to bottom
// right until reaching the kth line, then back up to top right, and so on.
//
// For example, given the sentence "thisisazigzag" and k = 4, you should
// print:
//
// t     a     g
//  h   s z   a
//   i i   i z
//    s     g

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

fn rstrip(chars: &[char]) -> String {
    let mut end = chars.len();
    while end > 0 && chars[end - 1].is_whitespace() {
        end -= 1;
    }
    chars[..end].iter().collect()
}

/// Character i of the text is printed in column i. Its line follows a bouncing counter: it moves down one
/// line at a time until it reaches line k - 1, then up until line 0, and so on. Each character is written
/// into its line's row of spaces, and every line is returned without trailing spaces. Exactly k lines are
/// returned (lines the text never reaches are empty strings), and k = 1 gives the text itself. Characters are
/// Unicode scalar values (`char`).
///
/// Returns `Err` for k < 1.
///
/// Time Complexity: O(n * k) to build k rows of n cells
/// Space Complexity: O(n * k)
pub fn zigzag_lines(text: &str, k: i64) -> Result<Vec<String>, String> {
    if k < 1 {
        return Err("k must be at least 1".to_string());
    }

    let chars: Vec<char> = text.chars().collect();
    let n = chars.len();
    let rows_count = k as usize;
    let mut rows: Vec<Vec<char>> = vec![vec![' '; n]; rows_count];
    let mut line: i64 = 0;
    let mut step: i64 = 1;
    for column in 0..n {
        rows[line as usize][column] = chars[column];
        if k > 1 {
            if line == 0 {
                step = 1;
            } else if line == k - 1 {
                step = -1;
            }
            line += step;
        }
    }
    let mut result: Vec<String> = Vec::new();
    for row in rows.iter() {
        result.push(rstrip(row));
    }
    Ok(result)
}

/// What `print_zigzag` writes: every line followed by a newline.
pub fn render_zigzag(text: &str, k: i64) -> Result<String, String> {
    let lines = zigzag_lines(text, k)?;
    let mut out = String::new();
    for line in lines.iter() {
        out.push_str(line);
        out.push('\n');
    }
    Ok(out)
}

pub fn print_zigzag(text: &str, k: i64) -> Result<(), String> {
    let rendered = render_zigzag(text, k)?;
    print!("{}", rendered);
    Ok(())
}

/// Independent oracle: the line of character i is its position in the cycle of length 2(k - 1), folded.
pub fn zigzag_lines_by_formula(text: &str, k: i64) -> Vec<String> {
    if k == 1 {
        return vec![text.to_string()];
    }
    let chars: Vec<char> = text.chars().collect();
    let n = chars.len();
    let period = (2 * (k - 1)) as usize;
    let k_usize = k as usize;
    let mut rows: Vec<Vec<char>> = vec![vec![' '; n]; k_usize];
    for i in 0..n {
        let position = i % period;
        let row = if position < k_usize { position } else { period - position };
        rows[row][i] = chars[i];
    }
    let mut result: Vec<String> = Vec::new();
    for row in rows.iter() {
        result.push(rstrip(row));
    }
    result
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

fn ljust(s: &str, width: usize) -> Vec<char> {
    let mut v: Vec<char> = s.chars().collect();
    while v.len() < width {
        v.push(' ');
    }
    v
}

fn sv(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for s in items.iter() {
        out.push(s.to_string());
    }
    out
}

fn lines_or_empty(text: &str, k: i64) -> Vec<String> {
    match zigzag_lines(text, k) {
        Ok(v) => v,
        Err(_) => Vec::new(),
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut expected: Vec<String> = sv(&["t     a     g", " h   s z   a", "  i i   i z", "   s     g"]);
    let mut result = lines_or_empty("thisisazigzag", 4);
    t.check(1, result == expected, &format!("prompt example (k = 4) | Got: {:?}", result));

    result = lines_or_empty("abcdef", 1);
    t.check(2, result == sv(&["abcdef"]), &format!("one line is the plain string | Got: {:?}", result));

    result = lines_or_empty("abcde", 2);
    t.check(3, result == sv(&["a c e", " b d"]), &format!("two lines alternate | Got: {:?}", result));

    result = lines_or_empty("abc", 5);
    t.check(
        4,
        result == sv(&["a", " b", "  c", "", ""]),
        &format!("k larger than the text: only the descending diagonal, empty lines after | Got: {:?}", result),
    );

    result = lines_or_empty("", 3);
    t.check(5, result == sv(&["", "", ""]), &format!("empty text gives k empty lines | Got: {:?}", result));

    result = lines_or_empty("abcdefg", 3);
    expected = sv(&["a   e", " b d f", "  c   g"]);
    t.check(6, result == expected, &format!("k = 3 | Expected: {:?}, Got: {:?}", expected, result));

    let threw = zigzag_lines("abc", 0).is_err();
    t.check(7, threw, "k = 0 is rejected (Err)");

    // Java captured System.out; here we compare the exact text print_zigzag writes (render_zigzag),
    // and also call print_zigzag itself once.
    let printed = match render_zigzag("thisisazigzag", 4) {
        Ok(s) => s,
        Err(e) => format!("ERR({})", e),
    };
    println!("(print_zigzag output follows)");
    let _ = print_zigzag("thisisazigzag", 4);
    t.check(
        8,
        printed == "t     a     g\n h   s z   a\n  i i   i z\n   s     g\n",
        "printZigzag writes the prompt's picture",
    );

    let mut rng = Rng(72);
    let mut bad: Vec<String> = Vec::new();
    let alphabet: Vec<char> = "abcdefgh".chars().collect();
    for _round in 0..300 {
        let mut text = String::new();
        let len = rng.next_int(26);
        for _i in 0..len {
            text.push(alphabet[rng.next_int(8) as usize]);
        }
        let k: i64 = 1 + rng.next_int(8) as i64;
        let lines = lines_or_empty(&text, k);
        if lines != zigzag_lines_by_formula(&text, k) || (lines.len() as i64) != k {
            bad.push(format!("{}/{}", text, k));
        }
        // Reading the picture column by column must give the text back.
        let width = text.chars().count();
        let mut padded: Vec<Vec<char>> = Vec::new();
        for line in lines.iter() {
            padded.push(ljust(line, width));
        }
        let mut reread = String::new();
        for c in 0..width {
            for row in padded.iter() {
                if row[c] != ' ' {
                    reread.push(row[c]);
                    break;
                }
            }
        }
        if reread != text {
            bad.push(format!("reread {}/{}", text, k));
        }
    }
    let shown = if bad.len() > 2 { &bad[..2] } else { &bad[..] };
    t.check(
        9,
        bad.is_empty(),
        &format!(
            "300 seeded random cases match the formula-based layout and re-reading the columns gives the text back | Bad: {:?}",
            shown
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
