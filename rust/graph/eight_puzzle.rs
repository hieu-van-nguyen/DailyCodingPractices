// This problem was asked by Airbnb.
//
// An 8-puzzle is a game played on a 3 x 3 board of tiles, with the ninth tile
// missing. The remaining tiles are labeled 1 through 8 but shuffled randomly.
// Tiles may slide horizontally or vertically into an empty space, but may not
// be removed from the board.
//
// Design a class to represent the board, and find a series of steps to bring
// the board to the state [[1, 2, 3], [4, 5, 6], [7, 8, None]].
//
// (In Rust the board is a Vec<Vec<Option<i32>>> and None stands for the empty space:
// [[1, 2, 3], [4, 5, 6], [7, 8, None]].)

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Reverse;
use std::collections::hash_map::DefaultHasher;
use std::collections::{BTreeSet, BinaryHeap, HashMap, VecDeque};
use std::fmt;
use std::hash::{Hash, Hasher};

const SIZE: usize = 3;
const GOAL_FLAT: [i32; 9] = [1, 2, 3, 4, 5, 6, 7, 8, 0];

/// A 3 x 3 sliding-tile board, immutable once built. `rows` is a 3 x 3 grid holding the numbers 1-8
/// exactly once and one None for the empty space, the same format as the prompt's goal
/// [[1, 2, 3], [4, 5, 6], [7, 8, None]]. Internally the board is a flat array read row by row, with 0 standing
/// for the empty space.
#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub struct EightPuzzle {
    tiles: [i32; 9],
}

/// A legal move: the tile that slides into the empty space and the board that results.
#[derive(Debug, Clone)]
pub struct Move {
    pub tile: i32,
    pub board: EightPuzzle,
}

impl fmt::Display for EightPuzzle {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        let mut s = String::from("EightPuzzle([");
        for r in 0..SIZE {
            if r > 0 {
                s.push_str(", ");
            }
            s.push('[');
            for c in 0..SIZE {
                if c > 0 {
                    s.push_str(", ");
                }
                let tile = self.tiles[r * SIZE + c];
                if tile == 0 {
                    s.push_str("null");
                } else {
                    s.push_str(&tile.to_string());
                }
            }
            s.push(']');
        }
        s.push_str("])");
        write!(f, "{}", s)
    }
}

/// Packs a flat board into one i32 (base 9, 9^9 fits easily) for use as a map key.
fn encode(flat: &[i32; 9]) -> i32 {
    let mut key: i32 = 0;
    for &tile in flat.iter() {
        key = key * 9 + tile;
    }
    key
}

fn decode(key_in: i32) -> [i32; 9] {
    let mut key: i32 = key_in;
    let mut flat: [i32; 9] = [0; 9];
    let mut i: usize = 9;
    while i > 0 {
        i -= 1;
        flat[i] = key % 9;
        key /= 9;
    }
    flat
}

fn manhattan(tiles: &[i32; 9]) -> i32 {
    let mut total: i32 = 0;
    for index in 0..9usize {
        let tile = tiles[index];
        if tile != 0 {
            let goal_row: i32 = (tile - 1) / 3;
            let goal_col: i32 = (tile - 1) % 3;
            let row: i32 = (index / 3) as i32;
            let col: i32 = (index % 3) as i32;
            total += (row - goal_row).abs() + (col - goal_col).abs();
        }
    }
    total
}

impl EightPuzzle {
    /// Builds a board; anything but a 3 x 3 arrangement of 1-8 once each plus one None returns Err.
    pub fn new(rows: &[Vec<Option<i32>>]) -> Result<EightPuzzle, String> {
        let mut ok = rows.len() == SIZE;
        let mut flat: [i32; 9] = [0; 9];
        let mut seen: [bool; 9] = [false; 9];
        let mut r: usize = 0;
        while ok && r < SIZE {
            if rows[r].len() != SIZE {
                ok = false;
                break;
            }
            for c in 0..SIZE {
                let tile: i32 = match rows[r][c] {
                    None => 0,
                    Some(v) => v,
                };
                if tile < 0 || tile >= 9 || seen[tile as usize] {
                    ok = false;
                    break;
                }
                seen[tile as usize] = true;
                flat[r * SIZE + c] = tile;
            }
            r += 1;
        }
        if !ok {
            return Err("the board must be 3 x 3 with the tiles 1-8 once each and one null".to_string());
        }
        Ok(EightPuzzle { tiles: flat })
    }

    /// Internal constructor for an already-valid flat arrangement (0 = empty space).
    fn from_flat(flat: [i32; 9]) -> EightPuzzle {
        EightPuzzle { tiles: flat }
    }

    /// The goal board in the input format (a fresh grid each call).
    pub fn goal() -> Vec<Vec<Option<i32>>> {
        vec![
            vec![Some(1), Some(2), Some(3)],
            vec![Some(4), Some(5), Some(6)],
            vec![Some(7), Some(8), None],
        ]
    }

    /// The board in the input format (a new grid, None for the empty space).
    pub fn rows(&self) -> Vec<Vec<Option<i32>>> {
        let mut result: Vec<Vec<Option<i32>>> = Vec::new();
        for r in 0..SIZE {
            let mut row: Vec<Option<i32>> = Vec::new();
            for c in 0..SIZE {
                let tile = self.tiles[r * SIZE + c];
                row.push(if tile == 0 { None } else { Some(tile) });
            }
            result.push(row);
        }
        result
    }

    pub fn is_goal(&self) -> bool {
        self.tiles == GOAL_FLAT
    }

    /// Sliding a tile sideways never changes the order of the tiles read row by row, and sliding one up or down
    /// moves it past exactly two others, which flips the count of out-of-order pairs (inversions) by an even
    /// amount. So the parity of the inversions never changes, and on a board of odd width the goal (zero
    /// inversions) is reachable exactly when the number of inversions is even. (The empty space is left out of
    /// the count.)
    pub fn is_solvable(&self) -> bool {
        let mut inversions: i32 = 0;
        for i in 0..9usize {
            for j in (i + 1)..9usize {
                if self.tiles[i] != 0 && self.tiles[j] != 0 && self.tiles[i] > self.tiles[j] {
                    inversions += 1;
                }
            }
        }
        inversions % 2 == 0
    }

    /// The legal moves as (tile, resulting board): each tile next to the empty space may slide into it.
    pub fn moves(&self) -> Vec<Move> {
        let mut blank: usize = 0;
        while self.tiles[blank] != 0 {
            blank += 1;
        }
        let r: i32 = (blank / SIZE) as i32;
        let c: i32 = (blank % SIZE) as i32;
        let mut result: Vec<Move> = Vec::new();
        let steps: [(i32, i32); 4] = [(-1, 0), (1, 0), (0, -1), (0, 1)];
        for &(dr, dc) in steps.iter() {
            let nr: i32 = r + dr;
            let nc: i32 = c + dc;
            if nr >= 0 && nr < SIZE as i32 && nc >= 0 && nc < SIZE as i32 {
                let other: usize = (nr * (SIZE as i32) + nc) as usize;
                let mut next: [i32; 9] = self.tiles;
                next[blank] = next[other];
                next[other] = 0;
                result.push(Move { tile: self.tiles[other], board: EightPuzzle::from_flat(next) });
            }
        }
        result
    }

    /// Returns the board after sliding `tile` into the empty space; Err if it is not next to it.
    pub fn slide(&self, tile: i32) -> Result<EightPuzzle, String> {
        for mv in self.moves() {
            if mv.tile == tile {
                return Ok(mv.board);
            }
        }
        Err(format!("tile {} cannot move: it is not next to the empty space", tile))
    }

    /// Applies a series of steps, each the number of the tile to slide, and returns the final board.
    pub fn apply(&self, steps: &[i32]) -> Result<EightPuzzle, String> {
        let mut board: EightPuzzle = self.clone();
        for &tile in steps.iter() {
            board = board.slide(tile)?;
        }
        Ok(board)
    }

    /// Finds a SHORTEST series of steps to the goal with A* search. Each step is the number of the tile that
    /// slides into the empty space; the list is empty when the board is already solved, and None if the board
    /// is unsolvable (half of all shuffles are: see `is_solvable`).
    ///
    /// A* always expands the state with the smallest (steps so far + estimate of the steps left). The
    /// estimate is the sum over tiles of their Manhattan distance to their goal square, which never
    /// overestimates (each step moves one tile by one square), so the first time the goal is taken from the
    /// queue the route is optimal. The hardest boards need 31 steps; the search stays quick because the
    /// estimate prunes the 181440 reachable boards heavily.
    ///
    /// Time Complexity: O(b^d) states in the worst case, far fewer in practice
    /// Space Complexity: O(states visited)
    pub fn solve(&self) -> Option<Vec<i32>> {
        if !self.is_solvable() {
            return None;
        }
        let mut counter: i32 = 0;
        let start_key: i32 = encode(&self.tiles);
        let goal_key: i32 = encode(&GOAL_FLAT);
        let mut best_cost: HashMap<i32, i32> = HashMap::new();
        best_cost.insert(start_key, 0);
        let mut came_from: HashMap<i32, (i32, i32)> = HashMap::new();
        // Min-heap on (priority, cost, counter, tiles); counter is unique so tiles never decide the order.
        let mut queue: BinaryHeap<Reverse<(i32, i32, i32, [i32; 9])>> = BinaryHeap::new();
        queue.push(Reverse((manhattan(&self.tiles), 0, counter, self.tiles)));
        while let Some(Reverse((_priority, cost, _count, node_tiles))) = queue.pop() {
            let mut key: i32 = encode(&node_tiles);
            if key == goal_key {
                let mut path: Vec<i32> = Vec::new();
                let mut came: Option<(i32, i32)> = came_from.get(&key).copied();
                while let Some((previous_key, tile)) = came {
                    path.push(tile);
                    key = previous_key;
                    came = came_from.get(&key).copied();
                }
                path.reverse();
                return Some(path);
            }
            let known_best: i32 = *best_cost.get(&key).unwrap();
            if cost > known_best {
                continue;
            }
            let node_board = EightPuzzle::from_flat(node_tiles);
            for mv in node_board.moves() {
                let new_cost: i32 = cost + 1;
                let next_key: i32 = encode(&mv.board.tiles);
                let current_best: i32 = best_cost.get(&next_key).copied().unwrap_or(i32::MAX);
                if new_cost < current_best {
                    best_cost.insert(next_key, new_cost);
                    came_from.insert(next_key, (key, mv.tile));
                    counter += 1;
                    queue.push(Reverse((new_cost + manhattan(&mv.board.tiles), new_cost, counter, mv.board.tiles)));
                }
            }
        }
        None
    }

    /// Independent oracle: a plain breadth-first search from the goal over every board that can be reached by
    /// sliding. Returns {packed flat tiles: fewest steps} (keys are the base-9 packing used internally; see
    /// `key_of`). Moves are reversible, so this equals the distance TO the goal.
    pub fn all_distances_from_goal() -> HashMap<i32, i32> {
        let mut distance: HashMap<i32, i32> = HashMap::new();
        distance.insert(encode(&GOAL_FLAT), 0);
        let mut queue: VecDeque<[i32; 9]> = VecDeque::new();
        queue.push_back(GOAL_FLAT);
        while let Some(current) = queue.pop_front() {
            let current_distance: i32 = *distance.get(&encode(&current)).unwrap();
            for mv in EightPuzzle::from_flat(current).moves() {
                let key: i32 = encode(&mv.board.tiles);
                if !distance.contains_key(&key) {
                    distance.insert(key, current_distance + 1);
                    queue.push_back(mv.board.tiles);
                }
            }
        }
        distance
    }

    /// The key of a board in the map returned by `all_distances_from_goal`.
    pub fn key_of(board: &EightPuzzle) -> i32 {
        encode(&board.tiles)
    }
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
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

/// Test helper: builds a grid from plain numbers, 0 meaning the empty space (None).
fn grid(rows: &[&[i32]]) -> Vec<Vec<Option<i32>>> {
    let mut result: Vec<Vec<Option<i32>>> = Vec::new();
    for row in rows.iter() {
        let mut r: Vec<Option<i32>> = Vec::new();
        for &v in row.iter() {
            r.push(if v == 0 { None } else { Some(v) });
        }
        result.push(r);
    }
    result
}

fn hash_of(p: &EightPuzzle) -> u64 {
    let mut h = DefaultHasher::new();
    p.hash(&mut h);
    h.finish()
}

fn main() {
    let mut t = Tester { failures: 0 };

    let goal: EightPuzzle = EightPuzzle::new(&EightPuzzle::goal()).unwrap();
    let goal_steps: Option<Vec<i32>> = goal.solve();
    let goal_is_empty: bool = match &goal_steps {
        Some(s) => s.is_empty(),
        None => false,
    };
    t.check(
        1,
        goal.is_goal() && goal_is_empty && goal.rows() == EightPuzzle::goal(),
        "the goal board needs no steps and prints back in the input format",
    );

    let mut board: EightPuzzle = EightPuzzle::new(&grid(&[&[1, 2, 3], &[4, 5, 6], &[7, 0, 8]])).unwrap();
    let one_slide: Option<Vec<i32>> = board.solve();
    t.check(
        2,
        one_slide == Some(vec![8]),
        &format!("one slide away: tile 8 moves right | Got: {:?}", one_slide),
    );

    board = EightPuzzle::new(&grid(&[&[1, 2, 3], &[4, 5, 6], &[8, 7, 0]])).unwrap();
    let unsolvable: Option<Vec<i32>> = board.solve();
    t.check(
        3,
        !board.is_solvable() && unsolvable.is_none(),
        &format!("swapping two tiles of the goal gives an unsolvable board | Got: {:?}", unsolvable),
    );

    board = EightPuzzle::new(&grid(&[&[1, 2, 3], &[4, 0, 6], &[7, 5, 8]])).unwrap();
    let steps: Option<Vec<i32>> = board.solve();
    let two_step_ok: bool = match &steps {
        Some(s) => s.len() == 2 && board.apply(s).map(|b| b.is_goal()).unwrap_or(false),
        None => false,
    };
    t.check(4, two_step_ok, &format!("a two-step board | Got: {:?}", steps));

    let mut errors: Vec<String> = Vec::new();
    let malformed: Vec<Vec<Vec<Option<i32>>>> = vec![
        grid(&[&[1, 2, 3], &[4, 5, 6], &[7, 8, 9]]),
        grid(&[&[1, 2], &[3, 0]]),
        grid(&[&[1, 2, 3], &[4, 5, 6], &[7, 8, 8]]),
        grid(&[&[1, 2, 3], &[4, 5, 6], &[7, 0, 0]]),
    ];
    for bad in malformed.iter() {
        if EightPuzzle::new(bad).is_ok() {
            errors.push(format!("{:?}", bad));
        }
    }
    t.check(
        5,
        errors.is_empty(),
        &format!("malformed boards are rejected with an error | Accepted: {:?}", errors),
    );

    board = EightPuzzle::new(&grid(&[&[1, 2, 3], &[4, 5, 6], &[7, 0, 8]])).unwrap();
    t.check(
        6,
        board.slide(1).is_err(),
        "sliding a tile that is not next to the empty space returns an error",
    );

    let distance: HashMap<i32, i32> = EightPuzzle::all_distances_from_goal();
    let mut max_distance: i32 = 0;
    for (_k, &v) in distance.iter() {
        if v > max_distance {
            max_distance = v;
        }
    }
    t.check(
        7,
        distance.len() == 181440 && max_distance == 31,
        &format!(
            "oracle sanity: 181440 = 9!/2 reachable boards, the farthest 31 steps away | Got: {} boards, max {}",
            distance.len(),
            max_distance
        ),
    );

    let mut rng = Rng::new(131);
    let mut bad_shuffles: Vec<Vec<i32>> = Vec::new();
    for _round in 0..3000 {
        let mut shuffled: Vec<i32> = Vec::new();
        for i in 0..9 {
            shuffled.push(i);
        }
        // Fisher-Yates shuffle
        let mut i: usize = shuffled.len();
        while i > 1 {
            let j: usize = rng.next_int(i);
            shuffled.swap(i - 1, j);
            i -= 1;
        }
        let mut flat: [i32; 9] = [0; 9];
        for k in 0..9 {
            flat[k] = shuffled[k];
        }
        let shuffled_board: EightPuzzle = EightPuzzle::from_flat(flat);
        if shuffled_board.is_solvable() != distance.contains_key(&EightPuzzle::key_of(&shuffled_board)) {
            bad_shuffles.push(shuffled);
        }
    }
    let shown_bad: Vec<Vec<i32>> = bad_shuffles.iter().take(2).cloned().collect();
    t.check(
        8,
        bad_shuffles.is_empty(),
        &format!(
            "the inversion-parity rule agrees with true reachability on 3000 random shuffles | Bad: {:?}",
            shown_bad
        ),
    );

    let mut bad_walks: Vec<String> = Vec::new();
    let mut lengths: BTreeSet<usize> = BTreeSet::new();
    for _round in 0..40 {
        let mut walker: EightPuzzle = goal.clone();
        let mut previous: Option<i32> = None;
        let walk_length: usize = 5 + rng.next_int(36);
        for _step in 0..walk_length {
            let mut options: Vec<Move> = Vec::new();
            for mv in walker.moves() {
                let allowed: bool = match previous {
                    None => true,
                    Some(p) => mv.tile != p,
                };
                if allowed {
                    options.push(mv);
                }
            }
            let pick: usize = rng.next_int(options.len());
            let chosen: Move = options[pick].clone();
            previous = Some(chosen.tile);
            walker = chosen.board;
        }
        let found: Option<Vec<i32>> = walker.solve();
        match found {
            None => {
                bad_walks.push(walker.to_string());
                continue;
            }
            Some(f) => {
                lengths.insert(f.len());
                let expected_len: i32 = *distance.get(&EightPuzzle::key_of(&walker)).unwrap();
                let reaches_goal: bool = walker.apply(&f).map(|b| b.is_goal()).unwrap_or(false);
                if (f.len() as i32) != expected_len || !reaches_goal {
                    bad_walks.push(walker.to_string());
                }
            }
        }
    }
    t.check(
        9,
        bad_walks.is_empty() && lengths.len() > 5,
        &format!(
            "40 boards scrambled by random walks: A* finds a legal series of exactly the shortest length (lengths seen: {:?}) | Bad: {:?}",
            lengths, bad_walks
        ),
    );

    let mut hardest_key: i32 = -1;
    for (&k, &v) in distance.iter() {
        if v == 31 {
            hardest_key = k;
            break;
        }
    }
    let hardest: EightPuzzle = EightPuzzle::from_flat(decode(hardest_key));
    let hard_steps: Option<Vec<i32>> = hardest.solve();
    let hard_ok: bool = match &hard_steps {
        Some(s) => s.len() == 31 && hardest.apply(s).map(|b| b.is_goal()).unwrap_or(false),
        None => false,
    };
    let hard_len: Option<usize> = hard_steps.as_ref().map(|s| s.len());
    t.check(
        10,
        hard_ok,
        &format!("a hardest-possible board is solved in its true minimum of 31 steps | Got: {:?}", hard_len),
    );

    // Extra checks: value semantics and immutability (the input grid and rows() output are copies).
    // The Java check that a board is not equal to a String is impossible in Rust (typed equality), so it is dropped.
    let mut input: Vec<Vec<Option<i32>>> = grid(&[&[1, 2, 3], &[4, 5, 6], &[7, 0, 8]]);
    let a: EightPuzzle = EightPuzzle::new(&input).unwrap();
    input[0][0] = Some(99);
    let mut out: Vec<Vec<Option<i32>>> = a.rows();
    out[0][0] = Some(77);
    let b: EightPuzzle = EightPuzzle::new(&grid(&[&[1, 2, 3], &[4, 5, 6], &[7, 0, 8]])).unwrap();
    let slid_ok: bool = match a.slide(8) {
        Ok(next) => next.is_goal(),
        Err(_) => false,
    };
    t.check(
        11,
        a == b
            && hash_of(&a) == hash_of(&b)
            && a != goal
            && a.rows()[0][0] == Some(1)
            && slid_ok
            && a.to_string().contains("[7, null, 8]"),
        "boards have value equality and are immutable (the input and rows() arrays are copies)",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
