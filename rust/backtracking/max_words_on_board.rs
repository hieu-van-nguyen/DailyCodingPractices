// This problem was asked by Google.
//
// You are given an N by N matrix of random letters and a dictionary of words.
// Find the maximum number of words that can be packed on the board from the
// given dictionary.
//
// A word is considered to be able to be packed on the board if:
//
// - It can be found in the dictionary
// - It can be constructed from untaken letters by other words found so far on
//   the board
// - The letters are adjacent to each other (vertically and horizontally, not
//   diagonally).
// - Each tile can be visited only once by any word.
//
// For example, given the following dictionary:
//
// { 'eat', 'rain', 'in', 'rat' }
//
// and matrix:
//
// [['e', 'a', 'n'],
//  ['t', 't', 'i'],
//  ['a', 'r', 'a']]
//
// Your function should return 3, since we can make the words 'eat', 'in', and
// 'rat' without them touching each other. We could have alternatively made
// 'eat' and 'rain', but that would be incorrect since that's only 2 words.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::BTreeSet;
use std::collections::HashMap;

const DIRECTIONS: [(i32, i32); 4] = [(1, 0), (-1, 0), (0, 1), (0, -1)];

// A set of tiles as a bitmask stored in 64-bit words (so any board size works, like Java's BigInteger).
type Mask = Vec<u64>;

fn mask_new(n: usize) -> Mask {
    let words: usize = std::cmp::max(1, (n * n + 63) / 64);
    vec![0u64; words]
}

fn mask_with_bit(mask: &Mask, bit: usize) -> Mask {
    let mut copy: Mask = mask.clone();
    copy[bit / 64] |= 1u64 << (bit % 64);
    copy
}

fn mask_test_bit(mask: &Mask, bit: usize) -> bool {
    (mask[bit / 64] >> (bit % 64)) & 1u64 == 1u64
}

fn mask_disjoint(a: &Mask, b: &Mask) -> bool {
    for i in 0..a.len() {
        if a[i] & b[i] != 0 {
            return false;
        }
    }
    true
}

fn mask_or(a: &Mask, b: &Mask) -> Mask {
    let mut out: Mask = a.clone();
    for i in 0..out.len() {
        out[i] |= b[i];
    }
    out
}

/// Every distinct set of cells (as a bitmask, so any board size works) on which `word` can be
/// traced by a path of adjacent tiles, each used once.
fn placements(board: &[Vec<char>], word: &Vec<char>) -> BTreeSet<Mask> {
    let n: usize = board.len();
    let mut found: BTreeSet<Mask> = BTreeSet::new();
    let empty: Mask = mask_new(n);
    for r in 0..n {
        for c in 0..n {
            extend(board, word, &mut found, r, c, 0, &empty);
        }
    }
    found
}

fn extend(
    board: &[Vec<char>],
    word: &Vec<char>,
    found: &mut BTreeSet<Mask>,
    r: usize,
    c: usize,
    index: usize,
    mask_in: &Mask,
) {
    if board[r][c] != word[index] {
        return;
    }
    let n: usize = board.len();
    let mask: Mask = mask_with_bit(mask_in, r * n + c);
    if index == word.len() - 1 {
        found.insert(mask);
        return;
    }
    for k in 0..DIRECTIONS.len() {
        let nr: i32 = r as i32 + DIRECTIONS[k].0;
        let nc: i32 = c as i32 + DIRECTIONS[k].1;
        if nr >= 0 && nr < n as i32 && nc >= 0 && nc < n as i32 {
            let bit: usize = (nr as usize) * n + (nc as usize);
            if !mask_test_bit(&mask, bit) {
                extend(board, word, found, nr as usize, nc as usize, index + 1, &mask);
            }
        }
    }
}

/// Two steps. First find, for every dictionary word, every distinct group of tiles it can occupy (a path of
/// horizontally/vertically adjacent tiles, no tile twice), recorded as a bitmask over the n*n tiles. Second,
/// pick the largest set of words with pairwise DISJOINT tiles: a set-packing search over the words, branching
/// for each word on "skip it" or "place it on any placement that avoids the tiles already taken", memoised on
/// (word index, taken tiles). Each dictionary word is used at most once (the prompt counts distinct words from
/// the dictionary).
///
/// `board` is a square grid of single characters (a non-square board returns `Err`); the dictionary is any
/// collection of words. Empty words are ignored. Letters match exactly (case-sensitive).
///
/// The packing is NP-hard in general, so the worst case is exponential; it is fast for the board sizes
/// this puzzle is posed on.
///
/// Time Complexity: exponential in the number of words in the worst case
/// Space Complexity: O(states memoised)
pub fn max_words_packed(board: &[Vec<char>], dictionary: &[&str]) -> Result<usize, String> {
    let n: usize = board.len();
    for row in board.iter() {
        if row.len() != n {
            return Err("the board must be square".to_string());
        }
    }
    let mut unique: BTreeSet<String> = BTreeSet::new();
    for w in dictionary.iter() {
        unique.insert(w.to_string());
    }
    let mut words_with_options: Vec<Vec<Mask>> = Vec::new();
    for word in unique.iter() {
        if !word.is_empty() {
            let chars: Vec<char> = word.chars().collect();
            let options: BTreeSet<Mask> = placements(board, &chars);
            if !options.is_empty() {
                let list: Vec<Mask> = options.into_iter().collect();
                words_with_options.push(list);
            }
        }
    }
    let mut memo: HashMap<(usize, Mask), usize> = HashMap::new();
    let start: Mask = mask_new(n);
    Ok(best(&words_with_options, &mut memo, 0, &start))
}

fn best(words_with_options: &Vec<Vec<Mask>>, memo: &mut HashMap<(usize, Mask), usize>, index: usize, taken: &Mask) -> usize {
    if index == words_with_options.len() {
        return 0;
    }
    let key: (usize, Mask) = (index, taken.clone());
    if let Some(&cached) = memo.get(&key) {
        return cached;
    }
    let mut result: usize = best(words_with_options, memo, index + 1, taken);
    for mask in words_with_options[index].iter() {
        if mask_disjoint(mask, taken) {
            let combined: Mask = mask_or(mask, taken);
            let candidate: usize = 1 + best(words_with_options, memo, index + 1, &combined);
            if candidate > result {
                result = candidate;
            }
        }
    }
    memo.insert(key, result);
    result
}

/// Independent oracle that works on the board itself rather than on precomputed placements: for each word in
/// turn, either skip it or trace it on the CURRENT set of free tiles (marking tiles taken, backing out on
/// failure) and continue with the remaining words.
pub fn max_words_by_board_search(board: &[Vec<char>], dictionary: &[&str]) -> usize {
    let n: usize = board.len();
    let mut unique: BTreeSet<String> = BTreeSet::new();
    for w in dictionary.iter() {
        unique.insert(w.to_string());
    }
    let mut words: Vec<Vec<char>> = Vec::new();
    for word in unique.iter() {
        if !word.is_empty() {
            words.push(word.chars().collect());
        }
    }
    let mut search = BoardSearch {
        board: board.to_vec(),
        n: n,
        words: words,
        taken: vec![vec![false; n]; n],
        best: 0,
    };
    search.go(0, 0);
    search.best
}

struct BoardSearch {
    board: Vec<Vec<char>>,
    n: usize,
    words: Vec<Vec<char>>,
    taken: Vec<Vec<bool>>,
    best: usize,
}

impl BoardSearch {
    fn go(&mut self, i: usize, count: usize) {
        if count > self.best {
            self.best = count;
        }
        if i == self.words.len() {
            return;
        }
        self.go(i + 1, count);
        let n: usize = self.n;
        for r in 0..n {
            for c in 0..n {
                self.place_word(i, 0, r, c, count);
            }
        }
    }

    // Traces words[i] starting at letter `index` on tile (r, c); when the whole word is placed the
    // "continuation" (Java's Runnable) is go(i + 1, count + 1).
    fn place_word(&mut self, i: usize, index: usize, r: usize, c: usize, count: usize) {
        if self.board[r][c] != self.words[i][index] || self.taken[r][c] {
            return;
        }
        self.taken[r][c] = true;
        if index == self.words[i].len() - 1 {
            self.go(i + 1, count + 1);
        } else {
            let n: i32 = self.n as i32;
            for k in 0..DIRECTIONS.len() {
                let nr: i32 = r as i32 + DIRECTIONS[k].0;
                let nc: i32 = c as i32 + DIRECTIONS[k].1;
                if nr >= 0 && nr < n && nc >= 0 && nc < n {
                    self.place_word(i, index + 1, nr as usize, nc as usize, count);
                }
            }
        }
        self.taken[r][c] = false;
    }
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

fn packed(board: &Vec<Vec<char>>, dictionary: &[&str]) -> usize {
    max_words_packed(board, dictionary).unwrap()
}

fn main() {
    let mut t = Tester { failures: 0 };
    let board: Vec<Vec<char>> = vec![
        vec!['e', 'a', 'n'],
        vec!['t', 't', 'i'],
        vec!['a', 'r', 'a'],
    ];
    let dictionary: [&str; 4] = ["eat", "rain", "in", "rat"];
    let result: usize = packed(&board, &dictionary);
    t.check(
        1,
        result == 3,
        &format!(
            "prompt example: eat, in and rat fit together; eat + rain only gives 2 | Expected: 3, Got: {}",
            result
        ),
    );

    t.check(
        2,
        packed(&board, &["eat", "rain"]) == 2,
        "eat and rain do fit together (2 words), so the answer is 2 here",
    );
    let no_words: [&str; 0] = [];
    t.check(
        3,
        packed(&board, &["rain"]) == 1 && packed(&board, &["xyz"]) == 0 && packed(&board, &no_words) == 0,
        "one word, an absent word, an empty dictionary",
    );
    let single: Vec<Vec<char>> = vec![vec!['a']];
    t.check(
        4,
        packed(&single, &["a"]) == 1 && packed(&single, &["a", "aa"]) == 1,
        "a 1 x 1 board",
    );
    let all_a: Vec<Vec<char>> = vec![vec!['a', 'a'], vec!['a', 'a']];
    t.check(
        5,
        packed(&all_a, &["a", "aa", "aaa", "aaaa"]) == 2,
        "a 2 x 2 board of a's has 4 tiles: 'a' + 'aaa' (or 'a' + 'aa') fit, but three words would need 1 + 2 + 3 = 6 tiles",
    );

    let non_square: Vec<Vec<char>> = vec![vec!['a', 'b']];
    let raised: bool = max_words_packed(&non_square, &["a"]).is_err();
    t.check(6, raised, "a non-square board returns an error (Java: IllegalArgumentException)");

    let mut rng = Rng(148);
    let mut bad: Vec<String> = Vec::new();
    for round in 0..150 {
        let n: usize = 1 + rng.next_int(3);
        let alphabet: usize = 1 + rng.next_int(3);
        let mut grid: Vec<Vec<char>> = vec![vec!['a'; n]; n];
        for r in 0..n {
            for c in 0..n {
                grid[r][c] = (b'a' + rng.next_int(alphabet) as u8) as char;
            }
        }
        let mut words: BTreeSet<String> = BTreeSet::new();
        let word_count: usize = rng.next_int(6);
        for w in 0..word_count {
            let mut sb: String = String::new();
            let length: usize = 1 + rng.next_int(4);
            for i in 0..length {
                sb.push((b'a' + rng.next_int(alphabet) as u8) as char);
            }
            words.insert(sb);
        }
        let dict: Vec<&str> = words.iter().map(|s| s.as_str()).collect();
        if packed(&grid, &dict) != max_words_by_board_search(&grid, &dict) {
            bad.push(format!("{:?} {:?}", grid, words));
        }
    }
    let shown: usize = std::cmp::min(1, bad.len());
    t.check(
        7,
        bad.is_empty(),
        &format!(
            "150 seeded random boards (up to 3 x 3) match the independent board-search oracle | Bad: {:?}",
            &bad[..shown]
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
