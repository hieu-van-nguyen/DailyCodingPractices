// This problem was asked by Oracle.
//
// You are presented with an 8 by 8 matrix representing the positions of
// pieces on a chess board. The only pieces on the board are the black king
// and various white pieces. Given this matrix, determine whether the king is
// in check.
//
// For details on how each piece moves, see here.
//
// For example, given the following matrix:
//
// ...K....
// ........
// .B......
// ......P.
// .......R
// ..N.....
// ........
// .....Q..
//
// You should return True, since the bishop is attacking the king diagonally

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashSet;

/// Small splitmix64 generator (no external crates available).
struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^ (z >> 31)
    }

    /// Uniform-ish integer in [0, bound); bound must be > 0.
    fn next_int(&mut self, bound: u32) -> u32 {
        ((self.next_u64() >> 32) % (bound as u64)) as u32
    }
}

const KNIGHT_JUMPS: [(i32, i32); 8] = [
    (-2, -1),
    (-2, 1),
    (-1, -2),
    (-1, 2),
    (1, -2),
    (1, 2),
    (2, -1),
    (2, 1),
];
const STRAIGHT: [(i32, i32); 4] = [(-1, 0), (1, 0), (0, -1), (0, 1)];
const DIAGONAL: [(i32, i32); 4] = [(-1, -1), (-1, 1), (1, -1), (1, 1)];

fn inside(r: i32, c: i32) -> bool {
    r >= 0 && r < 8 && c >= 0 && c < 8
}

fn to_grid(board: &[String]) -> Vec<Vec<char>> {
    let mut grid: Vec<Vec<char>> = Vec::new();
    for row in board.iter() {
        grid.push(row.chars().collect());
    }
    grid
}

/// Same as `is_in_check` for a board given as 8 strings of 8 characters.
pub fn is_in_check_strs(board: &[String]) -> Result<bool, String> {
    is_in_check(&to_grid(board))
}

/// Look outwards from the black king instead of from every white piece. If a piece attacks the king, the king
/// can "see" that piece along the same line or jump, so check:
/// - the four straight directions: the first piece met must be a rook or queen;
/// - the four diagonals: the first piece met must be a bishop or queen;
/// - the eight knight jumps: a white knight on any of those squares;
/// - the two squares a white pawn would attack from.
///
/// Pieces block each other, so only the FIRST piece in a sliding direction counts.
///
/// Board: 8 rows of 8 characters; '.' is empty, 'K' is the black king, and white pieces are 'P' pawn,
/// 'N' knight, 'B' bishop, 'R' rook, 'Q' queen. (There is no white king on this board.) Row 0 is the top, the
/// side the black pieces start on, so White's pawns advance towards row 0 and capture diagonally forward: a
/// white pawn at (r, c) attacks (r - 1, c - 1) and (r - 1, c + 1). Hence a pawn threatens the king from the
/// square diagonally BELOW it, not from above.
///
/// Returns Err unless the board is 8 x 8 with exactly one king.
///
/// Time Complexity: O(1) (a fixed 8 x 8 board)
/// Space Complexity: O(1)
pub fn is_in_check(board: &[Vec<char>]) -> Result<bool, String> {
    validate_shape(board)?;
    let mut king_row: i32 = -1;
    let mut king_col: i32 = -1;
    let mut kings = 0;
    for r in 0..8usize {
        for c in 0..8usize {
            if board[r][c] == 'K' {
                kings += 1;
                king_row = r as i32;
                king_col = c as i32;
            }
        }
    }
    if kings != 1 {
        return Err("board must contain exactly one king".to_string());
    }

    for &(dr, dc) in STRAIGHT.iter() {
        let piece = first_piece(board, king_row, king_col, dr, dc);
        if piece == 'R' || piece == 'Q' {
            return Ok(true);
        }
    }
    for &(dr, dc) in DIAGONAL.iter() {
        let piece = first_piece(board, king_row, king_col, dr, dc);
        if piece == 'B' || piece == 'Q' {
            return Ok(true);
        }
    }
    for &(dr, dc) in KNIGHT_JUMPS.iter() {
        let r = king_row + dr;
        let c = king_col + dc;
        if inside(r, c) && board[r as usize][c as usize] == 'N' {
            return Ok(true);
        }
    }
    let mut d_col = -1;
    while d_col <= 1 {
        let r = king_row + 1; // a white pawn below the king attacks upwards
        let c = king_col + d_col;
        if inside(r, c) && board[r as usize][c as usize] == 'P' {
            return Ok(true);
        }
        d_col += 2;
    }
    Ok(false)
}

fn validate_shape(board: &[Vec<char>]) -> Result<(), String> {
    if board.len() != 8 {
        return Err("board must be 8 x 8".to_string());
    }
    for row in board.iter() {
        if row.len() != 8 {
            return Err("board must be 8 x 8".to_string());
        }
    }
    Ok(())
}

/// First non-empty cell met walking from the king in the given direction, or '.' if there is none.
fn first_piece(board: &[Vec<char>], king_row: i32, king_col: i32, d_row: i32, d_col: i32) -> char {
    let mut r = king_row + d_row;
    let mut c = king_col + d_col;
    while inside(r, c) {
        let cell = board[r as usize][c as usize];
        if cell != '.' {
            return cell;
        }
        r += d_row;
        c += d_col;
    }
    '.'
}

/// Independent oracle: project attacks FROM every white piece (the opposite direction to is_in_check) and return
/// the set of attacked squares, each encoded as `row * 8 + column`.
pub fn attacked_squares(board: &[String]) -> HashSet<i32> {
    let grid = to_grid(board);
    let mut attacked: HashSet<i32> = HashSet::new();
    for r in 0..8i32 {
        for c in 0..8i32 {
            let cell = grid[r as usize][c as usize];
            match cell {
                'R' => slide(&grid, &mut attacked, r, c, &STRAIGHT),
                'B' => slide(&grid, &mut attacked, r, c, &DIAGONAL),
                'Q' => {
                    slide(&grid, &mut attacked, r, c, &STRAIGHT);
                    slide(&grid, &mut attacked, r, c, &DIAGONAL);
                }
                'N' => {
                    for &(dr, dc) in KNIGHT_JUMPS.iter() {
                        if inside(r + dr, c + dc) {
                            attacked.insert((r + dr) * 8 + c + dc);
                        }
                    }
                }
                'P' => {
                    let mut dc = -1;
                    while dc <= 1 {
                        if r - 1 >= 0 && inside(r - 1, c + dc) {
                            attacked.insert((r - 1) * 8 + c + dc);
                        }
                        dc += 2;
                    }
                }
                _ => {}
            }
        }
    }
    attacked
}

fn slide(board: &[Vec<char>], attacked: &mut HashSet<i32>, r: i32, c: i32, directions: &[(i32, i32)]) {
    for &(dr, dc) in directions.iter() {
        let mut rr = r + dr;
        let mut cc = c + dc;
        while inside(rr, cc) {
            attacked.insert(rr * 8 + cc);
            if board[rr as usize][cc as usize] != '.' {
                break;
            }
            rr += dr;
            cc += dc;
        }
    }
}

pub fn in_check_by_projection(board: &[String]) -> Result<bool, String> {
    for r in 0..8usize {
        let row: Vec<char> = board[r].chars().collect();
        for c in 0..8usize {
            if row[c] == 'K' {
                return Ok(attacked_squares(board).contains(&((r * 8 + c) as i32)));
            }
        }
    }
    Err("no king on the board".to_string())
}

// --- Test Suite ---

struct Tester {
    failures: u32,
}

impl Tester {
    fn check(&mut self, number: u32, ok: bool, description: &str) {
        println!(
            "Test {}: {} | {}",
            number,
            if ok { "PASS" } else { "FAIL" },
            description
        );
        if !ok {
            self.failures += 1;
        }
    }
}

/// make_board("K44 B21") -> a board with the pieces placed; each token is a symbol, a row digit, a column digit.
fn make_board(placements: &str) -> Vec<String> {
    let mut grid: Vec<Vec<char>> = vec![vec!['.'; 8]; 8];
    for token in placements.split_whitespace() {
        let chars: Vec<char> = token.chars().collect();
        if chars.len() >= 3 {
            let row = (chars[1] as u8 - b'0') as usize;
            let col = (chars[2] as u8 - b'0') as usize;
            grid[row][col] = chars[0];
        }
    }
    let mut board: Vec<String> = Vec::new();
    for r in 0..8usize {
        let s: String = grid[r].iter().collect();
        board.push(s);
    }
    board
}

fn main() {
    let mut t = Tester { failures: 0 };

    let prompt_board: Vec<String> = vec![
        "...K....".to_string(),
        "........".to_string(),
        ".B......".to_string(),
        "......P.".to_string(),
        ".......R".to_string(),
        "..N.....".to_string(),
        "........".to_string(),
        ".....Q..".to_string(),
    ];
    t.check(
        1,
        is_in_check_strs(&prompt_board) == Ok(true),
        "prompt example: the bishop attacks along the diagonal | Expected: true",
    );

    let mut without_bishop: Vec<String> = Vec::new();
    for r in 0..8usize {
        without_bishop.push(prompt_board[r].replace('B', "."));
    }
    t.check(
        2,
        is_in_check_strs(&without_bishop) == Ok(false),
        "the same board with the bishop removed is not check | Expected: false",
    );

    let cases: Vec<(&str, Vec<String>, bool)> = vec![
        ("rook on the same file", make_board("K44 R04"), true),
        ("rook on the same rank", make_board("K44 R40"), true),
        ("rook blocked by a pawn", make_board("K44 R40 P42"), false),
        ("queen on a diagonal", make_board("K44 Q77"), true),
        ("queen blocked by a knight", make_board("K44 Q77 N55"), false),
        ("bishop on a file does not attack", make_board("K44 B04"), false),
        ("rook on a diagonal does not attack", make_board("K44 R22"), false),
        ("knight jump", make_board("K44 N23"), true),
        ("knight one square off", make_board("K44 N22"), false),
        ("pawn below-left attacks", make_board("K33 P42"), true),
        ("pawn below-right attacks", make_board("K33 P44"), true),
        ("pawn above does not attack (it moves up the board)", make_board("K33 P22"), false),
        ("pawn directly below does not attack", make_board("K33 P43"), false),
        ("king in a corner, queen far away on the file", make_board("K00 Q70"), true),
        ("only a king", make_board("K00"), false),
        ("second piece behind a blocker does not count", make_board("K44 N46 R47"), false),
    ];
    let mut number: u32 = 2;
    for case in cases.iter() {
        number += 1;
        let expected: bool = case.2;
        // A rejected board counts as the opposite of the expectation, so the test fails.
        let result: bool = match is_in_check_strs(&case.1) {
            Ok(v) => v,
            Err(_) => !expected,
        };
        t.check(
            number,
            result == expected,
            &format!("{} | Expected: {}, Got: {}", case.0, expected, result),
        );
    }

    let mut not_rejected: Vec<String> = Vec::new();
    let short_board: Vec<String> = vec!["........".to_string(); 7];
    let bad_names: Vec<&str> = vec!["no king", "two kings", "short board"];
    let bad_boards: Vec<Vec<String>> = vec![make_board("R00"), make_board("K00 K77"), short_board];
    for i in 0..bad_boards.len() {
        if is_in_check_strs(&bad_boards[i]).is_ok() {
            not_rejected.push(bad_names[i].to_string());
        }
    }
    number += 1;
    t.check(
        number,
        not_rejected.is_empty(),
        &format!(
            "malformed boards are rejected (IllegalArgumentException) | Not rejected: {:?}",
            not_rejected
        ),
    );

    number += 1;
    let mut rng = Rng::new(95);
    let mut bad: Vec<Vec<String>> = Vec::new();
    let mut checks: u32 = 0;
    let mut safe: u32 = 0;
    for _round in 0..3000 {
        let mut grid: Vec<Vec<char>> = vec![vec!['.'; 8]; 8];
        let mut squares: Vec<usize> = Vec::new();
        for s in 0..64usize {
            squares.push(s);
        }
        // Fisher-Yates shuffle with the seeded generator.
        let mut i = squares.len();
        while i > 1 {
            let j = rng.next_int(i as u32) as usize;
            squares.swap(i - 1, j);
            i -= 1;
        }
        let count = 2 + rng.next_int(7) as usize; // 2..8 pieces
        grid[squares[0] / 8][squares[0] % 8] = 'K';
        let pieces: Vec<char> = vec!['P', 'N', 'B', 'R', 'Q'];
        for s in 1..count {
            let pick = rng.next_int(5) as usize;
            grid[squares[s] / 8][squares[s] % 8] = pieces[pick];
        }
        let mut board: Vec<String> = Vec::new();
        for r in 0..8usize {
            let line: String = grid[r].iter().collect();
            board.push(line);
        }
        let result = is_in_check_strs(&board).unwrap_or(false);
        if result {
            checks += 1;
        } else {
            safe += 1;
        }
        let projected = in_check_by_projection(&board).unwrap_or(!result);
        if result != projected {
            bad.push(board);
        }
    }
    let ok = bad.is_empty() && checks > 300 && safe > 300;
    let bad_text: String = if bad.is_empty() {
        "[]".to_string()
    } else {
        format!("{:?}", bad[0])
    };
    t.check(
        number,
        ok,
        &format!(
            "3000 seeded random boards: looking out from the king equals projecting every piece's attacks ({} check, {} not) | Bad: {}",
            checks, safe, bad_text
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
