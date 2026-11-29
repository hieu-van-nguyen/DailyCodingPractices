// This problem was asked by Palantir.
//
// Write an algorithm to justify text. Given a sequence of words and an
// integer line length k, return a list of strings which represents each
// line, fully justified.
//
// More specifically, you should have as many words as possible in each
// line. There should be at least one space between each word. Pad extra
// spaces when necessary so that each line has exactly length k. Spaces
// should be distributed as equally as possible, with the extra spaces, if
// any, distributed starting from the left.
//
// If you can only fit one word on a line, then you should pad the
// right-hand side with spaces.
//
// Each word is guaranteed not to be longer than k.
//
// For example, given the list of words
// ["the", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog"]
// and k = 16, you should return the following:
//
// ["the  quick brown",  # 1 extra space on the left
//  "fox  jumps  over",  # 2 extra spaces distributed evenly
//  "the   lazy   dog"]  # 4 extra spaces distributed evenly

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

fn spaces(count: i64) -> String {
    let n: usize = if count > 0 { count as usize } else { 0 };
    " ".repeat(n)
}

fn len_of(word: &str) -> i64 {
    word.chars().count() as i64
}

/// Greedily packs as many words as fit on each line (word lengths plus one mandatory space per gap), then
/// distributes k minus the words' total length across the gaps as evenly as possible, giving the left-most
/// gaps the extra space when it doesn't divide evenly. Every line -- including the last -- is justified this
/// way; a single-word line has no gaps to distribute into, so it is simply padded on the right.
///
/// Time Complexity: O(n * k) where n is the number of words
/// Space Complexity: O(n) for the output lines
pub fn justify(words: &[String], k: i64) -> Vec<String> {
    let mut lines: Vec<String> = Vec::new();
    let mut i: usize = 0;
    let n = words.len();

    while i < n {
        let mut line_words: Vec<&str> = Vec::new();
        line_words.push(words[i].as_str());
        let mut length: i64 = len_of(&words[i]);
        i += 1;

        while i < n && length + 1 + len_of(&words[i]) <= k {
            length += 1 + len_of(&words[i]);
            line_words.push(words[i].as_str());
            i += 1;
        }

        let gaps = (line_words.len() as i64) - 1;
        if gaps == 0 {
            let mut line = String::from(line_words[0]);
            line.push_str(&spaces(k - len_of(line_words[0])));
            lines.push(line);
            continue;
        }

        let mut total_letters: i64 = 0;
        for w in line_words.iter() {
            total_letters += len_of(w);
        }
        let total_spaces = k - total_letters;
        let base = total_spaces.div_euclid(gaps);
        let extra = total_spaces.rem_euclid(gaps);

        let mut sb = String::from(line_words[0]);
        for gap_index in 0..gaps {
            let sp = base + if gap_index < extra { 1 } else { 0 };
            sb.push_str(&spaces(sp));
            sb.push_str(line_words[(gap_index + 1) as usize]);
        }
        lines.push(sb);
    }

    lines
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

fn sv(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for s in items.iter() {
        out.push(s.to_string());
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    let word_lists: Vec<Vec<String>> = vec![
        sv(&["the", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog"]),
        sv(&["a"]),
        sv(&["hi", "there"]),
        sv(&[]),
    ];
    let ks: Vec<i64> = vec![16, 5, 10, 10];
    let expecteds: Vec<Vec<String>> = vec![
        sv(&["the  quick brown", "fox  jumps  over", "the   lazy   dog"]),
        sv(&["a    "]),       // single word, right-padded
        sv(&["hi   there"]),  // single line, extra space at the (only) gap
        sv(&[]),              // no words at all
    ];

    for i in 0..word_lists.len() {
        let result = justify(&word_lists[i], ks[i]);
        t.check(
            (i + 1) as u32,
            result == expecteds[i],
            &format!(
                "Input: {:?}, k={} | Expected: {:?}, Got: {:?}",
                word_lists[i], ks[i], expecteds[i], result
            ),
        );
    }

    if t.failures > 0 {
        std::process::exit(1);
    }
}
