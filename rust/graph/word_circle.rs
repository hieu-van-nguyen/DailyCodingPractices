// This problem was asked by Dropbox.
//
// Given a list of words, determine whether the words can be chained to form
// a circle. A word X can be placed in front of another word Y in a circle if
// the last character of X is same as the first character of Y.
//
// For example, the words ['chair', 'height', 'racket', touch', 'tunic'] can
// form the following circle: chair --> racket --> touch --> height --> tunic
// --> chair

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

const NO_WORD: usize = usize::MAX;

fn first_char(word: &str) -> char {
    word.chars().next().unwrap()
}

fn last_char(word: &str) -> char {
    word.chars().last().unwrap()
}

/// Model every word as a directed edge from its first letter to its last letter (letters are Unicode code
/// points). Chaining all the words into a circle is then an Eulerian circuit: a closed walk that uses every
/// edge exactly once. Such a circuit exists exactly when
/// 1. every letter has as many words starting with it as ending with it (in-degree equals out-degree), and
/// 2. all the words are connected to one another through shared letters.
///
/// When both hold, Hierholzer's algorithm builds the circuit: walk along unused edges until stuck (back at
/// the start, because degrees balance), and splice in sub-loops while backing out.
///
/// Returns Ok(Some(words in circle order)) (the last word's final letter equals the first word's first
/// letter), or Ok(None) if no circle exists. The circle starts with the first word of the input. An empty list
/// returns Ok(None) (there is nothing to form a circle with), and an empty string in the list returns Err.
///
/// Time Complexity: O(n) edges and letters
/// Space Complexity: O(n)
pub fn word_circle(words: &[String]) -> Result<Option<Vec<String>>, String> {
    for word in words.iter() {
        if word.is_empty() {
            return Err("words must not be empty".to_string());
        }
    }
    if words.is_empty() {
        return Ok(None);
    }

    let mut balance: HashMap<char, i32> = HashMap::new();
    let mut adjacent: HashMap<char, Vec<usize>> = HashMap::new();
    for (index, word) in words.iter().enumerate() {
        let first = first_char(word);
        let last = last_char(word);
        *balance.entry(first).or_insert(0) += 1;
        *balance.entry(last).or_insert(0) -= 1;
        adjacent.entry(first).or_insert_with(Vec::new).push(index);
    }
    for (_letter, &value) in balance.iter() {
        if value != 0 {
            return Ok(None);
        }
    }

    // Each stack entry is (letter, index of the word used to reach it).
    let mut stack: Vec<(char, usize)> = Vec::new();
    stack.push((first_char(&words[0]), NO_WORD));
    let mut circuit: Vec<usize> = Vec::new();
    while !stack.is_empty() {
        let (letter, via) = stack[stack.len() - 1];
        let mut next_index: Option<usize> = None;
        if let Some(unused) = adjacent.get_mut(&letter) {
            next_index = unused.pop();
        }
        match next_index {
            Some(index) => {
                let last = last_char(&words[index]);
                stack.push((last, index));
            }
            None => {
                stack.pop();
                if via != NO_WORD {
                    circuit.push(via);
                }
            }
        }
    }

    if circuit.len() != words.len() {
        return Ok(None); // some words are not connected to the rest
    }
    let mut result: Vec<String> = Vec::new();
    for i in (0..circuit.len()).rev() {
        result.push(words[circuit[i]].clone());
    }
    Ok(Some(result))
}

pub fn can_form_circle(words: &[String]) -> bool {
    match word_circle(words) {
        Ok(Some(_)) => true,
        _ => false,
    }
}

/// Independent oracle: try every ordering of the words and test the circle condition.
pub fn can_form_circle_brute_force(words: &[String]) -> bool {
    if words.is_empty() {
        return false;
    }
    let mut order: Vec<usize> = Vec::new();
    let mut used: Vec<bool> = vec![false; words.len()];
    any_ordering_closes(words, &mut order, &mut used)
}

fn any_ordering_closes(words: &[String], order: &mut Vec<usize>, used: &mut Vec<bool>) -> bool {
    let n = words.len();
    if order.len() == n {
        for i in 0..n {
            let current = &words[order[i]];
            let next = &words[order[(i + 1) % n]];
            if last_char(current) != first_char(next) {
                return false;
            }
        }
        return true;
    }
    for i in 0..n {
        if !used[i] {
            used[i] = true;
            order.push(i);
            let found = any_ordering_closes(words, order, used);
            order.pop();
            used[i] = false;
            if found {
                return true;
            }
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

fn sv(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for item in items.iter() {
        out.push(item.to_string());
    }
    out
}

fn is_valid_circle(words: &[String], circle: &[String]) -> bool {
    let mut sorted_words: Vec<String> = words.to_vec();
    let mut sorted_circle: Vec<String> = circle.to_vec();
    sorted_words.sort();
    sorted_circle.sort();
    if sorted_words != sorted_circle {
        return false;
    }
    for i in 0..circle.len() {
        let current = &circle[i];
        let next = &circle[(i + 1) % circle.len()];
        if last_char(current) != first_char(next) {
            return false;
        }
    }
    true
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
        ((self.next_u64() >> 11) % (bound as u64)) as usize
    }
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut words: Vec<String> = sv(&["chair", "height", "racket", "touch", "tunic"]);
    let mut circle: Option<Vec<String>> = word_circle(&words).unwrap();
    let ok = match &circle {
        Some(c) => is_valid_circle(&words, c) && c[0] == "chair",
        None => false,
    };
    t.check(1, ok, &format!("prompt example | Got: {:?}", circle));

    t.check(
        2,
        word_circle(&sv(&["ab", "bc", "cd"])) == Ok(None),
        "a chain that does not close | Expected: null",
    );
    t.check(
        3,
        word_circle(&sv(&["ab", "bc", "ca"])).unwrap().is_some(),
        "a triangle of letters | Expected: a circle",
    );
    t.check(
        4,
        word_circle(&sv(&["aba"])) == Ok(Some(sv(&["aba"]))),
        "a word that starts and ends with the same letter is a circle by itself",
    );
    t.check(
        5,
        word_circle(&sv(&["ab"])) == Ok(None),
        "a lone word with different ends | Expected: null",
    );
    t.check(6, word_circle(&sv(&[])) == Ok(None), "empty list | Expected: null");

    // Degrees are balanced, but {a, b} and {c, d} never meet: two separate circles, not one.
    t.check(
        7,
        word_circle(&sv(&["ab", "ba", "cd", "dc"])) == Ok(None),
        "balanced degrees but disconnected | Expected: null",
    );

    words = sv(&["ab", "ba", "ab", "ba"]);
    circle = word_circle(&words).unwrap();
    let ok8 = match &circle {
        Some(c) => is_valid_circle(&words, c),
        None => false,
    };
    t.check(8, ok8, &format!("repeated words are used once each | Got: {:?}", circle));

    // A figure of eight: two loops sharing the letter 'a' must be spliced together.
    words = sv(&["ab", "ba", "ac", "ca"]);
    circle = word_circle(&words).unwrap();
    let ok9 = match &circle {
        Some(c) => is_valid_circle(&words, c),
        None => false,
    };
    t.check(
        9,
        ok9,
        &format!("two loops through one letter are spliced into one circle | Got: {:?}", circle),
    );

    let raised = word_circle(&sv(&["ab", ""])).is_err();
    t.check(10, raised, "empty word is rejected (Err, the Java IllegalArgumentException)");

    let mut rng = Rng(65);
    let mut bad: u32 = 0;
    let mut saw_true = false;
    let mut saw_false = false;
    let mut first_bad = String::new();
    let alphabet: Vec<char> = vec!['a', 'b', 'c'];
    for _round in 0..500 {
        let count: usize = rng.next_int(7);
        let mut random: Vec<String> = Vec::new();
        for _w in 0..count {
            let mut sb = String::new();
            let length: usize = 1 + rng.next_int(3);
            for _c in 0..length {
                let idx = rng.next_int(alphabet.len());
                sb.push(alphabet[idx]);
            }
            random.push(sb);
        }
        let found: Option<Vec<String>> = word_circle(&random).unwrap();
        if found.is_some() {
            saw_true = true;
        } else {
            saw_false = true;
        }
        let valid = match &found {
            Some(f) => is_valid_circle(&random, f),
            None => true,
        };
        if found.is_some() != can_form_circle_brute_force(&random) || !valid {
            if bad == 0 {
                first_bad = format!("{:?}", random);
            }
            bad += 1;
        }
    }
    t.check(
        11,
        bad == 0 && saw_true && saw_false,
        &format!(
            "500 seeded random word lists match an all-orderings search; every circle returned is valid | Bad: {} {}",
            bad, first_bad
        ),
    );

    // Extra (beyond the Python suite): a long chain of words closing into one big circle.
    let mut ring: Vec<String> = Vec::new();
    let size: usize = 50_000;
    let firsts: [&str; 3] = ["a", "b", "c"];
    let seconds: [&str; 3] = ["b", "c", "a"];
    for i in 0..size {
        ring.push(format!("{}{}", firsts[i % 3], seconds[i % 3]));
    }
    let ok12 = if size % 3 == 2 {
        word_circle(&ring) == Ok(None)
    } else {
        match word_circle(&ring) {
            Ok(Some(c)) => is_valid_circle(&ring, &c),
            _ => false,
        }
    };
    t.check(
        12,
        ok12,
        "50000 words around the letters a, b, c are chained (or rejected when the cycle does not close)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
