// This problem was asked by Facebook.
//
// Boggle is a game played on a 4 x 4 grid of letters. The goal is to find
// as many words as possible that can be formed by a sequence of adjacent
// letters in the grid, using each cell at most once. Given a game board and
// a dictionary of valid words, implement a Boggle solver.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{BTreeSet, HashMap};

const NEIGHBOURS: [(i32, i32); 8] = [
    (-1, -1),
    (-1, 0),
    (-1, 1),
    (0, -1),
    (0, 1),
    (1, -1),
    (1, 0),
    (1, 1),
];

struct TrieNode {
    children: HashMap<char, usize>,
    word: Option<String>, // Some when a dictionary word ends here
}

impl TrieNode {
    fn new() -> TrieNode {
        TrieNode {
            children: HashMap::new(),
            word: None,
        }
    }
}

/// Build a trie of the dictionary, then run a depth-first search from every cell. The trie is what makes this
/// fast: a path is abandoned the moment its letters are no longer a prefix of any dictionary word, instead of
/// exploring every possible path. Adjacent means any of the 8 surrounding cells (diagonals included, as in real
/// Boggle), a cell is used at most once per word (marked while on the current path), and each distinct word is
/// reported once however many paths spell it.
///
/// `board` is a slice of equal-length rows (any rectangular size; a ragged board returns `Err`). Words
/// shorter than `min_length` are ignored (real Boggle uses 3; passing 1 leaves the dictionary in charge).
/// Empty words are never found. The result is a sorted list.
///
/// Time Complexity: O(cells * 8^L) in the worst case for the longest word length L, but pruned heavily by
/// the trie in practice
/// Space Complexity: O(total dictionary letters + L)
pub fn solve_boggle(
    board: &[Vec<char>],
    dictionary: &[String],
    min_length: usize,
) -> Result<Vec<String>, String> {
    let mut nodes: Vec<TrieNode> = vec![TrieNode::new()];
    for word in dictionary.iter() {
        let chars: Vec<char> = word.chars().collect();
        if !chars.is_empty() && chars.len() >= min_length {
            let mut node: usize = 0;
            for &ch in chars.iter() {
                let existing: Option<usize> = nodes[node].children.get(&ch).copied();
                node = match existing {
                    Some(i) => i,
                    None => {
                        nodes.push(TrieNode::new());
                        let idx = nodes.len() - 1;
                        nodes[node].children.insert(ch, idx);
                        idx
                    }
                };
            }
            nodes[node].word = Some(word.clone());
        }
    }

    let rows = board.len();
    let columns = if rows > 0 { board[0].len() } else { 0 };
    for row in board.iter() {
        if row.len() != columns {
            return Err("all board rows must have the same length".to_string());
        }
    }
    let mut found: BTreeSet<String> = BTreeSet::new();
    let mut on_path: Vec<Vec<bool>> = vec![vec![false; columns]; rows];
    for r in 0..rows {
        for c in 0..columns {
            search(board, &mut on_path, &mut found, &nodes, r, c, 0);
        }
    }
    let result: Vec<String> = found.iter().cloned().collect();
    Ok(result)
}

/// Same as `solve_boggle`, for a board given as a slice of row strings.
pub fn solve_boggle_strs(
    board: &[String],
    dictionary: &[String],
    min_length: usize,
) -> Result<Vec<String>, String> {
    solve_boggle(&to_grid(board), dictionary, min_length)
}

fn search(
    board: &[Vec<char>],
    on_path: &mut Vec<Vec<bool>>,
    found: &mut BTreeSet<String>,
    nodes: &[TrieNode],
    r: usize,
    c: usize,
    node: usize,
) {
    let child: usize = match nodes[node].children.get(&board[r][c]) {
        Some(&i) => i,
        None => return,
    };
    if let Some(w) = &nodes[child].word {
        found.insert(w.clone());
    }
    on_path[r][c] = true;
    let rows = board.len() as i32;
    let cols = board[0].len() as i32;
    for d in NEIGHBOURS.iter() {
        let nr: i32 = r as i32 + d.0;
        let nc: i32 = c as i32 + d.1;
        if nr >= 0 && nr < rows && nc >= 0 && nc < cols && !on_path[nr as usize][nc as usize] {
            search(board, on_path, found, nodes, nr as usize, nc as usize, child);
        }
    }
    on_path[r][c] = false;
}

fn to_grid(board: &[String]) -> Vec<Vec<char>> {
    let mut grid: Vec<Vec<char>> = Vec::new();
    for line in board.iter() {
        grid.push(line.chars().collect());
    }
    grid
}

/// Independent oracle: is this one word spelled by some path? (Plain DFS per word, no trie.)
pub fn word_on_board(board: &[Vec<char>], word: &str) -> bool {
    let letters: Vec<char> = word.chars().collect();
    if letters.is_empty() {
        return false;
    }
    let columns = if board.is_empty() { 0 } else { board[0].len() };
    let mut used: Vec<Vec<bool>> = vec![vec![false; columns]; board.len()];
    for r in 0..board.len() {
        for c in 0..columns {
            if extend(board, &letters, &mut used, r, c, 0) {
                return true;
            }
        }
    }
    false
}

pub fn word_on_board_strs(board: &[String], word: &str) -> bool {
    word_on_board(&to_grid(board), word)
}

fn extend(
    board: &[Vec<char>],
    word: &[char],
    used: &mut Vec<Vec<bool>>,
    r: usize,
    c: usize,
    index: usize,
) -> bool {
    if board[r][c] != word[index] {
        return false;
    }
    if index == word.len() - 1 {
        return true;
    }
    used[r][c] = true;
    let mut result = false;
    let rows = board.len() as i32;
    let cols = board[0].len() as i32;
    for d in NEIGHBOURS.iter() {
        let nr: i32 = r as i32 + d.0;
        let nc: i32 = c as i32 + d.1;
        if nr >= 0
            && nr < rows
            && nc >= 0
            && nc < cols
            && !used[nr as usize][nc as usize]
            && extend(board, word, used, nr as usize, nc as usize, index + 1)
        {
            result = true;
            break;
        }
    }
    used[r][c] = false;
    result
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

    fn next_int(&mut self, bound: usize) -> usize {
        (self.next_u64() % (bound as u64)) as usize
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

fn strings(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for s in items.iter() {
        out.push(s.to_string());
    }
    out
}

fn random_word(rng: &mut Rng, length: usize) -> String {
    let alphabet: Vec<char> = vec!['a', 'b', 'c'];
    let mut sb = String::new();
    for _i in 0..length {
        sb.push(alphabet[rng.next_int(3)]);
    }
    sb
}

fn main() {
    let mut t = Tester { failures: 0 };

    let board: Vec<String> = strings(&["oaan", "etae", "ihkr", "iflv"]);

    let mut result: Vec<String> =
        solve_boggle_strs(&board, &strings(&["oath", "pea", "eat", "rain"]), 1).unwrap_or(Vec::new());
    t.check(
        1,
        result == strings(&["eat", "oath"]),
        &format!(
            "4x4 board, two of four words are on it | Expected: [eat, oath], Got: {:?}",
            result
        ),
    );

    result = solve_boggle_strs(&board, &strings(&["tat"]), 1).unwrap_or(Vec::new());
    t.check(
        2,
        result.is_empty(),
        &format!("a cell cannot be reused (there is only one t) | Got: {:?}", result),
    );

    result = solve_boggle_strs(&board, &strings(&["aaa", "aaaa"]), 1).unwrap_or(Vec::new());
    t.check(
        3,
        result == strings(&["aaa"]),
        &format!("three mutually adjacent a's allow aaa but not aaaa | Got: {:?}", result),
    );

    result = solve_boggle_strs(&board, &strings(&["oath", "oath", "oa"]), 1).unwrap_or(Vec::new());
    t.check(
        4,
        result == strings(&["oa", "oath"]),
        &format!(
            "duplicates reported once; a word and its prefix both count | Got: {:?}",
            result
        ),
    );

    result = solve_boggle_strs(&board, &strings(&["oa", "oath", "eat"]), 3).unwrap_or(Vec::new());
    t.check(
        5,
        result == strings(&["eat", "oath"]),
        &format!("minLength=3 drops 'oa' | Got: {:?}", result),
    );

    let no_board: Vec<String> = Vec::new();
    let no_words: Vec<String> = Vec::new();
    t.check(
        6,
        solve_boggle_strs(&no_board, &strings(&["a"]), 1) == Ok(Vec::new())
            && solve_boggle_strs(&board, &no_words, 1) == Ok(Vec::new()),
        "empty board or empty dictionary",
    );

    let two_by_two: Vec<Vec<char>> = vec![vec!['a', 'b'], vec!['c', 'd']];
    result = solve_boggle(
        &two_by_two,
        &strings(&["abdc", "acdb", "ad", "ac", "bc", "abcd"]),
        1,
    )
    .unwrap_or(Vec::new());
    t.check(
        7,
        result == strings(&["abcd", "abdc", "ac", "acdb", "ad", "bc"]),
        &format!(
            "2x2 board: every cell is adjacent to every other, diagonals included | Got: {:?}",
            result
        ),
    );

    let mut rng = Rng(46);
    let mut bad: Vec<String> = Vec::new();
    for _round in 0..200 {
        let rows: usize = 1 + rng.next_int(4);
        let columns: usize = 1 + rng.next_int(4);
        let mut grid: Vec<String> = Vec::new();
        for _r in 0..rows {
            grid.push(random_word(&mut rng, columns));
        }
        let mut words: Vec<String> = Vec::new(); // insertion-ordered set
        for _i in 0..12 {
            let len: usize = 1 + rng.next_int(5);
            let w: String = random_word(&mut rng, len);
            if !words.contains(&w) {
                words.push(w);
            }
        }
        let mut expected_set: BTreeSet<String> = BTreeSet::new();
        for w in words.iter() {
            if word_on_board_strs(&grid, w) {
                expected_set.insert(w.clone());
            }
        }
        let expected_list: Vec<String> = expected_set.iter().cloned().collect();
        if solve_boggle_strs(&grid, &words, 1) != Ok(expected_list) {
            bad.push(format!("{:?} {:?}", grid, words));
        }
    }
    let first_bad: String = if bad.is_empty() {
        "[]".to_string()
    } else {
        bad[0].clone()
    };
    t.check(
        8,
        bad.is_empty(),
        &format!(
            "200 seeded random boards match a per-word DFS oracle | Bad: {}",
            first_bad
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
