// This problem was asked by Two Sigma.
//
// Ghost is a two-person word game where players alternate appending letters
// to a word. The first person who spells out a word, or creates a prefix for
// which there is no possible continuation, loses. Here is a sample game:
//
// Player 1: g
// Player 2: h
// Player 1: o
// Player 2: s
// Player 1: t [loses]
//
// Given a dictionary of words, determine the letters the first player should
// start with, such that with optimal play they cannot lose.
//
// For example, if the dictionary is ["cat", "calf", "dog", "bear"], the only
// winning start letter would be b
//
// Erratum: under the rules as stated the winning start letters for that
// dictionary are b AND c. After "c" the second player is forced to play "a";
// the first player then plays "l" (not "t", which spells "cat" and loses),
// and the second player is forced to finish "calf" and loses. Only "d" loses
// (d-o-g: the first player is forced to spell "dog"). The tests below
// confirm this with an independent search that works on plain strings.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeMap;
use std::collections::BTreeSet;
use std::collections::HashSet;

/// Trie node in an arena; BTreeMap keeps the child letters sorted.
struct TrieNode {
    children: BTreeMap<char, usize>,
    is_word: bool,
}

/// A game-tree search over a trie of the words. At a prefix, the player to move must append a letter; a letter
/// that completes a dictionary word loses on the spot, and a letter that does not continue towards any word
/// creates a prefix with no continuation and also loses, so only letters that lead to a longer, still
/// incomplete prefix can ever be worth playing. The mover WINS from a prefix if some such letter leads to a
/// prefix from which the opponent loses; a mover with no such letter (every move completes a word) loses. The
/// first player's winning start letters are those first letters whose resulting prefix is a loss for the second
/// player (and which do not themselves spell a one-letter word).
///
/// Returns the letters as a sorted list (empty if the first player has no safe start). Words are assumed to
/// be non-empty; duplicates are fine.
///
/// Time Complexity: O(total letters in the dictionary)
/// Space Complexity: O(total letters in the dictionary)
pub fn winning_first_letters(dictionary: &[String]) -> Vec<char> {
    let mut nodes: Vec<TrieNode> = Vec::new();
    nodes.push(TrieNode { children: BTreeMap::new(), is_word: false });
    for word in dictionary {
        let mut node: usize = 0;
        for c in word.chars() {
            let existing: Option<usize> = nodes[node].children.get(&c).copied();
            match existing {
                Some(next) => {
                    node = next;
                }
                None => {
                    let id = nodes.len();
                    nodes.push(TrieNode { children: BTreeMap::new(), is_word: false });
                    nodes[node].children.insert(c, id);
                    node = id;
                }
            }
        }
        nodes[node].is_word = true;
    }

    let mut memo: Vec<Option<bool>> = vec![None; nodes.len()];
    let mut result: Vec<char> = Vec::new();
    for (letter, child) in nodes[0].children.iter() {
        // BTreeMap: already sorted
        let child_idx: usize = *child;
        if !nodes[child_idx].is_word && !mover_wins(&nodes, child_idx, &mut memo) {
            result.push(*letter);
        }
    }
    result
}

fn mover_wins(nodes: &Vec<TrieNode>, node: usize, memo: &mut Vec<Option<bool>>) -> bool {
    if let Some(known) = memo[node] {
        return known;
    }
    let mut wins = false;
    for (_, child) in nodes[node].children.iter() {
        let child_idx: usize = *child;
        if !nodes[child_idx].is_word && !mover_wins(nodes, child_idx, memo) {
            wins = true;
            break;
        }
    }
    memo[node] = Some(wins);
    wins
}

/// Independent oracle, no trie: the same game played on plain strings, looking up the dictionary by scanning it.
pub fn winning_first_letters_by_strings(dictionary: &[String]) -> Vec<char> {
    let mut words: HashSet<String> = HashSet::new();
    for w in dictionary {
        words.insert(w.clone());
    }
    let mut first_letters: BTreeSet<char> = BTreeSet::new();
    for word in words.iter() {
        if let Some(c) = word.chars().next() {
            first_letters.insert(c);
        }
    }
    let mut result: Vec<char> = Vec::new();
    for letter in first_letters.iter() {
        let prefix: String = letter.to_string();
        if !words.contains(&prefix) && !mover_wins_by_strings(&words, &prefix) {
            result.push(*letter);
        }
    }
    result
}

fn mover_wins_by_strings(words: &HashSet<String>, prefix: &str) -> bool {
    let prefix_len = prefix.chars().count();
    let mut letters: BTreeSet<char> = BTreeSet::new();
    for word in words.iter() {
        if word.starts_with(prefix) && word.chars().count() > prefix_len {
            if let Some(c) = word.chars().nth(prefix_len) {
                letters.insert(c);
            }
        }
    }
    for letter in letters.iter() {
        let mut new_prefix: String = prefix.to_string();
        new_prefix.push(*letter);
        if words.contains(&new_prefix) {
            continue; // spells a word: loses
        }
        if !mover_wins_by_strings(words, &new_prefix) {
            return true;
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

/// Small deterministic RNG (splitmix64).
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

fn sv(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for s in items {
        out.push(s.to_string());
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    let result = winning_first_letters(&sv(&["cat", "calf", "dog", "bear"]));
    t.check(
        1,
        result == vec!['b', 'c'],
        &format!(
            "prompt dictionary: b and c win (the prompt says only b; see the erratum) | Expected: ['b', 'c'], Got: {:?}",
            result
        ),
    );

    // The prompt's sample game: with "ghost" the fifth letter is typed by Player 1, so Player 1 loses.
    let result = winning_first_letters(&sv(&["ghost"]));
    t.check(
        2,
        result.is_empty(),
        &format!(
            "one five-letter word: Player 1 types the 1st, 3rd and 5th letters, so Player 1 must finish it | Expected: [], Got: {:?}",
            result
        ),
    );

    let result = winning_first_letters(&sv(&["ghos"]));
    t.check(
        3,
        result == vec!['g'],
        &format!(
            "a four-letter word: Player 2 types the last letter and loses | Expected: ['g'], Got: {:?}",
            result
        ),
    );

    let result = winning_first_letters(&sv(&["a", "bc"]));
    t.check(
        4,
        result == vec!['b'],
        &format!(
            "a one-letter word is a losing start; 'bc' ends on Player 2's letter | Got: {:?}",
            result
        ),
    );

    let result = winning_first_letters(&sv(&["abc", "abd"]));
    t.check(
        5,
        result.is_empty(),
        &format!(
            "both words end on the third letter, which Player 1 must type | Expected: [], Got: {:?}",
            result
        ),
    );

    t.check(6, winning_first_letters(&sv(&[])).is_empty(), "empty dictionary");

    let result = winning_first_letters(&sv(&["car", "cart"]));
    t.check(
        7,
        result.is_empty(),
        &format!(
            "a word that is the prefix of another: whoever types the r of car loses | Got: {:?}",
            result
        ),
    );

    let mut rng = Rng(78);
    let alphabet: Vec<char> = vec!['a', 'b', 'c'];
    let mut bad: Vec<Vec<String>> = Vec::new();
    let mut nonempty: u32 = 0;
    for round in 0..500 {
        let mut unique: HashSet<String> = HashSet::new();
        let word_count = rng.next_int(8);
        for w in 0..word_count {
            let mut sb = String::new();
            let length = 1 + rng.next_int(5);
            for i in 0..length {
                sb.push(alphabet[rng.next_int(alphabet.len())]);
            }
            unique.insert(sb);
        }
        let mut words: Vec<String> = unique.into_iter().collect();
        words.sort();
        let ours = winning_first_letters(&words);
        let theirs = winning_first_letters_by_strings(&words);
        if !ours.is_empty() {
            nonempty += 1;
        }
        if ours != theirs {
            bad.push(words);
        }
    }
    let ok = bad.is_empty() && nonempty > 20 && nonempty < 480;
    let shown: Vec<Vec<String>> = bad.iter().take(2).cloned().collect();
    t.check(
        8,
        ok,
        &format!(
            "500 seeded random dictionaries match the plain-string game search ({} have a winning letter) | Bad: {:?}",
            nonempty, shown
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
