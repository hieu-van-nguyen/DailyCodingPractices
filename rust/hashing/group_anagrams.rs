// This problem was asked by Robinhood.
//
// Given an array of strings, group anagrams together.
//
// For example, given the following array:
//
// ["eat", "ate", "apt", "pat", "tea", "now"]
//
// Return:
//
// [["eat", "ate", "tea"],
//  ["apt", "pat"],
//  ["now"]]

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeMap;
use std::collections::HashMap;
use std::collections::HashSet;

/// Two words are anagrams exactly when they have the same letters in some order, i.e. the same sorted
/// letters. Use the sorted letters as a map key and collect words under it. A Vec of groups plus a map from
/// key to group index keeps insertion order (Java's LinkedHashMap), so groups appear in the order their first
/// word appeared and words inside a group keep input order: for the prompt's list this reproduces its answer
/// exactly. Repeated words are kept (each occurrence is listed). Matching is case sensitive. Letters are
/// Unicode code points.
///
/// Time Complexity: O(n * k log k) for n words of length up to k
/// Space Complexity: O(n * k)
pub fn group_anagrams(words: &[String]) -> Vec<Vec<String>> {
    let mut groups: Vec<Vec<String>> = Vec::new();
    let mut index_of: HashMap<String, usize> = HashMap::new();
    for word in words {
        let mut letters: Vec<char> = word.chars().collect();
        letters.sort();
        let key: String = letters.into_iter().collect();
        let existing: Option<usize> = index_of.get(&key).copied();
        match existing {
            Some(idx) => groups[idx].push(word.clone()),
            None => {
                index_of.insert(key, groups.len());
                groups.push(vec![word.clone()]);
            }
        }
    }
    groups
}

/// Same grouping with an O(k) key per word instead of sorting: a map of letter counts (for any characters, a
/// sorted map of code point to count). Used as the independent check.
pub fn group_anagrams_by_counts(words: &[String]) -> Vec<Vec<String>> {
    let mut groups: Vec<Vec<String>> = Vec::new();
    let mut index_of: HashMap<Vec<(char, usize)>, usize> = HashMap::new();
    for word in words {
        let mut counts: BTreeMap<char, usize> = BTreeMap::new();
        for c in word.chars() {
            *counts.entry(c).or_insert(0) += 1;
        }
        let key: Vec<(char, usize)> = counts.into_iter().collect();
        let existing: Option<usize> = index_of.get(&key).copied();
        match existing {
            Some(idx) => groups[idx].push(word.clone()),
            None => {
                index_of.insert(key, groups.len());
                groups.push(vec![word.clone()]);
            }
        }
    }
    groups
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
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u32) -> u32 {
        ((self.next_u64() >> 33) % (bound as u64)) as u32
    }
}

fn sorted_letters(word: &str) -> String {
    let mut letters: Vec<char> = word.chars().collect();
    letters.sort();
    letters.into_iter().collect()
}

fn sv(items: Vec<&str>) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for item in items {
        out.push(item.to_string());
    }
    out
}

fn gv(groups: Vec<Vec<&str>>) -> Vec<Vec<String>> {
    let mut out: Vec<Vec<String>> = Vec::new();
    for group in groups {
        out.push(sv(group));
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    let words: Vec<String> = sv(vec!["eat", "ate", "apt", "pat", "tea", "now"]);
    let mut result: Vec<Vec<String>> = group_anagrams(&words);
    t.check(
        1,
        result == gv(vec![vec!["eat", "ate", "tea"], vec!["apt", "pat"], vec!["now"]]),
        &format!("prompt example | Got: {:?}", result),
    );

    let items_list: Vec<Vec<String>> = vec![
        sv(vec![]),
        sv(vec!["a"]),
        sv(vec!["", ""]),
        sv(vec!["ab", "ba", "ab"]),
        sv(vec!["abc", "abd"]),
        sv(vec!["Ab", "bA", "ab"]),
        sv(vec!["aab", "aba", "abb"]),
    ];
    let expecteds: Vec<Vec<Vec<String>>> = vec![
        gv(vec![]),
        gv(vec![vec!["a"]]),
        gv(vec![vec!["", ""]]),
        gv(vec![vec!["ab", "ba", "ab"]]),
        gv(vec![vec!["abc"], vec!["abd"]]),
        gv(vec![vec!["Ab", "bA"], vec!["ab"]]),
        gv(vec![vec!["aab", "aba"], vec!["abb"]]),
    ];
    let mut test_number: u32 = 1;
    for i in 0..items_list.len() {
        test_number += 1;
        let items: &Vec<String> = &items_list[i];
        let expected: &Vec<Vec<String>> = &expecteds[i];
        result = group_anagrams(items);
        t.check(
            test_number,
            result == *expected && *expected == group_anagrams_by_counts(items),
            &format!("{:?} | Expected: {:?}, Got: {:?}", items, expected, result),
        );
    }

    test_number += 1;
    let mut rng = Rng(195);
    let mut bad: Vec<Vec<String>> = Vec::new();
    for _round in 0..1500 {
        let mut items: Vec<String> = Vec::new();
        let count: u32 = rng.next_int(13);
        for _w in 0..count {
            let mut word = String::new();
            let length: u32 = rng.next_int(5);
            for _c in 0..length {
                let letter: u8 = b'a' + rng.next_int(3) as u8;
                word.push(letter as char);
            }
            items.push(word);
        }
        result = group_anagrams(&items);
        let mut flat: Vec<String> = Vec::new();
        let mut same_group_ok = true;
        let mut keys: HashSet<String> = HashSet::new();
        for group in result.iter() {
            for w in group.iter() {
                flat.push(w.clone());
                if sorted_letters(w) != sorted_letters(&group[0]) {
                    same_group_ok = false;
                }
            }
            keys.insert(sorted_letters(&group[0]));
        }
        let mut sorted_items: Vec<String> = items.clone();
        flat.sort();
        sorted_items.sort();
        let distinct_groups_ok = keys.len() == result.len();
        if result != group_anagrams_by_counts(&items)
            || flat != sorted_items
            || !same_group_ok
            || !distinct_groups_ok
        {
            bad.push(items.clone());
        }
    }
    let shown_bad: Vec<Vec<String>> = bad.iter().take(1).cloned().collect();
    t.check(
        test_number,
        bad.is_empty(),
        &format!(
            "1500 seeded random word lists: every word appears once, each group holds true anagrams, no two groups are anagrams of each other, and the count-key method agrees | Bad: {:?}",
            shown_bad
        ),
    );

    test_number += 1;
    let mut many: Vec<String> = Vec::new();
    for i in 0..50_000u64 {
        let mut letters: Vec<char> = "abcdefghij".chars().collect();
        let mut shuffle_rng = Rng(i % 500);
        let mut k: usize = letters.len();
        while k > 1 {
            let j: usize = shuffle_rng.next_int(k as u32) as usize;
            letters.swap(k - 1, j);
            k -= 1;
        }
        let mut word = String::new();
        for j in 0..6 {
            word.push(letters[j]);
        }
        many.push(word);
    }
    let mut placed: usize = 0;
    for group in group_anagrams(&many).iter() {
        placed += group.len();
    }
    t.check(test_number, placed == 50_000, "50000 words are all placed");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
