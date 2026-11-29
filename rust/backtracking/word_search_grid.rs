// This problem was asked by Coursera.
//
// Given a 2D board of characters and a word, find if the word exists in
// the grid.
//
// The word can be constructed from letters of sequentially adjacent cell,
// where "adjacent" cells are those horizontally or vertically neighboring.
// The same letter cell may not be used more than once.
//
// For example, given the following board:
//
// [
//   ['A','B','C','E'],
//   ['S','F','C','S'],
//   ['A','D','E','E']
// ]
//
// exists(board, "ABCCED") returns true, exists(board, "SEE") returns true,
// exists(board, "ABCB") returns false.
//
// (Unlike `WordSearchStraightLines`'s p63 -- which only allows
// straight left-to-right/top-to-bottom runs -- this version allows the
// path to turn in any of the 4 directions at each step, and explicitly
// forbids revisiting the same cell within one path.)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

const DIRECTIONS: [(i32, i32); 4] = [(1, 0), (-1, 0), (0, 1), (0, -1)];

/// Backtracking DFS from every starting cell: at each step, try extending the current path to each of the 4
/// neighboring cells that matches the next required letter and hasn't been used yet in this path. Mark a
/// cell visited by temporarily overwriting it (and restore it on backtrack) rather than a separate visited
/// set, which is O(1) extra space per step instead of O(path length). The board is therefore modified
/// temporarily but is identical again when the function returns. An empty word is always found; an empty
/// board never contains a non-empty word. The marker character is '#', so a word containing '#' is not
/// supported.
///
/// Time Complexity: O(rows * cols * 4^L), where L is the word length
/// Space Complexity: O(L) recursion depth
pub fn exists(board: &mut Vec<Vec<char>>, word: &str) -> bool {
    let word_chars: Vec<char> = word.chars().collect();
    if word_chars.is_empty() {
        return true;
    }
    if board.is_empty() || board[0].is_empty() {
        return false;
    }

    let rows = board.len();
    let cols = board[0].len();
    for r in 0..rows {
        for c in 0..cols {
            if dfs(board, &word_chars, r, c, 0) {
                return true;
            }
        }
    }
    false
}

fn dfs(board: &mut Vec<Vec<char>>, word: &[char], r: usize, c: usize, index: usize) -> bool {
    if board[r][c] != word[index] {
        return false;
    }
    if index == word.len() - 1 {
        return true;
    }

    let original = board[r][c];
    board[r][c] = '#'; // mark visited for this path

    let rows = board.len() as i32;
    let cols = board[0].len() as i32;
    let mut found = false;
    for &(dr, dc) in DIRECTIONS.iter() {
        let nr = r as i32 + dr;
        let nc = c as i32 + dc;
        if nr >= 0 && nr < rows && nc >= 0 && nc < cols && dfs(board, word, nr as usize, nc as usize, index + 1) {
            found = true;
            break;
        }
    }

    board[r][c] = original; // restore before returning
    found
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

    let board: Vec<Vec<char>> = vec![
        vec!['A', 'B', 'C', 'E'],
        vec!['S', 'F', 'C', 'S'],
        vec!['A', 'D', 'E', 'E'],
    ];

    let words: Vec<&str> = vec!["ABCCED", "SEE", "ABCB", "", "ABCESEEFS"];
    // "ABCB" would need to reuse the 'B' cell -- not allowed
    let expected: Vec<bool> = vec![true, true, false, true, false];
    for i in 0..words.len() {
        let mut copy: Vec<Vec<char>> = board.clone();
        let result = exists(&mut copy, words[i]);
        t.check(
            (i + 1) as u32,
            result == expected[i],
            &format!("word='{}' | Expected: {}, Got: {}", words[i], expected[i], result),
        );
    }

    let mut board_copy2: Vec<Vec<char>> = board.clone();
    exists(&mut board_copy2, "ABCCED");
    t.check(
        6,
        board_copy2 == board,
        &format!("Board restored after search | Got: {:?}", board_copy2),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
