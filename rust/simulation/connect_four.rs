// This problem was asked by Salesforce.
//
// Connect 4 is a game where opponents take turns dropping red or black
// discs into a 7 x 6 vertically suspended grid. The game ends either when
// one player creates a line of four consecutive discs of their color
// (horizontally, vertically, or diagonally), or when there are no more
// spots left in the grid.
//
// Design and implement Connect 4

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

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

pub const RED: char = 'R';
pub const BLACK: char = 'B';
pub const EMPTY: char = '.';

pub const ROWS: usize = 6;
pub const COLUMNS: usize = 7;
pub const TO_WIN: i32 = 4;

/// Errors from `drop_disc` (Java: GameOver extends IllegalStateException, and IllegalArgumentException).
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum DropError {
    /// Raised when a move is attempted after the game has ended.
    GameOver(String),
    /// A column outside 0..6 or one that is already full.
    InvalidColumn(String),
}

/// A 7-column, 6-row game. Red moves first and the players alternate.
///
/// State: `grid[row][column]`, where row 0 is the BOTTOM row (discs fall to the lowest empty row, so each
/// column is filled upward), the player to move, the winner (None until someone connects four), and a move counter.
/// `drop_disc` is the only way to change the game.
///
/// A new disc can only complete a line that passes through it, so after each drop only the four lines through that
/// one cell are examined (counting the connected run in both directions), which keeps every move O(1) instead of
/// rescanning the whole board.
pub struct ConnectFour {
    grid: Vec<Vec<char>>,
    current_player: char,
    winner: Option<char>,
    moves_played: usize,
    column_heights: Vec<usize>,
}

impl ConnectFour {
    pub fn new() -> ConnectFour {
        ConnectFour {
            grid: vec![vec![EMPTY; COLUMNS]; ROWS],
            current_player: RED,
            winner: None,
            moves_played: 0,
            column_heights: vec![0; COLUMNS],
        }
    }

    /// A copy of the grid, indexed `[row][column]` with row 0 at the bottom.
    pub fn grid(&self) -> Vec<Vec<char>> {
        self.grid.clone()
    }

    pub fn current_player(&self) -> char {
        self.current_player
    }

    /// The winner, or None until someone connects four.
    pub fn winner(&self) -> Option<char> {
        self.winner
    }

    pub fn moves_played(&self) -> usize {
        self.moves_played
    }

    pub fn is_draw(&self) -> bool {
        self.winner.is_none() && self.moves_played == ROWS * COLUMNS
    }

    pub fn is_over(&self) -> bool {
        self.winner.is_some() || self.is_draw()
    }

    /// Columns that can still take a disc (none once the game is over).
    pub fn valid_columns(&self) -> Vec<usize> {
        let mut columns: Vec<usize> = Vec::new();
        if self.is_over() {
            return columns;
        }
        for c in 0..COLUMNS {
            if self.column_heights[c] < ROWS {
                columns.push(c);
            }
        }
        columns
    }

    /// Drops the current player's disc into `column` and returns the row it landed on. Returns
    /// `DropError::GameOver` after the end, and `DropError::InvalidColumn` for a column outside 0..6 or one that
    /// is already full (the player keeps the turn after an invalid move).
    /// (Named drop_disc because `drop` is the name of the Drop trait method in Rust.)
    ///
    /// Time Complexity: O(1)
    /// Space Complexity: O(1)
    pub fn drop_disc(&mut self, column: i32) -> Result<usize, DropError> {
        if self.is_over() {
            return Err(DropError::GameOver("the game is already over".to_string()));
        }
        if column < 0 || column >= COLUMNS as i32 {
            return Err(DropError::InvalidColumn(format!(
                "column must be between 0 and {}",
                COLUMNS - 1
            )));
        }
        let col = column as usize;
        let row = self.column_heights[col];
        if row >= ROWS {
            return Err(DropError::InvalidColumn(format!("column {} is full", column)));
        }

        let player = self.current_player;
        self.grid[row][col] = player;
        self.column_heights[col] += 1;
        self.moves_played += 1;

        if self.connects_four(row, col, player) {
            self.winner = Some(player);
        } else {
            self.current_player = if player == RED { BLACK } else { RED };
        }
        Ok(row)
    }

    fn connects_four(&self, row: usize, column: usize, player: char) -> bool {
        let lines: [(i32, i32); 4] = [(0, 1), (1, 0), (1, 1), (1, -1)];
        for &(line_r, line_c) in lines.iter() {
            let mut run: i32 = 1;
            let mut direction: i32 = 1;
            while direction >= -1 {
                let mut r: i32 = row as i32 + line_r * direction;
                let mut c: i32 = column as i32 + line_c * direction;
                while r >= 0
                    && r < ROWS as i32
                    && c >= 0
                    && c < COLUMNS as i32
                    && self.grid[r as usize][c as usize] == player
                {
                    run += 1;
                    r += line_r * direction;
                    c += line_c * direction;
                }
                direction -= 2;
            }
            if run >= TO_WIN {
                return true;
            }
        }
        false
    }

    /// The board as text, top row first, with column numbers underneath.
    pub fn render(&self) -> String {
        let mut sb = String::new();
        let mut r = ROWS;
        while r > 0 {
            r -= 1;
            let line: String = self.grid[r].iter().collect();
            sb.push_str(&line);
            sb.push('\n');
        }
        for c in 0..COLUMNS {
            sb.push_str(&c.to_string());
        }
        sb
    }
}

/// Independent oracle: look for four in a row anywhere on a finished grid.
pub fn has_four_by_scanning(grid: &[Vec<char>], player: char) -> bool {
    let rows = grid.len() as i32;
    let columns = grid[0].len() as i32;
    let lines: [(i32, i32); 4] = [(0, 1), (1, 0), (1, 1), (1, -1)];
    for r in 0..rows {
        for c in 0..columns {
            for &(line_r, line_c) in lines.iter() {
                let mut all = true;
                let mut k: i32 = 0;
                while k < 4 && all {
                    let rr = r + line_r * k;
                    let cc = c + line_c * k;
                    all = rr >= 0
                        && rr < rows
                        && cc >= 0
                        && cc < columns
                        && grid[rr as usize][cc as usize] == player;
                    k += 1;
                }
                if all {
                    return true;
                }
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

fn play(columns: &[i32]) -> ConnectFour {
    let mut game = ConnectFour::new();
    for &column in columns.iter() {
        game.drop_disc(column).unwrap();
    }
    game
}

fn main() {
    let mut t = Tester { failures: 0 };

    let mut game = play(&[0, 1, 0, 1, 0, 1]);
    let mut ok = game.winner().is_none() && game.current_player() == RED && game.moves_played() == 6;
    t.check(
        1,
        ok,
        &format!(
            "three each in two columns: no winner, Red to move | Got: winner={:?}, to move={}",
            game.winner(),
            game.current_player()
        ),
    );

    game = play(&[0, 1, 0, 1, 0, 1, 0]);
    ok = game.winner() == Some(RED) && game.is_over() && !game.is_draw();
    t.check(
        2,
        ok,
        &format!("vertical four wins for Red on move 7 | Got: {:?}", game.winner()),
    );

    game = play(&[0, 0, 1, 1, 2, 2, 3]);
    t.check(
        3,
        game.winner() == Some(RED),
        &format!("horizontal four along the bottom row | Got: {:?}", game.winner()),
    );

    game = play(&[0, 0, 1, 1, 3, 3, 2]);
    t.check(
        4,
        game.winner() == Some(RED),
        &format!(
            "the last disc fills the middle of a horizontal line | Got: {:?}",
            game.winner()
        ),
    );

    game = play(&[0, 1, 1, 2, 3, 2, 2, 3, 6, 3, 3]);
    t.check(
        5,
        game.winner() == Some(RED) && game.moves_played() == 11,
        &format!("rising diagonal (/) | Got: {:?}", game.winner()),
    );

    game = play(&[6, 5, 5, 4, 3, 4, 4, 3, 0, 3, 3]);
    t.check(
        6,
        game.winner() == Some(RED) && game.moves_played() == 11,
        &format!("falling diagonal (\\) | Got: {:?}", game.winner()),
    );

    // Black wins too: Red wastes moves while Black stacks column 1.
    game = play(&[0, 1, 2, 1, 4, 1, 6, 1]);
    t.check(
        7,
        game.winner() == Some(BLACK),
        &format!("Black can win | Got: {:?}", game.winner()),
    );

    // A full draw, found once by a backtracking search and checked here by the engine.
    let draw_moves: Vec<i32> = vec![
        2, 3, 1, 5, 0, 2, 4, 1, 2, 4, 2, 0, 1, 4, 3, 2, 5, 6, 6, 1, 5, 6, 2, 6, 6, 4, 4, 5, 4, 1, 1, 3,
        0, 0, 0, 0, 3, 3, 6, 3, 5, 5,
    ];
    game = play(&draw_moves);
    ok = game.is_draw()
        && game.winner().is_none()
        && game.moves_played() == 42
        && game.valid_columns().is_empty()
        && !has_four_by_scanning(&game.grid(), RED)
        && !has_four_by_scanning(&game.grid(), BLACK);
    t.check(
        8,
        ok,
        &format!(
            "a full board with no four is a draw | Got: draw={}, moves={}",
            game.is_draw(),
            game.moves_played()
        ),
    );

    game = ConnectFour::new();
    let row_a = game.drop_disc(3).unwrap_or(99);
    let row_b = game.drop_disc(3).unwrap_or(99);
    let row_c = game.drop_disc(4).unwrap_or(99);
    let rows: Vec<usize> = vec![row_a, row_b, row_c];
    let cells = game.grid();
    ok = rows == vec![0usize, 1, 0] && cells[0][3] == RED && cells[1][3] == BLACK && cells[0][4] == RED;
    t.check(
        9,
        ok,
        &format!("discs fall to the lowest free row | Got rows: {:?}", rows),
    );

    game = ConnectFour::new();
    for _ in 0..6 {
        let _ = game.drop_disc(0); // alternating R/B: no four in column 0
    }
    let mut results: Vec<String> = Vec::new();
    let bad_columns: Vec<i32> = vec![0, 7, -1];
    for &bad in bad_columns.iter() {
        let label: &str = match game.drop_disc(bad) {
            Ok(_) => "no error",
            Err(DropError::InvalidColumn(_)) => "IllegalArgumentException",
            Err(DropError::GameOver(_)) => "GameOver",
        };
        results.push(label.to_string());
    }
    let expected_results: Vec<String> = vec![
        "IllegalArgumentException".to_string(),
        "IllegalArgumentException".to_string(),
        "IllegalArgumentException".to_string(),
    ];
    ok = results == expected_results && game.current_player() == RED && game.moves_played() == 6;
    t.check(
        10,
        ok,
        &format!(
            "full or out-of-range columns raise IllegalArgumentException and keep the turn | Got: {:?}",
            results
        ),
    );

    game = play(&[0, 1, 0, 1, 0, 1, 0]);
    match game.drop_disc(2) {
        Err(DropError::GameOver(_)) => {
            t.check(11, true, "move after the game ended raises GameOver");
        }
        _ => {
            t.check(11, false, "move after the game ended | Expected: GameOver");
        }
    }

    game = ConnectFour::new();
    let _ = game.drop_disc(3);
    let _ = game.drop_disc(3);
    let rendered: String = game.render();
    let top_down: Vec<&str> = rendered.split('\n').collect();
    let n_lines = top_down.len();
    ok = n_lines == 7
        && top_down[n_lines - 2] == "...R..."
        && top_down[n_lines - 3] == "...B..."
        && top_down[n_lines - 1] == "0123456";
    t.check(12, ok, "render shows the bottom row last, above the column numbers");

    let mut rng = Rng::new(41);
    let mut mismatches = 0;
    let mut wins = 0;
    let mut draws = 0;
    for _g in 0..300 {
        game = ConnectFour::new();
        while !game.is_over() {
            let mover = game.current_player();
            let valid: Vec<usize> = game.valid_columns();
            let pick = valid[rng.next_int(valid.len() as u32) as usize];
            let _ = game.drop_disc(pick as i32);
            // The incremental winner check must agree with a full-board scan after every move.
            let other = if mover == RED { BLACK } else { RED };
            let mover_won = game.winner() == Some(mover);
            let snapshot = game.grid();
            if mover_won != has_four_by_scanning(&snapshot, mover)
                || has_four_by_scanning(&snapshot, other)
            {
                mismatches += 1;
                break;
            }
        }
        if game.winner().is_some() {
            wins += 1;
        } else {
            draws += 1;
        }
    }
    ok = mismatches == 0 && wins > 0;
    t.check(
        13,
        ok,
        &format!(
            "300 seeded random games: incremental win detection equals a full-board scan after every move | Outcomes: {{win={}, draw={}}}",
            wins, draws
        ),
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
