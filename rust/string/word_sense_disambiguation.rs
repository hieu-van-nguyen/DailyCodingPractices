// This problem was asked by Quora.
//
// Word sense disambiguation is the problem of determining which sense a word
// takes on in a particular setting, if that word has multiple meanings. For
// example, in the sentence "I went to get money from the bank", bank probably
// means the place where people deposit money, not the land beside a river or
// lake.
//
// Suppose you are given a list of meanings for several words, formatted like
// so:
//
// {
//     "word_1": ["meaning one", "meaning two", ...],
//     ...
//     "word_n": ["meaning one", "meaning two", ...]
// }
//
// Given a sentence, most of whose words are contained in the meaning list
// above, create an algorithm that determines the likely sense of each possibly
// ambiguous word.
//
// (In Rust the meaning list is a Vec<(String, Vec<String>)>, which keeps the
// insertion order like Java's LinkedHashMap<String, List<String>>.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

const STOP_WORDS: &str = "a an the of to in on at by for with from and or but is are was were be been am i you he she it we they my your his her its our their this that these those as if then so not no do does did have has had";

fn is_stop_word(word: &str) -> bool {
    for s in STOP_WORDS.split(' ') {
        if s == word {
            return true;
        }
    }
    false
}

/// Lower-cases the text and returns the maximal runs of [a-z0-9'].
fn tokenize(text: &str) -> Vec<String> {
    let lowered: String = text.to_lowercase();
    let mut words: Vec<String> = Vec::new();
    let mut current = String::new();
    for c in lowered.chars() {
        let is_word_char = (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c == '\'';
        if is_word_char {
            current.push(c);
        } else if !current.is_empty() {
            words.push(current.clone());
            current.clear();
        }
    }
    if !current.is_empty() {
        words.push(current);
    }
    words
}

fn content_words(words: &[String]) -> HashSet<String> {
    let mut result: HashSet<String> = HashSet::new();
    for word in words.iter() {
        if !is_stop_word(word) {
            result.insert(word.clone());
        }
    }
    result
}

/// A simplified Lesk algorithm. A word's sense is judged by the company it keeps: for every ambiguous word of
/// the sentence, score each of its meanings by how many content words (everything except common function
/// words like "the" and "of") the meaning's text shares with the REST of the sentence, and pick the meaning
/// with the highest overlap. The word being decided is excluded from its own context, but other ambiguous
/// words count, so "bank" is helped by "money" and "deposit".
///
/// Ties (including no overlap at all) go to the FIRST listed meaning, so list the most common sense first,
/// the usual dictionary convention.
///
/// `meanings` maps word to a list of meaning texts (as ordered pairs); matching is case-insensitive. Returns
/// pairs (in order of first occurrence in the sentence) of word and chosen meaning for the words of the
/// sentence that appear in `meanings` (words with an empty list of meanings are skipped; a word appearing
/// twice is decided once).
///
/// Time Complexity: O(W * M * L) for W sentence words, M meanings each, L words per meaning
/// Space Complexity: O(L)
pub fn disambiguate(sentence: &str, meanings: &[(String, Vec<String>)]) -> Vec<(String, String)> {
    // Lower-cased table; a later duplicate key replaces the earlier value in place (like map.put).
    let mut table: Vec<(String, Vec<String>)> = Vec::new();
    for entry in meanings.iter() {
        if !entry.1.is_empty() {
            let key = entry.0.to_lowercase();
            let mut found = false;
            for slot in table.iter_mut() {
                if slot.0 == key {
                    slot.1 = entry.1.clone();
                    found = true;
                    break;
                }
            }
            if !found {
                table.push((key, entry.1.clone()));
            }
        }
    }

    let words = tokenize(sentence);
    let mut chosen: Vec<(String, String)> = Vec::new();
    for position in 0..words.len() {
        let word = words[position].clone();
        let mut table_index: Option<usize> = None;
        for (idx, entry) in table.iter().enumerate() {
            if entry.0 == word {
                table_index = Some(idx);
                break;
            }
        }
        let table_index = match table_index {
            None => continue,
            Some(idx) => idx,
        };
        let mut already = false;
        for c in chosen.iter() {
            if c.0 == word {
                already = true;
            }
        }
        if already {
            continue;
        }

        let mut rest: Vec<String> = Vec::new();
        for (j, w) in words.iter().enumerate() {
            if j != position {
                rest.push(w.clone());
            }
        }
        let context = content_words(&rest);
        let mut best_score: i64 = -1;
        let mut best_meaning = String::new();
        for meaning in table[table_index].1.iter() {
            let overlap_words = content_words(&tokenize(meaning));
            let mut score: i64 = 0;
            for w in overlap_words.iter() {
                if context.contains(w) {
                    score += 1;
                }
            }
            if score > best_score {
                best_score = score;
                best_meaning = meaning.clone();
            }
        }
        chosen.push((word, best_meaning));
    }
    chosen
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

/// Builds one (word, meanings) entry.
fn entry(word: &str, list: &[&str]) -> (String, Vec<String>) {
    let mut v: Vec<String> = Vec::new();
    for s in list.iter() {
        v.push(s.to_string());
    }
    (word.to_string(), v)
}

/// Like map.put on an insertion-ordered map.
fn put(table: &mut Vec<(String, Vec<String>)>, word: &str, list: Vec<String>) {
    for slot in table.iter_mut() {
        if slot.0 == word {
            slot.1 = list;
            return;
        }
    }
    table.push((word.to_string(), list));
}

/// result.get(word), or "<none>" when absent (Java would return null).
fn get(result: &[(String, String)], word: &str) -> String {
    for r in result.iter() {
        if r.0 == word {
            return r.1.clone();
        }
    }
    "<none>".to_string()
}

fn keys_of(result: &[(String, String)]) -> Vec<String> {
    let mut keys: Vec<String> = Vec::new();
    for r in result.iter() {
        keys.push(r.0.clone());
    }
    keys
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut meanings: Vec<(String, Vec<String>)> = Vec::new();
    meanings.push(entry(
        "bank",
        &["a financial institution where people deposit and borrow money", "the land beside a river or lake"],
    ));
    meanings.push(entry(
        "bat",
        &["a flying nocturnal mammal that lives in caves", "a wooden club used to hit the ball in baseball"],
    ));
    meanings.push(entry(
        "spring",
        &[
            "the season after winter with new flowers",
            "a coiled piece of metal that returns to its shape",
            "a source of water from the ground",
        ],
    ));
    meanings.push(entry("money", &["currency used to buy things"]));

    let mut result = disambiguate("I went to get money from the bank", &meanings);
    t.check(
        1,
        get(&result, "bank").starts_with("a financial institution"),
        &format!("prompt example: bank next to money means the financial institution | Got: {}", get(&result, "bank")),
    );

    result = disambiguate("We sat on the bank of the river and watched the lake", &meanings);
    t.check(
        2,
        get(&result, "bank") == "the land beside a river or lake",
        &format!("river and lake point to the land beside water | Got: {}", get(&result, "bank")),
    );

    t.check(
        3,
        get(&disambiguate("He swung the bat and hit the ball", &meanings), "bat").starts_with("a wooden club"),
        "hit the ball selects the baseball bat",
    );

    let mut reversed_bat: Vec<String> = meanings[1].1.clone();
    reversed_bat.reverse();
    let mut reordered: Vec<(String, Vec<String>)> = Vec::new();
    put(&mut reordered, "bat", reversed_bat);
    result = disambiguate("The bat is a nocturnal mammal that sleeps in caves", &reordered);
    t.check(
        4,
        get(&result, "bat").starts_with("a flying"),
        &format!(
            "the animal sense is chosen even when it is listed second (nocturnal, mammal and caves overlap with it) | Got: {}",
            get(&result, "bat")
        ),
    );

    t.check(
        5,
        get(&disambiguate("The spring was cold, with winter flowers", &meanings), "spring").starts_with("the season")
            && get(&disambiguate("Water came from a spring in the ground", &meanings), "spring")
                .starts_with("a source of water"),
        "three senses: season (winter, flowers), water source (water, ground)",
    );

    result = disambiguate("Nothing here is ambiguous", &meanings);
    t.check(6, result.is_empty(), "sentences with no listed word give no decisions");

    result = disambiguate("bank", &meanings);
    t.check(
        7,
        get(&result, "bank").starts_with("a financial"),
        "no context at all: ties go to the first listed (most common) sense",
    );

    result = disambiguate("Bank money, BANK river", &meanings);
    let expected_keys: Vec<String> = vec!["bank".to_string(), "money".to_string()];
    t.check(
        8,
        keys_of(&result) == expected_keys,
        &format!("case-insensitive, and a word that occurs twice is decided once | Got: {:?}", keys_of(&result)),
    );

    let mut with_bat: Vec<(String, Vec<String>)> = meanings.clone();
    put(
        &mut with_bat,
        "bat",
        vec!["a flying mammal".to_string(), "a club to hit the ball".to_string()],
    );
    result = disambiguate("I saw the bat near the bank where people deposit money", &with_bat);
    t.check(
        9,
        get(&result, "bank").starts_with("a financial") && get(&result, "bat") == "a flying mammal",
        &format!("several ambiguous words in one sentence are each decided | Got: {:?}", result),
    );

    let mut empty_meanings: Vec<(String, Vec<String>)> = Vec::new();
    empty_meanings.push(entry("bank", &[]));
    t.check(
        10,
        disambiguate("the bank", &empty_meanings).is_empty() && disambiguate("", &meanings).is_empty(),
        "words with no meanings, and an empty sentence, are skipped",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
