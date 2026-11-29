// This problem was asked by Airbnb.
//
// You come across a dictionary of sorted words in a language you've never
// seen before. Write a program that returns the correct order of letters in
// this language.
//
// For example, given ['xww', 'wxyz', 'wxyw', 'ywx', 'ywz'], you should
// return ['x', 'z', 'w', 'y']

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;
use std::collections::{BTreeSet, HashMap, HashSet, VecDeque};

/// Each pair of ADJACENT words reveals at most one ordering fact: at the first position where they differ,
/// the letter in the earlier word comes before the letter in the later one. Letters after that position say
/// nothing. Collect these facts as edges, then topologically sort the letters (Kahn's algorithm). Letters
/// never compared with anything are still part of the language and are placed by their first appearance in
/// the words, which also decides ties between independent letters, so the output is deterministic.
///
/// Returns `Err` for an impossible dictionary: a word followed by its own proper
/// prefix ("abc" before "ab" can't be sorted), or facts that contradict each other (a cycle).
///
/// Time Complexity: O(total characters)
/// Space Complexity: O(alphabet size^2) in the worst case for edges
pub fn alien_order(words: &[String]) -> Result<Vec<char>, String> {
    let word_chars: Vec<Vec<char>> = words.iter().map(|w| w.chars().collect::<Vec<char>>()).collect();

    // first-appearance order
    let mut position: HashMap<char, usize> = HashMap::new();
    let mut letters: Vec<char> = Vec::new();
    for word in word_chars.iter() {
        for ch in word.iter() {
            if !position.contains_key(ch) {
                let next_pos: usize = position.len();
                position.insert(*ch, next_pos);
                letters.push(*ch);
            }
        }
    }

    let mut after: HashMap<char, HashSet<char>> = HashMap::new();
    let mut in_degree: HashMap<char, i32> = HashMap::new();
    for ch in letters.iter() {
        after.insert(*ch, HashSet::new());
        in_degree.insert(*ch, 0);
    }

    for i in 0..word_chars.len().saturating_sub(1) {
        let earlier: &Vec<char> = &word_chars[i];
        let later: &Vec<char> = &word_chars[i + 1];
        let common: usize = if earlier.len() < later.len() { earlier.len() } else { later.len() };
        let mut differed: bool = false;
        for j in 0..common {
            let a: char = earlier[j];
            let b: char = later[j];
            if a != b {
                let added: bool = after.get_mut(&a).unwrap().insert(b);
                if added {
                    *in_degree.get_mut(&b).unwrap() += 1;
                }
                differed = true;
                break;
            }
        }
        if !differed && earlier.len() > later.len() {
            let e: String = earlier.iter().collect();
            let l: String = later.iter().collect();
            return Err(format!("\"{}\" cannot come before its own prefix \"{}\"", e, l));
        }
    }

    let mut queue: VecDeque<char> = VecDeque::new();
    for ch in letters.iter() {
        if in_degree[ch] == 0 {
            queue.push_back(*ch);
        }
    }
    let mut order: Vec<char> = Vec::new();
    while let Some(ch) = queue.pop_front() {
        order.push(ch);
        let mut successors: Vec<char> = after[&ch].iter().cloned().collect();
        successors.sort_by(|x, y| position[x].cmp(&position[y]));
        for next in successors {
            let degree: i32 = {
                let d: &mut i32 = in_degree.get_mut(&next).unwrap();
                *d -= 1;
                *d
            };
            if degree == 0 {
                queue.push_back(next);
            }
        }
    }

    if order.len() != letters.len() {
        return Err("the ordering facts contradict each other".to_string());
    }
    Ok(order)
}

/// Independent check: are the words in non-decreasing order when letters are ranked by `order`?
pub fn is_sorted_under(words: &[String], order: &[char]) -> bool {
    let mut rank: HashMap<char, usize> = HashMap::new();
    for i in 0..order.len() {
        rank.insert(order[i], i);
    }
    for i in 0..words.len().saturating_sub(1) {
        if compare_by_rank(&words[i], &words[i + 1], &rank) == Ordering::Greater {
            return false;
        }
    }
    true
}

/// Lexicographic comparison of the rank sequences (a shorter prefix sorts first), like Python list comparison.
fn compare_by_rank(a: &str, b: &str, rank: &HashMap<char, usize>) -> Ordering {
    let av: Vec<char> = a.chars().collect();
    let bv: Vec<char> = b.chars().collect();
    let common: usize = if av.len() < bv.len() { av.len() } else { bv.len() };
    for i in 0..common {
        let ra: usize = *rank.get(&av[i]).unwrap_or(&usize::MAX);
        let rb: usize = *rank.get(&bv[i]).unwrap_or(&usize::MAX);
        if ra != rb {
            return ra.cmp(&rb);
        }
    }
    av.len().cmp(&bv.len())
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: i32) -> i32 {
        (self.next_u64() % (bound as u64)) as i32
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

fn chars(s: &str) -> Vec<char> {
    s.chars().collect()
}

fn strs(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for item in items {
        out.push(item.to_string());
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    let words: Vec<String> = strs(&["xww", "wxyz", "wxyw", "ywx", "ywz"]);
    let mut result: Result<Vec<char>, String> = alien_order(&words);
    t.check(
        1,
        result == Ok(chars("xzwy")),
        &format!("prompt example | Expected: [x, z, w, y], Got: {:?}", result),
    );

    let empty: Vec<String> = Vec::new();
    t.check(2, alien_order(&empty) == Ok(Vec::new()), "no words");
    t.check(
        3,
        alien_order(&strs(&["abc"])) == Ok(chars("abc")),
        "one word: letters in order of appearance",
    );

    let classic: Vec<String> = strs(&["wrt", "wrf", "er", "ett", "rftt"]);
    result = alien_order(&classic);
    let ok: bool = match &result {
        Ok(order) => *order == chars("wertf") && is_sorted_under(&classic, order),
        Err(_) => false,
    };
    t.check(4, ok, &format!("classic example | Expected: [w, e, r, t, f], Got: {:?}", result));

    result = alien_order(&strs(&["abc", "abd"]));
    t.check(
        5,
        result == Ok(chars("abcd")),
        &format!("only c < d is known; the rest keeps first-appearance order | Got: {:?}", result),
    );

    result = alien_order(&strs(&["ab", "abc"]));
    t.check(
        6,
        result == Ok(chars("abc")),
        &format!("a prefix may come before the longer word | Got: {:?}", result),
    );

    let names: Vec<&str> = vec!["a word before its own prefix", "a cycle (a < b < a)", "a three-letter cycle"];
    let impossible: Vec<Vec<String>> = vec![
        strs(&["abc", "ab"]),
        strs(&["ab", "ba", "ab"]),
        strs(&["a", "b", "c", "a"]),
    ];
    for i in 0..impossible.len() {
        let threw: bool = alien_order(&impossible[i]).is_err();
        t.check(
            (7 + i) as u32,
            threw,
            &format!("{} returns an error (Java: IllegalArgumentException)", names[i]),
        );
    }

    let mut rng = Rng(45);
    let mut bad: i32 = 0;
    for _round in 0..400 {
        let mut shuffled: Vec<char> = chars("abcdef");
        // Fisher-Yates shuffle
        let mut k: usize = shuffled.len();
        while k > 1 {
            let j: usize = rng.next_int(k as i32) as usize;
            shuffled.swap(k - 1, j);
            k -= 1;
        }
        let alphabet_len: usize = (rng.next_int(6) + 1) as usize;
        let alphabet: Vec<char> = shuffled[0..alphabet_len].to_vec();
        let mut rank: HashMap<char, usize> = HashMap::new();
        for i in 0..alphabet.len() {
            rank.insert(alphabet[i], i);
        }
        let mut generated: Vec<String> = Vec::new(); // insertion-ordered set
        let word_count: i32 = rng.next_int(9);
        for _w in 0..word_count {
            let mut sb: String = String::new();
            let len: i32 = rng.next_int(4) + 1;
            for _c in 0..len {
                let idx: usize = rng.next_int(alphabet.len() as i32) as usize;
                sb.push(alphabet[idx]);
            }
            if !generated.contains(&sb) {
                generated.push(sb);
            }
        }
        let mut sorted_words: Vec<String> = generated.clone();
        sorted_words.sort_by(|x, y| compare_by_rank(x, y, &rank));
        let order_result: Result<Vec<char>, String> = alien_order(&sorted_words);
        let mut used: BTreeSet<char> = BTreeSet::new();
        for w in sorted_words.iter() {
            for ch in w.chars() {
                used.insert(ch);
            }
        }
        match order_result {
            Ok(order) => {
                let mut sorted_order: Vec<char> = order.clone();
                sorted_order.sort();
                let used_vec: Vec<char> = used.iter().cloned().collect();
                if sorted_order != used_vec || !is_sorted_under(&sorted_words, &order) {
                    bad += 1;
                }
            }
            Err(_) => {
                bad += 1;
            }
        }
    }
    t.check(
        10,
        bad == 0,
        &format!(
            "400 seeded random dictionaries: the order contains every letter and sorts the words | Bad: {}",
            bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
